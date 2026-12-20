import { Router } from 'express';
import { authenticate, authorize, type AuthRequest } from '../middleware/auth.js';
import {
  listTransactionsForUser,
  advanceTransactionStage,
} from '../services/transaction.service.js';

const router = Router();

router.use(authenticate, authorize('farmer', 'buyer'));

// GET /api/transactions — List all transactions for logged-in farmer or buyer
router.get('/', async (req: AuthRequest, res) => {
  try {
    const transactions = await listTransactionsForUser(req.user!.userId, req.user!.role);
    res.json({ transactions });
  } catch (err) {
    console.error('List transactions error:', err);
    res.status(500).json({ error: 'Failed to fetch transactions' });
  }
});

// PATCH /api/transactions/:id/stage — Advance transaction strictly one stage forward
router.patch('/:id/stage', async (req: AuthRequest, res) => {
  const requestedStage =
    req.body && typeof req.body === 'object' && 'stage' in req.body
      ? (req.body.stage as string | undefined)
      : undefined;

  try {
    const transaction = await advanceTransactionStage(
      req.user!.userId,
      req.user!.role,
      req.params.id as string,
      requestedStage
    );
    res.json({ transaction });
  } catch (err: unknown) {
    const e = err as Error & { statusCode?: number };
    if (e.statusCode === 400 || e.statusCode === 403 || e.statusCode === 404) {
      res.status(e.statusCode).json({ error: e.message });
      return;
    }
    console.error('Advance transaction stage error:', err);
    res.status(500).json({ error: 'Failed to advance transaction stage' });
  }
});

export default router;
