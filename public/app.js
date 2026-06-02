/* ─── Config ──────────────────────────────────────────────────────────────── */
const API_BASE = window.location.origin;
const API_KEY  = 'ragbot-secret-key';
const HEADERS  = { 'Content-Type': 'application/json', 'x-api-key': API_KEY };

/* ─── Configure marked.js ─────────────────────────────────────────────────── */
marked.setOptions({
  breaks: true,
  gfm: true,
});

const renderer = new marked.Renderer();
renderer.code = (code, lang) => {
  const language = hljs.getLanguage(lang) ? lang : 'plaintext';
  const highlighted = lang
    ? hljs.highlight(String(code), { language }).value
    : hljs.highlightAuto(String(code)).value;
  return `<pre><code class="hljs language-${language}">${highlighted}</code></pre>`;
};
marked.use({ renderer });

/* ─── State ───────────────────────────────────────────────────────────────── */
let currentSessionId = loadOrCreateSession();
let sessions = loadSessions();

/* ─── DOM refs ────────────────────────────────────────────────────────────── */
const messagesEl      = document.getElementById('messages');
const messageInput    = document.getElementById('messageInput');
const sendBtn         = document.getElementById('sendBtn');
const typingIndicator = document.getElementById('typingIndicator');
const newChatBtn      = document.getElementById('newChatBtn');
const sessionList     = document.getElementById('sessionList');
const sessionLabel    = document.getElementById('sessionLabel');
const uploadBtn       = document.getElementById('uploadBtn');
const uploadSideBtn   = document.getElementById('uploadSideBtn');
const uploadModal     = document.getElementById('uploadModal');
const closeUploadModal= document.getElementById('closeUploadModal');
const dropZone        = document.getElementById('dropZone');
const fileInput       = document.getElementById('fileInput');
const browseBtn       = document.getElementById('browseBtn');
const uploadStatus    = document.getElementById('uploadStatus');
const memoryBtn       = document.getElementById('memoryBtn');
const memoryModal     = document.getElementById('memoryModal');
const closeMemoryModal= document.getElementById('closeMemoryModal');
const memoryContent   = document.getElementById('memoryContent');
const clearMemoryBtn  = document.getElementById('clearMemoryBtn');
const statusDot       = document.getElementById('statusDot');
const statusText      = document.getElementById('statusText');
const toast           = document.getElementById('toast');

/* ─── Session helpers ─────────────────────────────────────────────────────── */
function loadOrCreateSession() {
  return localStorage.getItem('ragbot_session_id') ?? newSessionId();
}

function newSessionId() {
  const id = `web-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  localStorage.setItem('ragbot_session_id', id);
  return id;
}

function loadSessions() {
  try { return JSON.parse(localStorage.getItem('ragbot_sessions') ?? '[]'); }
  catch { return []; }
}

function saveSessions() {
  localStorage.setItem('ragbot_sessions', JSON.stringify(sessions));
}

function ensureSessionInList(id, firstMessage) {
  if (!sessions.find(s => s.id === id)) {
    const label = firstMessage
      ? firstMessage.slice(0, 38) + (firstMessage.length > 38 ? '…' : '')
      : 'Chat ' + new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    sessions.unshift({ id, label, createdAt: Date.now() });
    saveSessions();
    renderSessionList();
  }
}

function renderSessionList() {
  sessionList.innerHTML = '';
  sessions.forEach(s => {
    const el = document.createElement('div');
    el.className = 'session-item' + (s.id === currentSessionId ? ' active' : '');
    el.textContent = s.label;
    el.title = s.label;
    el.addEventListener('click', () => switchSession(s.id));
    sessionList.appendChild(el);
  });
}

async function switchSession(id) {
  currentSessionId = id;
  localStorage.setItem('ragbot_session_id', id);
  const s = sessions.find(s => s.id === id);
  sessionLabel.textContent = s?.label ?? 'Chat';
  clearMessagesUI();
  renderSessionList();

  // Load history from server
  try {
    const res = await fetch(`${API_BASE}/history?session_id=${encodeURIComponent(id)}`, {
      headers: { 'x-api-key': API_KEY },
    });
    const data = await res.json();
    if (Array.isArray(data.history) && data.history.length > 0) {
      data.history.forEach(msg => appendMessage(msg.role, msg.content, false));
    }
  } catch {
    // Server offline or no history — that's fine
  }
}

/* ─── Health check ────────────────────────────────────────────────────────── */
async function checkHealth() {
  statusDot.className = 'status-dot checking';
  statusText.textContent = 'Checking…';
  try {
    const r = await fetch(`${API_BASE}/health`, { signal: AbortSignal.timeout(4000) });
    if (r.ok) {
      statusDot.className = 'status-dot online';
      statusText.textContent = 'Server online';
    } else throw new Error();
  } catch {
    statusDot.className = 'status-dot offline';
    statusText.textContent = 'Server offline';
  }
}

/* ─── Messages UI ─────────────────────────────────────────────────────────── */
function clearMessagesUI() {
  messagesEl.innerHTML = `
    <div class="welcome">
      <div class="welcome-icon">🤖</div>
      <h2>Hey, I'm RagBot</h2>
      <p>Ask me anything, or upload a document and I'll answer questions about it.</p>
    </div>`;
}

/**
 * Append a message bubble. animate=true only for new live messages.
 */
function appendMessage(role, text, animate = true) {
  const welcome = messagesEl.querySelector('.welcome');
  if (welcome) welcome.remove();

  const wrapper = document.createElement('div');
  wrapper.className = `message ${role}`;
  if (!animate) wrapper.style.animation = 'none';

  const avatar = document.createElement('div');
  avatar.className = 'avatar';
  avatar.textContent = role === 'user' ? '🧑' : '🤖';

  const bubble = document.createElement('div');
  bubble.className = 'bubble';

  if (role === 'assistant') {
    // Render markdown for bot replies
    bubble.innerHTML = marked.parse(text || '');
  } else {
    // Plain text for user messages
    bubble.textContent = text;
  }

  wrapper.appendChild(avatar);
  wrapper.appendChild(bubble);
  messagesEl.appendChild(wrapper);
  messagesEl.scrollTop = messagesEl.scrollHeight;
}

/* ─── Send message ────────────────────────────────────────────────────────── */
async function sendMessage() {
  const text = messageInput.value.trim();
  if (!text) return;

  ensureSessionInList(currentSessionId, text);
  sessionLabel.textContent = sessions.find(s => s.id === currentSessionId)?.label ?? 'Chat';
  renderSessionList();

  messageInput.value = '';
  resizeInput();
  appendMessage('user', text);

  sendBtn.disabled = true;
  typingIndicator.classList.remove('hidden');
  messagesEl.scrollTop = messagesEl.scrollHeight;

  try {
    const res = await fetch(`${API_BASE}/chat`, {
      method: 'POST',
      headers: HEADERS,
      body: JSON.stringify({ message: text, session_id: currentSessionId }),
    });
    const data = await res.json();
    typingIndicator.classList.add('hidden');

    if (!res.ok) {
      appendMessage('assistant', `⚠️ Error: ${data.error ?? 'Something went wrong.'}`);
    } else {
      appendMessage('assistant', data.reply);
    }
  } catch {
    typingIndicator.classList.add('hidden');
    appendMessage('assistant', '⚠️ Could not reach the server. Is it running?');
  } finally {
    sendBtn.disabled = false;
    messageInput.focus();
  }
}

/* ─── New chat ────────────────────────────────────────────────────────────── */
async function startNewChat() {
  try {
    await fetch(`${API_BASE}/clear?session_id=${encodeURIComponent(currentSessionId)}`, {
      method: 'DELETE',
      headers: { 'x-api-key': API_KEY },
    });
  } catch { /* ignore */ }

  currentSessionId = newSessionId();
  sessionLabel.textContent = 'New Chat';
  clearMessagesUI();
  renderSessionList();
  messageInput.focus();
}

/* ─── Input auto-resize ───────────────────────────────────────────────────── */
function resizeInput() {
  messageInput.style.height = 'auto';
  messageInput.style.height = Math.min(messageInput.scrollHeight, 180) + 'px';
}

/* ─── Upload ──────────────────────────────────────────────────────────────── */
function openUploadModal() {
  uploadModal.classList.remove('hidden');
  uploadStatus.className = 'upload-status hidden';
  uploadStatus.textContent = '';
  fileInput.value = '';
}

function closeUploadModalFn() { uploadModal.classList.add('hidden'); }

async function handleFileUpload(file) {
  if (!file) return;
  const ext = '.' + file.name.split('.').pop().toLowerCase();
  const allowed = [
    '.pdf', '.txt', '.md', '.docx',
    '.csv', '.json', '.js', '.ts', '.jsx', '.tsx', '.py', '.c', '.cpp',
    '.h', '.java', '.rs', '.html', '.css', '.xml', '.yaml', '.yml', '.sh',
    '.ps1', '.log', '.ini', '.toml', '.env',
    '.jpg', '.jpeg', '.png', '.gif', '.bmp', '.webp', '.svg',
  ];
  if (!allowed.includes(ext)) {
    showUploadStatus('error', `Unsupported: ${ext}`);
    return;
  }
  showUploadStatus('loading', `Reading ${file.name}…`);
  const form = new FormData();
  form.append('file', file);
  try {
    const res = await fetch(`${API_BASE}/ingest`, {
      method: 'POST', headers: { 'x-api-key': API_KEY }, body: form,
    });
    const data = await res.json();
    if (!res.ok) {
      showUploadStatus('error', data.error ?? 'Upload failed');
      return;
    }
    // Handle different response types
    if (data.type === 'ingested') {
      showUploadStatus('success', `✅ ${data.chunks_upserted} chunks added to knowledge base from "${data.source}"`);
      showToast(`Ingested ${data.chunks_upserted} chunks`);
    } else if (data.type === 'text') {
      showUploadStatus('success', `✅ Read "${data.source}" — ${data.lines} lines, ${data.size_kb} KB`);
      showToast(`File read: ${data.source}`);
      // Auto-send the file content into the chat for the bot to use
      appendMessage('user', `I've uploaded ${data.source} (${data.size_kb} KB). Please read it and be ready to answer questions.`);
      sendFileContent(data.source, data.content);
    } else if (data.type === 'image') {
      showUploadStatus('success', `🖼️ Image received: "${data.source}" (${data.size_kb} KB)`);
      showToast(`Image: ${data.source}`);
    }
  } catch {
    showUploadStatus('error', 'Network error — is the server running?');
  }
}

async function sendFileContent(filename, content) {
  ensureSessionInList(currentSessionId, `File: ${filename}`);
  sendBtn.disabled = true;
  typingIndicator.classList.remove('hidden');
  try {
    const res = await fetch(`${API_BASE}/chat`, {
      method: 'POST',
      headers: HEADERS,
      body: JSON.stringify({
        message: `Here is the content of the file "${filename}":\n\n\`\`\`\n${content.slice(0, 10000)}\n\`\`\`\n\nPlease acknowledge that you have read it.`,
        session_id: currentSessionId,
      }),
    });
    const data = await res.json();
    typingIndicator.classList.add('hidden');
    appendMessage('assistant', data.reply);
  } catch {
    typingIndicator.classList.add('hidden');
  } finally {
    sendBtn.disabled = false;
  }
}

function showUploadStatus(type, msg) {
  uploadStatus.className = `upload-status ${type}`;
  uploadStatus.textContent = msg;
}

/* ─── Memory viewer ───────────────────────────────────────────────────────── */
async function openMemoryModal() {
  memoryModal.classList.remove('hidden');
  memoryContent.textContent = 'Loading…';
  memoryContent.classList.remove('memory-empty');
  try {
    const res = await fetch(`${API_BASE}/memory`, { headers: { 'x-api-key': API_KEY } });
    const data = await res.json();
    if (!data.memory) {
      memoryContent.textContent = '(No memory yet — chat with the bot and it will start remembering things about you.)';
      memoryContent.classList.add('memory-empty');
    } else {
      memoryContent.textContent = data.memory;
    }
  } catch {
    memoryContent.textContent = 'Failed to load memory.';
  }
}

async function handleClearMemory() {
  if (!confirm('Clear all long-term memory? This cannot be undone.')) return;
  try {
    await fetch(`${API_BASE}/memory`, { method: 'DELETE', headers: { 'x-api-key': API_KEY } });
    memoryContent.textContent = '(Memory cleared.)';
    memoryContent.classList.add('memory-empty');
    showToast('Memory cleared');
  } catch {
    showToast('Failed to clear memory');
  }
}

/* ─── Toast ───────────────────────────────────────────────────────────────── */
let toastTimer;
function showToast(msg) {
  toast.textContent = msg;
  toast.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.add('hidden'), 3000);
}

/* ─── Event listeners ─────────────────────────────────────────────────────── */
sendBtn.addEventListener('click', sendMessage);
messageInput.addEventListener('keydown', e => {
  if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); }
});
messageInput.addEventListener('input', resizeInput);

newChatBtn.addEventListener('click', startNewChat);

uploadBtn.addEventListener('click', openUploadModal);
uploadSideBtn.addEventListener('click', openUploadModal);
closeUploadModal.addEventListener('click', closeUploadModalFn);
uploadModal.addEventListener('click', e => { if (e.target === uploadModal) closeUploadModalFn(); });
browseBtn.addEventListener('click', () => fileInput.click());
fileInput.addEventListener('change', () => handleFileUpload(fileInput.files[0]));

dropZone.addEventListener('dragover', e => { e.preventDefault(); dropZone.classList.add('dragging'); });
dropZone.addEventListener('dragleave', () => dropZone.classList.remove('dragging'));
dropZone.addEventListener('drop', e => {
  e.preventDefault();
  dropZone.classList.remove('dragging');
  handleFileUpload(e.dataTransfer.files[0]);
});
dropZone.addEventListener('click', e => { if (e.target !== browseBtn) fileInput.click(); });

memoryBtn.addEventListener('click', openMemoryModal);
closeMemoryModal.addEventListener('click', () => memoryModal.classList.add('hidden'));
memoryModal.addEventListener('click', e => { if (e.target === memoryModal) memoryModal.classList.add('hidden'); });
clearMemoryBtn.addEventListener('click', handleClearMemory);

/* ─── Init ────────────────────────────────────────────────────────────────── */
renderSessionList();
checkHealth();
setInterval(checkHealth, 30_000);
messageInput.focus();
