import { readFileSync, writeFileSync, unlinkSync, mkdirSync, existsSync } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { chat, extractText } from '../llm/router.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const MEMORY_PATH = path.join(__dirname, '..', '..', 'data', 'memory.md');

/**
 * Reads the long-term user memory file.
 * Returns an empty string if the file doesn't exist yet.
 * @returns {string}
 */
export function readMemory() {
  try {
    return readFileSync(MEMORY_PATH, 'utf8').trim();
  } catch {
    return '';
  }
}

/**
 * Deletes the long-term memory file, resetting all stored facts.
 */
export function clearMemory() {
  try {
    if (existsSync(MEMORY_PATH)) unlinkSync(MEMORY_PATH);
  } catch (err) {
    console.warn('[memory] Failed to clear memory:', err.message);
  }
}

/**
 * Runs a background LLM call to extract new facts from the conversation
 * and update the persistent memory file. Fire-and-forget — call without await.
 *
 * @param {{ role: string, content: string }[]} messages - Recent conversation turns.
 */
export async function updateMemory(messages) {
  try {
    const current = readMemory();
    const today = new Date().toISOString().split('T')[0];

    // Only use plain string messages (ignore structured content blocks)
    const convoText = messages
      .filter(m => typeof m.content === 'string')
      .map(m => `${m.role.toUpperCase()}: ${m.content}`)
      .join('\n');

    const prompt = `You are a memory manager for an AI assistant with a single user.

CURRENT MEMORY FILE:
${current || '(empty — no facts recorded yet)'}

RECENT CONVERSATION:
${convoText}

TASK: Extract any NEW, durable facts about the user from the conversation (e.g. name, preferences, ongoing projects, important dates, things they want remembered).
- Do NOT include trivial or one-off statements.
- If nothing meaningful is new, return the current memory unchanged.
- Be concise.

Return ONLY the updated memory as a markdown document in this exact format, nothing else:

# User Memory
Last updated: ${today}

## Facts
- [fact]`;

    const response = await chat({
      systemPrompt: 'You are a memory manager. Return ONLY the updated memory markdown, nothing else.',
      messages: [{ role: 'user', content: prompt }],
    });

    const memoryText = extractText(response).trim();

    // Sanity check — only write if it matches expected format
    if (memoryText.startsWith('# User Memory')) {
      mkdirSync(path.dirname(MEMORY_PATH), { recursive: true });
      writeFileSync(MEMORY_PATH, memoryText, 'utf8');
      console.log('[memory] Long-term memory updated.');
    }
  } catch (err) {
    console.warn('[memory] Failed to update long-term memory:', err.message);
  }
}
