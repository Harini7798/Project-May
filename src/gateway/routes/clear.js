import { Router } from 'express';
import { clearSession } from '../../memory/session.js';

const router = Router();

/**
 * DELETE /clear?session_id=xxx
 * Wipes conversation history for a given session from SQLite.
 */
router.delete('/', (req, res) => {
  const { session_id } = req.query;
  if (!session_id) {
    return res.status(400).json({ error: 'session_id query param is required' });
  }
  clearSession(session_id);
  res.json({ success: true, message: 'Session history cleared.' });
});

export default router;
