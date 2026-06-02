import { Router } from 'express';
import { getHistory } from '../../memory/session.js';

const router = Router();

/**
 * GET /history?session_id=xxx
 * Returns the stored conversation history for a session.
 */
router.get('/', (req, res) => {
  const { session_id } = req.query;
  if (!session_id) {
    return res.status(400).json({ error: 'session_id query param is required' });
  }
  const history = getHistory(session_id);
  res.json({ history });
});

export default router;
