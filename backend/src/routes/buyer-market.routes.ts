import { Router } from 'express';
import { authenticate, authorize, type AuthRequest } from '../middleware/auth.js';
import { getMatchingFarmers } from '../services/market-match.service.js';

const router = Router();

router.use(authenticate, authorize('buyer'));

// GET /api/buyer/matching-farmers/:requirementId
router.get('/:requirementId', async (req: AuthRequest, res) => {
  try {
    const results = await getMatchingFarmers(req.user!.userId, req.params.requirementId as string);
    res.json({ results });
  } catch (err: unknown) {
    const e = err as Error & { statusCode?: number };
    if (e.statusCode === 404) {
      res.status(404).json({ error: e.message });
      return;
    }
    if (e.statusCode === 403) {
      res.status(403).json({ error: e.message });
      return;
    }
    console.error('Matching farmers error:', err);
    res.status(500).json({ error: 'Failed to fetch matching farmers' });
  }
});

export default router;
