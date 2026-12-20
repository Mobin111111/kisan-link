import { Router } from 'express';
import { authenticate, authorize, type AuthRequest } from '../middleware/auth.js';
import {
  validateOfferCreate,
  validateOfferRespond,
  createOffer,
  listOffersForUser,
  respondToOffer,
} from '../services/offer.service.js';

const router = Router();

// All offer routes require authentication as farmer or buyer
router.use(authenticate, authorize('farmer', 'buyer'));

// POST /api/offers — Buyer sends an offer on a matched listing
router.post('/', authorize('buyer'), async (req: AuthRequest, res) => {
  const error = validateOfferCreate(req.body);
  if (error) {
    res.status(400).json({ error });
    return;
  }
  try {
    const offer = await createOffer(req.user!.userId, req.body);
    res.status(201).json({ offer });
  } catch (err: unknown) {
    const e = err as Error & { statusCode?: number };
    if (e.statusCode === 400 || e.statusCode === 403 || e.statusCode === 404) {
      res.status(e.statusCode).json({ error: e.message });
      return;
    }
    console.error('Create offer error:', err);
    res.status(500).json({ error: 'Failed to create offer' });
  }
});

// GET /api/offers — Farmer sees received offers; Buyer sees sent offers
router.get('/', async (req: AuthRequest, res) => {
  try {
    const offers = await listOffersForUser(req.user!.userId, req.user!.role);
    res.json({ offers });
  } catch (err) {
    console.error('List offers error:', err);
    res.status(500).json({ error: 'Failed to fetch offers' });
  }
});

// POST /api/offers/:id/respond — Accept, reject, or counter an offer
router.post('/:id/respond', async (req: AuthRequest, res) => {
  const error = validateOfferRespond(req.body);
  if (error) {
    res.status(400).json({ error });
    return;
  }
  try {
    const result = await respondToOffer(
      req.user!.userId,
      req.user!.role,
      req.params.id as string,
      req.body
    );
    res.json(result);
  } catch (err: unknown) {
    const e = err as Error & { statusCode?: number };
    if (e.statusCode === 400 || e.statusCode === 403 || e.statusCode === 404) {
      res.status(e.statusCode).json({ error: e.message });
      return;
    }
    console.error('Respond offer error:', err);
    res.status(500).json({ error: 'Failed to respond to offer' });
  }
});

export default router;
