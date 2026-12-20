import { describe, it, expect, beforeAll, beforeEach, vi } from 'vitest';
import request from 'supertest';
import jwt from 'jsonwebtoken';

// ── In-memory Prisma mock (hoisted so vi.mock factory can access it) ──
const { store, mockPrisma, resetStore } = vi.hoisted(() => {
  const store = new Map<string, Record<string, unknown>>();
  let idCounter = 0;

  const mockPrisma = {
    user: {
      findUnique: async ({ where }: { where: { phone?: string; id?: string } }) => {
        if (where.phone) {
          for (const u of store.values()) if (u.phone === where.phone) return { ...u };
          return null;
        }
        if (where.id) {
          const u = store.get(where.id);
          return u ? { ...u } : null;
        }
        return null;
      },
      create: async ({ data }: { data: Record<string, unknown> }) => {
        idCounter += 1;
        const id = `test-user-${idCounter}`;
        const now = new Date();
        const user: Record<string, unknown> = {
          id,
          phone: data.phone as string,
          passwordHash: data.passwordHash as string,
          name: data.name as string,
          role: data.role as string,
          location: data.location as string,
          lat: (data.lat as number | null) ?? null,
          lng: (data.lng as number | null) ?? null,
          isVerified: false,
          rating: 0,
          totalTransactions: 0,
          createdAt: now,
          updatedAt: now,
        };
        store.set(id, user);
        return { ...user };
      },
    },
    $queryRaw: async () => [{ ok: 1 }],
    $disconnect: async () => {},
  };

  const resetStore = () => {
    store.clear();
    idCounter = 0;
  };

  return { store, mockPrisma, resetStore };
});

vi.mock('../db/client.js', () => ({
  prisma: mockPrisma,
}));

import { createApp } from '../app.js';

const app = createApp();

beforeAll(() => {
  process.env.JWT_SECRET = 'test-secret-for-unit-tests-only-32chars';
});

beforeEach(() => {
  resetStore();
});

// ── Farmer ──
describe('Farmer auth', () => {
  it('farmer signup succeeds', async () => {
    const res = await request(app).post('/api/auth/signup').send({
      phone: '9876543210',
      password: 'secret123',
      name: 'Ramesh Kumar',
      role: 'farmer',
      location: 'Sehore, MP',
    });
    expect(res.status).toBe(201);
    expect(res.body.user).toBeDefined();
    expect(res.body.user.phone).toBe('9876543210');
    expect(res.body.user.role).toBe('farmer');
    expect(res.body.token).toBeDefined();
    expect(res.body.user.passwordHash).toBeUndefined();
    expect(res.body.passwordHash).toBeUndefined();
  });

  it('farmer password is stored as bcrypt hash', async () => {
    await request(app).post('/api/auth/signup').send({
      phone: '9876543220',
      password: 'myFarmPass1',
      name: 'Sita Devi',
      role: 'farmer',
      location: 'Bhopal, MP',
    });
    const stored = [...store.values()].find((u) => u.phone === '9876543220') as Record<string, string> | undefined;
    expect(stored).toBeDefined();
    expect(stored!.passwordHash).not.toBe('myFarmPass1');
    expect(stored!.passwordHash.startsWith('$2a$') || stored!.passwordHash.startsWith('$2b$')).toBe(true);
  });

  it('farmer login succeeds with correct credentials', async () => {
    await request(app).post('/api/auth/signup').send({
      phone: '9876543230',
      password: 'goodpass1',
      name: 'Farmer A',
      role: 'farmer',
      location: 'Indore, MP',
    });
    const res = await request(app).post('/api/auth/login').send({
      phone: '9876543230',
      password: 'goodpass1',
    });
    expect(res.status).toBe(200);
    expect(res.body.token).toBeDefined();
    expect(res.body.user.passwordHash).toBeUndefined();
  });

  it('farmer login fails with incorrect credentials', async () => {
    await request(app).post('/api/auth/signup').send({
      phone: '9876543240',
      password: 'correct123',
      name: 'Farmer B',
      role: 'farmer',
      location: 'Ujjain, MP',
    });
    const res = await request(app).post('/api/auth/login').send({
      phone: '9876543240',
      password: 'wrongpass',
    });
    expect(res.status).toBe(401);
    expect(res.body.error).toMatch(/invalid credentials/i);
  });

  it('farmer receives a valid JWT', async () => {
    const signup = await request(app).post('/api/auth/signup').send({
      phone: '9876543250',
      password: 'validjwt1',
      name: 'Farmer C',
      role: 'farmer',
      location: 'Dewas, MP',
    });
    const token: string = signup.body.token;
    expect(token.split('.')).toHaveLength(3);
    const decoded = jwt.verify(token, process.env.JWT_SECRET!) as { userId: string; role: string };
    expect(decoded.userId).toBe(signup.body.user.id);
    expect(decoded.role).toBe('farmer');
    expect((decoded as Record<string, unknown>).password).toBeUndefined();
    expect((decoded as Record<string, unknown>).passwordHash).toBeUndefined();
  });
});

// ── Buyer ──
describe('Buyer auth', () => {
  it('buyer signup succeeds', async () => {
    const res = await request(app).post('/api/auth/signup').send({
      phone: '9876543260',
      password: 'buyerPass1',
      name: 'Priya Traders',
      role: 'buyer',
      location: 'Bhopal, MP',
    });
    expect(res.status).toBe(201);
    expect(res.body.user.role).toBe('buyer');
    expect(res.body.token).toBeDefined();
  });

  it('buyer password is stored as bcrypt hash', async () => {
    await request(app).post('/api/auth/signup').send({
      phone: '9876543270',
      password: 'buyerSecret',
      name: 'Buyer Hash Test',
      role: 'buyer',
      location: 'Indore, MP',
    });
    const stored = [...store.values()].find((u) => u.phone === '9876543270') as Record<string, string> | undefined;
    expect(stored!.passwordHash).not.toBe('buyerSecret');
    expect(stored!.passwordHash.startsWith('$2')).toBe(true);
  });

  it('buyer login succeeds with correct credentials', async () => {
    await request(app).post('/api/auth/signup').send({
      phone: '9876543280',
      password: 'buyerOk123',
      name: 'Buyer Login',
      role: 'buyer',
      location: 'Vidisha, MP',
    });
    const res = await request(app).post('/api/auth/login').send({
      phone: '9876543280',
      password: 'buyerOk123',
    });
    expect(res.status).toBe(200);
    expect(res.body.token).toBeDefined();
  });

  it('buyer login fails with incorrect credentials', async () => {
    await request(app).post('/api/auth/signup').send({
      phone: '9876543290',
      password: 'rightBuyer1',
      name: 'Buyer Fail',
      role: 'buyer',
      location: 'Sehore, MP',
    });
    const res = await request(app).post('/api/auth/login').send({
      phone: '9876543290',
      password: 'wrongBuyer',
    });
    expect(res.status).toBe(401);
  });

  it('buyer receives a valid JWT', async () => {
    const signup = await request(app).post('/api/auth/signup').send({
      phone: '9876543300',
      password: 'buyerJwt123',
      name: 'Buyer JWT',
      role: 'buyer',
      location: 'Bhopal, MP',
    });
    const decoded = jwt.verify(signup.body.token, process.env.JWT_SECRET!) as { role: string };
    expect(decoded.role).toBe('buyer');
  });
});

// ── Duplicate + validation ──
describe('Duplicate and validation', () => {
  it('duplicate signup is rejected (409)', async () => {
    await request(app).post('/api/auth/signup').send({
      phone: '9876543310',
      password: 'pass1234',
      name: 'Dup Test',
      role: 'farmer',
      location: 'Sehore, MP',
    });
    const res = await request(app).post('/api/auth/signup').send({
      phone: '9876543310',
      password: 'pass1234',
      name: 'Dup Test 2',
      role: 'farmer',
      location: 'Sehore, MP',
    });
    expect(res.status).toBe(409);
  });

  it('unsupported role is rejected (400)', async () => {
    const res = await request(app).post('/api/auth/signup').send({
      phone: '9876543320',
      password: 'pass1234',
      name: 'Bad Role',
      role: 'admin',
      location: 'Sehore, MP',
    });
    expect(res.status).toBe(400);
  });

  it('empty password is rejected', async () => {
    const res = await request(app).post('/api/auth/signup').send({
      phone: '9876543330',
      password: '',
      name: 'No Pass',
      role: 'farmer',
      location: 'Sehore, MP',
    });
    expect(res.status).toBe(400);
  });

  it('invalid credentials message does not leak existence', async () => {
    const res = await request(app).post('/api/auth/login').send({
      phone: '9999999999',
      password: 'whatever1',
    });
    expect(res.status).toBe(401);
    expect(res.body.error.toLowerCase()).not.toContain('not found');
    expect(res.body.error).toMatch(/invalid credentials/i);
  });
});

// ── JWT middleware ──
describe('JWT verification', () => {
  it('valid JWT verifies (GET /api/auth/me)', async () => {
    const signup = await request(app).post('/api/auth/signup').send({
      phone: '9876543340',
      password: 'mePass123',
      name: 'Me User',
      role: 'farmer',
      location: 'Sehore, MP',
    });
    const token = signup.body.token;
    const res = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.user.phone).toBe('9876543340');
    expect(res.body.user.passwordHash).toBeUndefined();
  });

  it('missing JWT is rejected (401)', async () => {
    const res = await request(app).get('/api/auth/me');
    expect(res.status).toBe(401);
  });

  it('malformed JWT is rejected (401)', async () => {
    const res = await request(app).get('/api/auth/me').set('Authorization', 'Bearer not.a.valid.token');
    expect(res.status).toBe(401);
  });

  it('malformed Authorization header (no Bearer) is rejected', async () => {
    const res = await request(app).get('/api/auth/me').set('Authorization', 'just-a-token');
    expect(res.status).toBe(401);
  });

  it('expired JWT is rejected', async () => {
    const expired = jwt.sign({ userId: 'x', role: 'farmer' }, process.env.JWT_SECRET!, { expiresIn: '1ms' });
    await new Promise((r) => setTimeout(r, 20));
    const res = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${expired}`);
    expect(res.status).toBe(401);
    expect(res.body.error.toLowerCase()).toContain('expired');
  });

  it('JWT payload contains only userId and role', async () => {
    const signup = await request(app).post('/api/auth/signup').send({
      phone: '9876543350',
      password: 'payload123',
      name: 'Payload Check',
      role: 'buyer',
      location: 'Bhopal, MP',
    });
    const decoded = jwt.decode(signup.body.token) as Record<string, unknown>;
    expect(decoded.userId).toBeDefined();
    expect(decoded.role).toBeDefined();
    expect(decoded.password).toBeUndefined();
    expect(decoded.passwordHash).toBeUndefined();
    expect(decoded.phone).toBeUndefined();
    expect(decoded.name).toBeUndefined();
  });
});

// ── Role middleware ──
describe('Role authorization', () => {
  it('farmer can access farmer-only route, buyer cannot', async () => {
    const { authenticate, authorize } = await import('../middleware/auth.js');
    // Build isolated app so test routes are registered before the 404 handler
    const express = (await import('express')).default;
    const authRoutes = (await import('../routes/auth.routes.js')).default;
    const testApp = express();
    testApp.use(express.json());
    testApp.use('/api/auth', authRoutes);
    testApp.get('/api/test/farmer-only', authenticate, authorize('farmer'), (_req, res) => res.json({ ok: true }));
    testApp.get('/api/test/buyer-only', authenticate, authorize('buyer'), (_req, res) => res.json({ ok: true }));

    const farmerSignup = await request(testApp).post('/api/auth/signup').send({
      phone: '9876543360',
      password: 'farmerRole1',
      name: 'Farmer Role',
      role: 'farmer',
      location: 'Sehore, MP',
    });
    const buyerSignup = await request(testApp).post('/api/auth/signup').send({
      phone: '9876543370',
      password: 'buyerRole1',
      name: 'Buyer Role',
      role: 'buyer',
      location: 'Bhopal, MP',
    });

    const farmerOk = await request(testApp)
      .get('/api/test/farmer-only')
      .set('Authorization', `Bearer ${farmerSignup.body.token}`);
    expect(farmerOk.status).toBe(200);

    const buyerBlocked = await request(testApp)
      .get('/api/test/farmer-only')
      .set('Authorization', `Bearer ${buyerSignup.body.token}`);
    expect(buyerBlocked.status).toBe(403);

    const buyerOk = await request(testApp)
      .get('/api/test/buyer-only')
      .set('Authorization', `Bearer ${buyerSignup.body.token}`);
    expect(buyerOk.status).toBe(200);

    const farmerBlocked = await request(testApp)
      .get('/api/test/buyer-only')
      .set('Authorization', `Bearer ${farmerSignup.body.token}`);
    expect(farmerBlocked.status).toBe(403);
  });
});

// ── Security ──
describe('Security checks', () => {
  it('signup response never contains passwordHash', async () => {
    const res = await request(app).post('/api/auth/signup').send({
      phone: '9876543380',
      password: 'secCheck1',
      name: 'Sec Check',
      role: 'farmer',
      location: 'Sehore, MP',
    });
    expect(JSON.stringify(res.body)).not.toContain('passwordHash');
    expect(JSON.stringify(res.body)).not.toContain('password_hash');
  });

  it('login response never contains passwordHash', async () => {
    await request(app).post('/api/auth/signup').send({
      phone: '9876543390',
      password: 'secCheck2',
      name: 'Sec Check 2',
      role: 'farmer',
      location: 'Sehore, MP',
    });
    const res = await request(app).post('/api/auth/login').send({
      phone: '9876543390',
      password: 'secCheck2',
    });
    expect(JSON.stringify(res.body)).not.toContain('passwordHash');
  });
});
