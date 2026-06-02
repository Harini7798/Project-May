import { Router } from 'express';

const router = Router();

/**
 * GET /health
 * Simple liveness probe.
 */
router.get('/', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

export default router;
