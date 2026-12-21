import { Router } from 'express';
import { getMessages, sendMessage } from '../services/message.service.js';
import { authenticate, type AuthRequest } from '../middleware/auth.js';

const router = Router();

// GET /api/messages/:transactionId — Fetch chat for a specific deal
router.get('/:transactionId', authenticate, async (req: AuthRequest, res) => {
  const { transactionId: rawId } = req.params;
  const transactionId = typeof rawId === 'string' ? rawId : rawId[0];
  try {
    const messages = await getMessages(transactionId);
    res.json({ messages });
  } catch (err) {
    console.error('Fetch messages error:', err);
    res.status(500).json({ error: 'Failed to fetch messages' });
  }
});

// POST /api/messages — Send a new message
router.post('/', authenticate, async (req: AuthRequest, res) => {
  const { transactionId, content } = req.body;
  
  if (!transactionId || !content || !content.trim()) {
    res.status(400).json({ error: 'transactionId and content are required' });
    return;
  }

  try {
    const message = await sendMessage({
      transactionId,
      senderId: req.user!.userId,
      content: content.trim(),
    });
    res.status(201).json({ message });
  } catch (err) {
    console.error('Send message error:', err);
    res.status(500).json({ error: 'Failed to send message' });
  }
});

export default router;
