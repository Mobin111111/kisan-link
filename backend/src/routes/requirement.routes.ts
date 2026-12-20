import { Router } from 'express';
import { authenticate, authorize, type AuthRequest } from '../middleware/auth.js';
import {
  validateRequirementCreate,
  validateRequirementUpdate,
  createRequirement,
  listOwnRequirements,
  getOwnRequirement,
  updateOwnRequirement,
} from '../services/requirement.service.js';

const router = Router();

// All requirement routes require buyer role
router.use(authenticate, authorize('buyer'));

// POST /api/buyer/requirements
router.post('/', async (req: AuthRequest, res) => {
  const error = validateRequirementCreate(req.body);
  if (error) {
    res.status(400).json({ error });
    return;
  }
  try {
    const requirement = await createRequirement(req.user!.userId, req.body);
    res.status(201).json({ requirement });
  } catch (err) {
    console.error('Create requirement error:', err);
    res.status(500).json({ error: 'Failed to create requirement' });
  }
});

// GET /api/buyer/requirements
router.get('/', async (req: AuthRequest, res) => {
  try {
    const requirements = await listOwnRequirements(req.user!.userId);
    res.json({ requirements });
  } catch (err) {
    console.error('List requirements error:', err);
    res.status(500).json({ error: 'Failed to fetch requirements' });
  }
});

// GET /api/buyer/requirements/:id
router.get('/:id', async (req: AuthRequest, res) => {
  try {
    const requirement = await getOwnRequirement(req.user!.userId, req.params.id as string);
    res.json({ requirement });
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
    console.error('Get requirement error:', err);
    res.status(500).json({ error: 'Failed to fetch requirement' });
  }
});

// PATCH /api/buyer/requirements/:id
router.patch('/:id', async (req: AuthRequest, res) => {
  const error = validateRequirementUpdate(req.body);
  if (error) {
    res.status(400).json({ error });
    return;
  }
  try {
    const requirement = await updateOwnRequirement(req.user!.userId, req.params.id as string, req.body);
    res.json({ requirement });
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
    console.error('Update requirement error:', err);
    res.status(500).json({ error: 'Failed to update requirement' });
  }
});

export default router;
