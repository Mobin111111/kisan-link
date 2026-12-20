import { Router } from 'express';
import { authenticate, authorize } from '../middleware/auth.js';
import {
  getAdminOverview,
  setUserVerification,
  updateListingStatusAdmin,
} from '../services/admin.service.js';

const router = Router();

router.use(authenticate, authorize('admin'));

// GET /api/admin/overview — Platform metrics, users, listings, and transactions
router.get('/overview', async (_req, res) => {
  try {
    const overview = await getAdminOverview();
    res.json(overview);
  } catch (err) {
    console.error('Admin overview error:', err);
    res.status(500).json({ error: 'Failed to load admin overview' });
  }
});

// PATCH /api/admin/users/:id/verify — Toggle verified trust badge for a user
router.patch('/users/:id/verify', async (req, res) => {
  const isVerified = req.body?.isVerified;
  if (typeof isVerified !== 'boolean') {
    res.status(400).json({ error: 'isVerified must be a boolean' });
    return;
  }
  try {
    const user = await setUserVerification(req.params.id as string, isVerified);
    res.json({ user });
  } catch (err: unknown) {
    const e = err as Error & { statusCode?: number };
    if (e.statusCode === 404) {
      res.status(404).json({ error: e.message });
      return;
    }
    console.error('Admin verify user error:', err);
    res.status(500).json({ error: 'Failed to update user verification' });
  }
});

// PATCH /api/admin/listings/:id/status — Moderate a listing status (active | sold | expired)
router.patch('/listings/:id/status', async (req, res) => {
  const status = req.body?.status;
  if (typeof status !== 'string' || !['active', 'sold', 'expired'].includes(status)) {
    res.status(400).json({ error: 'status must be active, sold, or expired' });
    return;
  }
  try {
    const listing = await updateListingStatusAdmin(
      req.params.id as string,
      status as 'active' | 'sold' | 'expired'
    );
    res.json({ listing });
  } catch (err: unknown) {
    const e = err as Error & { statusCode?: number };
    if (e.statusCode === 404) {
      res.status(404).json({ error: e.message });
      return;
    }
    console.error('Admin update listing error:', err);
    res.status(500).json({ error: 'Failed to update listing status' });
  }
});

export default router;
