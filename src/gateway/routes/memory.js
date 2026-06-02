import { Router } from 'express';
import { readMemory, clearMemory } from '../../memory/longterm.js';

const router = Router();

/**
 * GET /memory
 * Returns the current long-term memory markdown content.
 */
router.get('/', (req, res) => {
  const memory = readMemory();
  res.json({ memory });
});

/**
 * DELETE /memory
 * Wipes the long-term memory file.
 */
router.delete('/', (req, res) => {
  clearMemory();
  res.json({ success: true, message: 'Long-term memory cleared.' });
});

export default router;
