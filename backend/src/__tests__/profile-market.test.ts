import { describe, it, expect, beforeEach, vi } from 'vitest';
import request from 'supertest';

const { userStore, listingStore, requirementStore, mockPrisma, resetAll } = vi.hoisted(() => {
  const userStore = new Map<string, Record<string, unknown>>();
  const listingStore = new Map<string, Record<string, unknown>>();
  const requirementStore = new Map<string, Record<string, unknown>>();

  const mockPrisma = {
    user: {
      findUnique: async ({ where, select }: { where: { id?: string }; select?: Record<string, unknown> }) => {
        const u = where.id ? userStore.get(where.id) : null;
        if (!u) return null;
        if (select) {
          const out: Record<string, unknown> = {};
          for (const key of Object.keys(select)) {
            if (key === 'cropListings') {
              out.cropListings = [...listingStore.values()].filter((l) => l.farmerId === u.id);
            } else if (key === 'requirements') {
              out.requirements = [...requirementStore.values()].filter((r) => r.buyerId === u.id);
            } else {
              out[key] = u[key];
            }
          }
          return out;
        }
        return { ...u };
      },
      update: async ({ where, data }: { where: { id: string }; data: Record<string, unknown> }) => {
        const u = userStore.get(where.id);
        if (!u) throw new Error('User not found');
        Object.assign(u, data, { updatedAt: new Date() });
        return { ...u };
      },
    },
    cropListing: {
      findMany: async () => {
        return [...listingStore.values()].map((l) => ({
          ...l,
          farmer: userStore.get(l.farmerId as string) ?? null,
        }));
      },
    },
    requirement: {
      findMany: async () => {
        return [...requirementStore.values()].map((r) => ({
          ...r,
          buyer: userStore.get(r.buyerId as string) ?? null,
        }));
      },
    },
  };

  const resetAll = () => {
    userStore.clear();
    listingStore.clear();
    requirementStore.clear();
  };

  return { userStore, listingStore, requirementStore, mockPrisma, resetAll };
});

vi.mock('../db/client.js', () => ({ prisma: mockPrisma }));

import { createApp } from '../app.js';
import { signToken } from '../lib/jwt.js';

process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-jwt-secret-key';

const app = createApp();

describe('Profile Edit & Public Market Map APIs', () => {
  let token: string;

  beforeEach(() => {
    resetAll();
    userStore.set('user-1', {
      id: 'user-1',
      phone: '9000000001',
      passwordHash: 'secret-hash',
      name: 'Ramesh Patel',
      role: 'farmer',
      location: 'Sehore, MP',
      lat: 23.2016,
      lng: 77.0851,
      isVerified: true,
      rating: 4.8,
      totalTransactions: 12,
    });
    userStore.set('user-2', {
      id: 'user-2',
      phone: '9100000001',
      passwordHash: 'secret-hash-2',
      name: 'Bhopal Agro Traders',
      role: 'buyer',
      location: 'Bhopal, MP',
      lat: 23.2599,
      lng: 77.4126,
      isVerified: true,
      rating: 4.6,
      totalTransactions: 25,
    });
    listingStore.set('listing-1', {
      id: 'listing-1',
      farmerId: 'user-1',
      cropName: 'Wheat',
      variety: 'Sharbati',
      grade: 'A',
      quantityQuintals: 45,
      askingPricePerQ: 2550,
      pickupTerms: 'buyer_pickup',
      status: 'active',
    });
    requirementStore.set('req-1', {
      id: 'req-1',
      buyerId: 'user-2',
      cropName: 'Wheat',
      minQuantity: 40,
      targetGrade: 'A',
      maxBudgetPerQ: 2700,
      preferredLogistics: 'buyer_pickup',
      status: 'active',
    });
    token = signToken({ userId: 'user-1', role: 'farmer' });
  });

  it('updates own profile name & location and resolves MP coordinates without leaking passwordHash', async () => {
    const res = await request(app)
      .patch('/api/auth/me')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Ramesh Singh', location: 'Indore, MP' });

    expect(res.status).toBe(200);
    expect(res.body.user.name).toBe('Ramesh Singh');
    expect(res.body.user.location).toBe('Indore, MP');
    expect(res.body.user.lat).toBeCloseTo(22.7196, 3);
    expect(res.body.user.passwordHash).toBeUndefined();
  });

  it('rejects changing role or phone via PATCH /api/auth/me (400)', async () => {
    const res = await request(app)
      .patch('/api/auth/me')
      .set('Authorization', `Bearer ${token}`)
      .send({ role: 'admin' });
    expect(res.status).toBe(400);
  });

  it('serves public market overview without auth and without leaking phone/passwordHash', async () => {
    const res = await request(app).get('/api/market/overview');
    expect(res.status).toBe(200);
    expect(res.body.mandiHubs.length).toBeGreaterThan(0);
    expect(res.body.listings).toHaveLength(1);
    expect(res.body.requirements).toHaveLength(1);
    expect(res.body.listings[0].phone).toBeUndefined();
    expect(res.body.listings[0].passwordHash).toBeUndefined();
  });

  it('serves safe counterparty profile to authenticated users without phone', async () => {
    const unauth = await request(app).get('/api/market/users/user-2');
    expect(unauth.status).toBe(401);

    const res = await request(app)
      .get('/api/market/users/user-2')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.user.name).toBe('Bhopal Agro Traders');
    expect(res.body.user.phone).toBeUndefined();
    expect(res.body.user.requirements).toHaveLength(1);
  });
});
