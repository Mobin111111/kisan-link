import { Router } from 'express';
import { authenticate, authorize, type AuthRequest } from '../middleware/auth.js';
import {
  validateListingCreate,
  validateListingUpdate,
  createListing,
  listOwnListings,
  getOwnListing,
  updateOwnListing,
} from '../services/listing.service.js';

const router = Router();

// All listing routes require farmer role
router.use(authenticate, authorize('farmer'));

// POST /api/farmer/listings
router.post('/', async (req: AuthRequest, res) => {
  const error = validateListingCreate(req.body);
  if (error) {
    res.status(400).json({ error });
    return;
  }
  try {
    const listing = await createListing(req.user!.userId, req.body);
    res.status(201).json({ listing });
  } catch (err) {
    console.error('Create listing error:', err);
    res.status(500).json({ error: 'Failed to create listing' });
  }
});

// GET /api/farmer/listings
router.get('/', async (req: AuthRequest, res) => {
  try {
    const listings = await listOwnListings(req.user!.userId);
    res.json({ listings });
  } catch (err) {
    console.error('List listings error:', err);
    res.status(500).json({ error: 'Failed to fetch listings' });
  }
});

// GET /api/farmer/listings/:id
router.get('/:id', async (req: AuthRequest, res) => {
  try {
    const listing = await getOwnListing(req.user!.userId, req.params.id as string);
    res.json({ listing });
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
    console.error('Get listing error:', err);
    res.status(500).json({ error: 'Failed to fetch listing' });
  }
});

// PATCH /api/farmer/listings/:id
router.patch('/:id', async (req: AuthRequest, res) => {
  const error = validateListingUpdate(req.body);
  if (error) {
    res.status(400).json({ error });
    return;
  }
  try {
    const listing = await updateOwnListing(req.user!.userId, req.params.id as string, req.body);
    res.json({ listing });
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
    if (e.statusCode === 400) {
      res.status(400).json({ error: e.message });
      return;
    }
    console.error('Update listing error:', err);
    res.status(500).json({ error: 'Failed to update listing' });
  }
});

export default router;
