import { Router } from 'express';
import { retrieve } from '../../rag/retriever.js';
import { getHistory, addMessage } from '../../memory/session.js';
import { readMemory, updateMemory } from '../../memory/longterm.js';
import { buildSystemPrompt } from '../../agent/prompts.js';
import { runAgentLoop } from '../../agent/executor.js';

const router = Router();

/**
 * POST /chat
 * Body: { message: string, session_id: string }
 * Returns: { reply: string }
 */
router.post('/', async (req, res, next) => {
  try {
    const { message, session_id } = req.body;

    if (!message || !session_id) {
      return res.status(400).json({ error: 'message and session_id are required' });
    }

    // 1. Retrieve relevant document chunks from ChromaDB
    const chunks = await retrieve(message);
    const context = chunks.map(c => c.text).join('\n\n---\n\n');

    // 2. Load conversation history (short-term, SQLite)
    const history = getHistory(session_id);

    // 3. Load long-term user memory (single markdown file)
    const userMemory = readMemory();

    // 4. Build system prompt with context + memory
    const systemPrompt = buildSystemPrompt(context, userMemory);

    // 5. Build messages array for the LLM
    const messages = [
      ...history.map(h => ({ role: h.role, content: h.content })),
      { role: 'user', content: message },
    ];

    // 6. Run through agent executor (handles tool calls if any)
    const reply = await runAgentLoop(systemPrompt, messages);

    // 7. Persist both turns to SQLite
    addMessage(session_id, 'user', message);
    addMessage(session_id, 'assistant', reply);

    // 8. Fire-and-forget: update long-term memory in background
    updateMemory([
      ...messages,
      { role: 'assistant', content: reply },
    ]);

    res.json({ reply });
  } catch (err) {
    next(err);
  }
});

export default router;

