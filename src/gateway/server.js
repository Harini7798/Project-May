import express from 'express';
import { fileURLToPath } from 'url';
import path from 'path';
import { config } from './config.js';
import { initCollection } from '../rag/vectorstore.js';
import { initSession } from '../memory/session.js';
import { startBot } from '../channels/telegram/bot.js';
import healthRouter   from './routes/health.js';
import chatRouter     from './routes/chat.js';
import ingestRouter   from './routes/ingest.js';
import clearRouter    from './routes/clear.js';
import historyRouter  from './routes/history.js';
import memoryRouter   from './routes/memory.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

// ── Middleware ────────────────────────────────────────────────────────────────

app.use(express.json());

// CORS — allow browser requests from any origin (local use)
app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, x-api-key');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS');
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  next();
});

// Serve the web UI from public/
const publicDir = path.resolve(__dirname, '../../public');
app.use(express.static(publicDir));

/**
 * Auth middleware — checks x-api-key header against API_SECRET_KEY env var.
 * Skipped for the health endpoint so the UI status bar works without a key.
 */
function authMiddleware(req, res, next) {
  const key = req.headers['x-api-key'];
  if (key !== config.apiSecretKey) {
    return res.status(401).json({ error: 'Unauthorized — invalid or missing x-api-key' });
  }
  next();
}

app.use('/chat', authMiddleware);
app.use('/ingest', authMiddleware);
app.use('/clear', authMiddleware);
app.use('/history', authMiddleware);
app.use('/memory', authMiddleware);

// ── Routes ────────────────────────────────────────────────────────────────────

app.use('/health',  healthRouter);
app.use('/chat',    chatRouter);
app.use('/ingest',  ingestRouter);
app.use('/clear',   clearRouter);
app.use('/history', historyRouter);
app.use('/memory',  memoryRouter);

// ── Error Handler ─────────────────────────────────────────────────────────────

app.use((err, req, res, _next) => {
  console.error('[ragbot] Unhandled error:', err);
  res.status(500).json({ error: err.message ?? 'Internal server error' });
});

// ── Startup ───────────────────────────────────────────────────────────────────

async function start() {
  try {
    console.log('[ragbot] Initializing ChromaDB collection...');
    await initCollection();

    console.log('[ragbot] Initializing SQLite session store...');
    initSession();

    if (config.telegramBotToken) {
      console.log('[ragbot] Starting Telegram bot...');
      startBot();
    } else {
      console.warn('[ragbot] TELEGRAM_BOT_TOKEN not set — bot disabled.');
    }

    app.listen(config.port, () => {
      console.log(`[ragbot] 🤖 RagBot listening on http://localhost:${config.port}`);
    });
  } catch (err) {
    console.error('[ragbot] Startup failed:', err);
    process.exit(1);
  }
}

start();

export default app;
