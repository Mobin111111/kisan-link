import { Router } from 'express';
import { signup, login, updateProfile } from '../services/auth.service.js';
import { authenticate, type AuthRequest } from '../middleware/auth.js';
import { prisma } from '../db/client.js';

const router = Router();

// ── Validation helpers (keep simple, no external validator needed) ──

function validateSignup(body: Record<string, unknown>): string | null {
  if (!body.phone || typeof body.phone !== 'string' || !body.phone.trim()) return 'phone is required';
  if (!/^\d{10,13}$/.test(body.phone.replace(/[\s\-()]/g, ''))) return 'phone must be 10-13 digits';
  if (!body.password || typeof body.password !== 'string' || body.password.length < 6)
    return 'password is required (min 6 characters)';
  if (!body.name || typeof body.name !== 'string' || !body.name.trim()) return 'name is required';
  if (!body.role || (body.role !== 'farmer' && body.role !== 'buyer'))
    return 'role must be farmer or buyer';
  if (!body.location || typeof body.location !== 'string' || !body.location.trim()) return 'location is required';
  return null;
}

function validateLogin(body: Record<string, unknown>): string | null {
  if (!body.phone || typeof body.phone !== 'string' || !body.phone.trim()) return 'phone is required';
  if (!body.password || typeof body.password !== 'string' || !body.password) return 'password is required';
  return null;
}

// ── POST /api/auth/signup ──
router.post('/signup', async (req, res) => {
  const error = validateSignup(req.body);
  if (error) {
    res.status(400).json({ error });
    return;
  }

  const { phone, password, name, role, location } = req.body as {
    phone: string;
    password: string;
    name: string;
    role: 'farmer' | 'buyer';
    location: string;
  };

  const cleanPhone = phone.replace(/[\s\-()]/g, '');

  try {
    const result = await signup({ phone: cleanPhone, password, name: name.trim(), role, location: location.trim() });
    res.status(201).json({ message: 'Account created', user: result.user, token: result.token });
  } catch (err: unknown) {
    const e = err as Error & { statusCode?: number };
    if (e.statusCode === 409) {
      res.status(409).json({ error: e.message });
      return;
    }
    console.error('Signup error:', e);
    res.status(500).json({ error: 'Failed to create account' });
  }
});

// ── POST /api/auth/login ──
router.post('/login', async (req, res) => {
  const error = validateLogin(req.body);
  if (error) {
    res.status(400).json({ error });
    return;
  }

  const { phone, password } = req.body as { phone: string; password: string };
  const cleanPhone = phone.replace(/[\s\-()]/g, '');

  try {
    const result = await login({ phone: cleanPhone, password });
    res.json({ message: 'Login successful', user: result.user, token: result.token });
  } catch (err: unknown) {
    const e = err as Error & { statusCode?: number };
    if (e.statusCode === 401) {
      res.status(401).json({ error: e.message });
      return;
    }
    console.error('Login error:', e);
    res.status(500).json({ error: 'Login failed' });
  }
});

// ── GET /api/auth/me — returns current user (for frontend to hydrate after reload) ──
router.get('/me', authenticate, async (req: AuthRequest, res) => {
  try {
    const user = await prisma.user.findUnique({ where: { id: req.user!.userId } });
    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }
    const { passwordHash: _omit, ...safe } = user;
    res.json({ user: safe });
  } catch (err) {
    console.error('Me error:', err);
    res.status(500).json({ error: 'Failed to fetch user' });
  }
});

// ── PATCH /api/auth/me — update current user's name / location ──
router.patch('/me', authenticate, async (req: AuthRequest, res) => {
  const body = (req.body ?? {}) as Record<string, unknown>;
  if ('role' in body || 'phone' in body || 'password' in body || 'passwordHash' in body) {
    res.status(400).json({ error: 'Only name and location can be updated' });
    return;
  }
  if (body.name !== undefined && (typeof body.name !== 'string' || body.name.trim().length < 2)) {
    res.status(400).json({ error: 'name must be at least 2 characters' });
    return;
  }
  if (body.location !== undefined && (typeof body.location !== 'string' || !body.location.trim())) {
    res.status(400).json({ error: 'location cannot be empty' });
    return;
  }
  if (body.name === undefined && body.location === undefined) {
    res.status(400).json({ error: 'Provide name or location to update' });
    return;
  }

  try {
    const user = await updateProfile(req.user!.userId, {
      name: body.name as string | undefined,
      location: body.location as string | undefined,
    });
    res.json({ user });
  } catch (err: unknown) {
    const e = err as Error & { statusCode?: number };
    if (e.statusCode === 404) {
      res.status(404).json({ error: e.message });
      return;
    }
    console.error('Update profile error:', err);
    res.status(500).json({ error: 'Failed to update profile' });
  }
});

export default router;
