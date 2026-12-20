import { Router } from 'express';
import { authenticate, authorize, type AuthRequest } from '../middleware/auth.js';
import { getFarmerAnalytics, getBuyerAnalytics } from '../services/analytics.service.js';

const router = Router();

router.use(authenticate, authorize('farmer', 'buyer'));

// GET /api/analytics/me — Deterministic marketplace analytics for logged-in farmer or buyer
router.get('/me', async (req: AuthRequest, res) => {
  try {
    const analytics =
      req.user!.role === 'farmer'
        ? await getFarmerAnalytics(req.user!.userId)
        : await getBuyerAnalytics(req.user!.userId);
    res.json({ analytics });
  } catch (err) {
    console.error('Analytics error:', err);
    res.status(500).json({ error: 'Failed to load analytics' });
  }
});

export default router;
