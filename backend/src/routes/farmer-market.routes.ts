import { Router } from 'express';
import { authenticate, authorize, type AuthRequest } from '../middleware/auth.js';
import { getBestPlacesToSell } from '../services/market-match.service.js';

const router = Router();

router.use(authenticate, authorize('farmer'));

// GET /api/farmer/best-place-to-sell/:listingId
router.get('/:listingId', async (req: AuthRequest, res) => {
  try {
    const results = await getBestPlacesToSell(req.user!.userId, req.params.listingId as string);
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
    console.error('Best place to sell error:', err);
    res.status(500).json({ error: 'Failed to fetch best places to sell' });
  }
});

export default router;
