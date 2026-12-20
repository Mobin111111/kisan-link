import { describe, it, expect, beforeAll, beforeEach, vi } from 'vitest';
import request from 'supertest';

// ── Hoisted in-memory Prisma mock ──
const { userStore, listingStore, requirementStore, mockPrisma, resetAll } = vi.hoisted(() => {
  const userStore = new Map<string, Record<string, unknown>>();
  const listingStore = new Map<string, Record<string, unknown>>();
  const requirementStore = new Map<string, Record<string, unknown>>();
  let userIdCounter = 0;
  let listingIdCounter = 0;
  let reqIdCounter = 0;

  const mockPrisma = {
    user: {
      findUnique: async ({ where }: { where: { phone?: string; id?: string } }) => {
        if (where.phone) {
          for (const u of userStore.values()) if (u.phone === where.phone) return { ...u };
          return null;
        }
        if (where.id) {
          const u = userStore.get(where.id);
          return u ? { ...u } : null;
        }
        return null;
      },
      create: async ({ data }: { data: Record<string, unknown> }) => {
        userIdCounter += 1;
        const id = `user-${userIdCounter}`;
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
        userStore.set(id, user);
        return { ...user };
      },
    },
    cropListing: {
      create: async ({ data }: { data: Record<string, unknown> }) => {
        listingIdCounter += 1;
        const id = `listing-${listingIdCounter}`;
        const now = new Date();
        const rec: Record<string, unknown> = {
          id,
          farmerId: data.farmerId as string,
          cropName: data.cropName as string,
          variety: data.variety as string,
          grade: data.grade as string,
          quantityQuintals: data.quantityQuintals as number,
          askingPricePerQ: data.askingPricePerQ as number,
          pickupTerms: data.pickupTerms as string,
          harvestDate: data.harvestDate as Date,
          status: 'active',
          createdAt: now,
          updatedAt: now,
        };
        listingStore.set(id, rec);
        return { ...rec };
      },
      findMany: async ({ where, orderBy }: { where?: { farmerId?: string }; orderBy?: unknown }) => {
        let arr = [...listingStore.values()];
        if (where?.farmerId) arr = arr.filter((r) => r.farmerId === where.farmerId);
        // orderBy createdAt desc — simple reverse by insertion
        arr = arr.reverse();
        return arr.map((r) => ({ ...r }));
      },
      findUnique: async ({ where }: { where: { id: string } }) => {
        const r = listingStore.get(where.id);
        return r ? { ...r } : null;
      },
      update: async ({ where, data }: { where: { id: string }; data: Record<string, unknown> }) => {
        const existing = listingStore.get(where.id);
        if (!existing) throw new Error('Record not found');
        const updated: Record<string, unknown> = { ...existing, ...data, updatedAt: new Date() };
        if (data.harvestDate) updated['harvestDate'] = data.harvestDate as Date;
        listingStore.set(where.id, updated);
        return { ...updated };
      },
    },
    requirement: {
      create: async ({ data }: { data: Record<string, unknown> }) => {
        reqIdCounter += 1;
        const id = `req-${reqIdCounter}`;
        const now = new Date();
        const rec: Record<string, unknown> = {
          id,
          buyerId: data.buyerId as string,
          cropName: data.cropName as string,
          minQuantity: data.minQuantity as number,
          targetGrade: data.targetGrade as string,
          maxBudgetPerQ: data.maxBudgetPerQ as number,
          maxDistanceKm: data.maxDistanceKm as number,
          preferredLogistics: data.preferredLogistics as string,
          validTill: data.validTill as Date,
          status: 'active',
          createdAt: now,
          updatedAt: now,
        };
        requirementStore.set(id, rec);
        return { ...rec };
      },
      findMany: async ({ where }: { where?: { buyerId?: string } }) => {
        let arr = [...requirementStore.values()];
        if (where?.buyerId) arr = arr.filter((r) => r.buyerId === where.buyerId);
        arr = arr.reverse();
        return arr.map((r) => ({ ...r }));
      },
      findUnique: async ({ where }: { where: { id: string } }) => {
        const r = requirementStore.get(where.id);
        return r ? { ...r } : null;
      },
      update: async ({ where, data }: { where: { id: string }; data: Record<string, unknown> }) => {
        const existing = requirementStore.get(where.id);
        if (!existing) throw new Error('Record not found');
        const updated: Record<string, unknown> = { ...existing, ...data, updatedAt: new Date() };
        if (data.validTill) updated['validTill'] = data.validTill as Date;
        requirementStore.set(where.id, updated);
        return { ...updated };
      },
    },
    $queryRaw: async () => [{ ok: 1 }],
    $disconnect: async () => {},
  };

  const resetAll = () => {
    userStore.clear();
    listingStore.clear();
    requirementStore.clear();
    userIdCounter = 0;
    listingIdCounter = 0;
    reqIdCounter = 0;
  };

  return { userStore, listingStore, requirementStore, mockPrisma, resetAll };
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
  resetAll();
});

// ── Helpers ──
async function signupUser(phone: string, role: 'farmer' | 'buyer', name = 'Test User') {
  const res = await request(app).post('/api/auth/signup').send({
    phone,
    password: 'testPass123',
    name,
    role,
    location: 'Sehore, MP',
  });
  return { token: res.body.token as string, user: res.body.user as { id: string; phone: string; role: string } };
}

const validListing = {
  cropName: 'Wheat',
  variety: 'Sharbati',
  grade: 'A',
  quantityQuintals: 10,
  askingPricePerQ: 2500,
  pickupTerms: 'buyer_pickup',
  harvestDate: new Date('2026-10-01').toISOString(),
};

const validRequirement = {
  cropName: 'Wheat',
  minQuantity: 5,
  targetGrade: 'A',
  maxBudgetPerQ: 3000,
  maxDistanceKm: 100,
  preferredLogistics: 'buyer_pickup',
  validTill: new Date('2026-12-31').toISOString(),
};

// ── CropListing tests ──
describe('CropListing CRUD', () => {
  it('Farmer can create listing (201)', async () => {
    const { token } = await signupUser('9000000001', 'farmer', 'Farmer One');
    const res = await request(app)
      .post('/api/farmer/listings')
      .set('Authorization', `Bearer ${token}`)
      .send(validListing);
    expect(res.status).toBe(201);
    expect(res.body.listing).toBeDefined();
    expect(res.body.listing.cropName).toBe('Wheat');
    expect(res.body.listing.farmerId).toBeDefined();
  });

  it('Farmer create ignores client-supplied farmerId (ownership from JWT)', async () => {
    const { token, user } = await signupUser('9000000002', 'farmer');
    const res = await request(app)
      .post('/api/farmer/listings')
      .set('Authorization', `Bearer ${token}`)
      .send({ ...validListing, farmerId: 'hacker-id', farmer_id: 'hacker-id' });
    expect(res.status).toBe(201);
    expect(res.body.listing.farmerId).toBe(user.id);
    expect(res.body.listing.farmerId).not.toBe('hacker-id');
  });

  it('Farmer can get own listings (only own)', async () => {
    const farmerA = await signupUser('9000000010', 'farmer', 'Farmer A');
    const farmerB = await signupUser('9000000011', 'farmer', 'Farmer B');
    await request(app).post('/api/farmer/listings').set('Authorization', `Bearer ${farmerA.token}`).send(validListing);
    await request(app).post('/api/farmer/listings').set('Authorization', `Bearer ${farmerA.token}`).send({ ...validListing, cropName: 'Rice' });
    await request(app).post('/api/farmer/listings').set('Authorization', `Bearer ${farmerB.token}`).send({ ...validListing, cropName: 'Soybean' });

    const resA = await request(app).get('/api/farmer/listings').set('Authorization', `Bearer ${farmerA.token}`);
    expect(resA.status).toBe(200);
    expect(resA.body.listings).toHaveLength(2);
    expect(resA.body.listings.every((l: { farmerId: string }) => l.farmerId === farmerA.user.id)).toBe(true);

    const resB = await request(app).get('/api/farmer/listings').set('Authorization', `Bearer ${farmerB.token}`);
    expect(resB.body.listings).toHaveLength(1);
  });

  it('Farmer can get own listing by ID', async () => {
    const { token } = await signupUser('9000000020', 'farmer');
    const created = await request(app).post('/api/farmer/listings').set('Authorization', `Bearer ${token}`).send(validListing);
    const id = created.body.listing.id;
    const res = await request(app).get(`/api/farmer/listings/${id}`).set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.listing.id).toBe(id);
  });

  it('Farmer can update own listing', async () => {
    const { token } = await signupUser('9000000030', 'farmer');
    const created = await request(app).post('/api/farmer/listings').set('Authorization', `Bearer ${token}`).send(validListing);
    const id = created.body.listing.id;
    const res = await request(app)
      .patch(`/api/farmer/listings/${id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ quantityQuintals: 20, askingPricePerQ: 2700 });
    expect(res.status).toBe(200);
    expect(res.body.listing.quantityQuintals).toBe(20);
    expect(res.body.listing.askingPricePerQ).toBe(2700);
  });

  it('Farmer cannot update another farmer listing (403)', async () => {
    const farmerA = await signupUser('9000000040', 'farmer', 'Farmer A');
    const farmerB = await signupUser('9000000041', 'farmer', 'Farmer B');
    const created = await request(app).post('/api/farmer/listings').set('Authorization', `Bearer ${farmerA.token}`).send(validListing);
    const id = created.body.listing.id;
    const res = await request(app)
      .patch(`/api/farmer/listings/${id}`)
      .set('Authorization', `Bearer ${farmerB.token}`)
      .send({ quantityQuintals: 99 });
    expect(res.status).toBe(403);
  });

  it('Farmer cannot get another farmer listing (403)', async () => {
    const farmerA = await signupUser('9000000042', 'farmer', 'Farmer A');
    const farmerB = await signupUser('9000000043', 'farmer', 'Farmer B');
    const created = await request(app).post('/api/farmer/listings').set('Authorization', `Bearer ${farmerA.token}`).send(validListing);
    const id = created.body.listing.id;
    const res = await request(app).get(`/api/farmer/listings/${id}`).set('Authorization', `Bearer ${farmerB.token}`);
    expect(res.status).toBe(403);
  });

  it('Buyer cannot create CropListing (403)', async () => {
    const buyer = await signupUser('9000000050', 'buyer', 'Buyer One');
    const res = await request(app).post('/api/farmer/listings').set('Authorization', `Bearer ${buyer.token}`).send(validListing);
    expect(res.status).toBe(403);
  });

  it('Buyer cannot update CropListing (403)', async () => {
    const farmer = await signupUser('9000000051', 'farmer');
    const buyer = await signupUser('9000000052', 'buyer');
    const created = await request(app).post('/api/farmer/listings').set('Authorization', `Bearer ${farmer.token}`).send(validListing);
    const id = created.body.listing.id;
    const res = await request(app)
      .patch(`/api/farmer/listings/${id}`)
      .set('Authorization', `Bearer ${buyer.token}`)
      .send({ quantityQuintals: 5 });
    expect(res.status).toBe(403);
  });

  it('Unauthenticated request is rejected (401)', async () => {
    const res = await request(app).post('/api/farmer/listings').send(validListing);
    expect(res.status).toBe(401);
    const res2 = await request(app).get('/api/farmer/listings');
    expect(res2.status).toBe(401);
  });

  it('Invalid listing ID returns 404', async () => {
    const { token } = await signupUser('9000000060', 'farmer');
    const res = await request(app).get('/api/farmer/listings/non-existent-id').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(404);
  });

  it('Invalid request data rejected (400) — missing cropName', async () => {
    const { token } = await signupUser('9000000070', 'farmer');
    const res = await request(app)
      .post('/api/farmer/listings')
      .set('Authorization', `Bearer ${token}`)
      .send({ ...validListing, cropName: '' });
    expect(res.status).toBe(400);
  });

  it('Invalid quantity rejected (400)', async () => {
    const { token } = await signupUser('9000000071', 'farmer');
    const res = await request(app)
      .post('/api/farmer/listings')
      .set('Authorization', `Bearer ${token}`)
      .send({ ...validListing, quantityQuintals: -5 });
    expect(res.status).toBe(400);
  });

  it('PATCH ownership override rejected (400)', async () => {
    const { token } = await signupUser('9000000080', 'farmer');
    const created = await request(app).post('/api/farmer/listings').set('Authorization', `Bearer ${token}`).send(validListing);
    const id = created.body.listing.id;
    const res = await request(app)
      .patch(`/api/farmer/listings/${id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ farmerId: 'evil-id', quantityQuintals: 15 });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/cannot change ownership/i);
  });

  it('Invalid grade rejected (400)', async () => {
    const { token } = await signupUser('9000000081', 'farmer');
    const res = await request(app)
      .post('/api/farmer/listings')
      .set('Authorization', `Bearer ${token}`)
      .send({ ...validListing, grade: 'Z' });
    expect(res.status).toBe(400);
  });
});

// ── Requirement tests ──
describe('Requirement CRUD', () => {
  it('Buyer can create requirement (201)', async () => {
    const { token } = await signupUser('9100000001', 'buyer', 'Buyer One');
    const res = await request(app)
      .post('/api/buyer/requirements')
      .set('Authorization', `Bearer ${token}`)
      .send(validRequirement);
    expect(res.status).toBe(201);
    expect(res.body.requirement).toBeDefined();
    expect(res.body.requirement.cropName).toBe('Wheat');
  });

  it('Buyer create ignores client-supplied buyerId', async () => {
    const { token, user } = await signupUser('9100000002', 'buyer');
    const res = await request(app)
      .post('/api/buyer/requirements')
      .set('Authorization', `Bearer ${token}`)
      .send({ ...validRequirement, buyerId: 'hacker-id' });
    expect(res.status).toBe(201);
    expect(res.body.requirement.buyerId).toBe(user.id);
  });

  it('Buyer can get own requirements (only own)', async () => {
    const buyerA = await signupUser('9100000010', 'buyer', 'Buyer A');
    const buyerB = await signupUser('9100000011', 'buyer', 'Buyer B');
    await request(app).post('/api/buyer/requirements').set('Authorization', `Bearer ${buyerA.token}`).send(validRequirement);
    await request(app).post('/api/buyer/requirements').set('Authorization', `Bearer ${buyerA.token}`).send({ ...validRequirement, cropName: 'Rice' });
    await request(app).post('/api/buyer/requirements').set('Authorization', `Bearer ${buyerB.token}`).send(validRequirement);

    const resA = await request(app).get('/api/buyer/requirements').set('Authorization', `Bearer ${buyerA.token}`);
    expect(resA.status).toBe(200);
    expect(resA.body.requirements).toHaveLength(2);
    expect(resA.body.requirements.every((r: { buyerId: string }) => r.buyerId === buyerA.user.id)).toBe(true);

    const resB = await request(app).get('/api/buyer/requirements').set('Authorization', `Bearer ${buyerB.token}`);
    expect(resB.body.requirements).toHaveLength(1);
  });

  it('Buyer can get own requirement by ID', async () => {
    const { token } = await signupUser('9100000020', 'buyer');
    const created = await request(app).post('/api/buyer/requirements').set('Authorization', `Bearer ${token}`).send(validRequirement);
    const id = created.body.requirement.id;
    const res = await request(app).get(`/api/buyer/requirements/${id}`).set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.requirement.id).toBe(id);
  });

  it('Buyer can update own requirement', async () => {
    const { token } = await signupUser('9100000030', 'buyer');
    const created = await request(app).post('/api/buyer/requirements').set('Authorization', `Bearer ${token}`).send(validRequirement);
    const id = created.body.requirement.id;
    const res = await request(app)
      .patch(`/api/buyer/requirements/${id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ minQuantity: 10, maxBudgetPerQ: 3500 });
    expect(res.status).toBe(200);
    expect(res.body.requirement.minQuantity).toBe(10);
    expect(res.body.requirement.maxBudgetPerQ).toBe(3500);
  });

  it('Buyer cannot update another buyer requirement (403)', async () => {
    const buyerA = await signupUser('9100000040', 'buyer', 'Buyer A');
    const buyerB = await signupUser('9100000041', 'buyer', 'Buyer B');
    const created = await request(app).post('/api/buyer/requirements').set('Authorization', `Bearer ${buyerA.token}`).send(validRequirement);
    const id = created.body.requirement.id;
    const res = await request(app)
      .patch(`/api/buyer/requirements/${id}`)
      .set('Authorization', `Bearer ${buyerB.token}`)
      .send({ minQuantity: 99 });
    expect(res.status).toBe(403);
  });

  it('Buyer cannot get another buyer requirement (403)', async () => {
    const buyerA = await signupUser('9100000042', 'buyer', 'Buyer A');
    const buyerB = await signupUser('9100000043', 'buyer', 'Buyer B');
    const created = await request(app).post('/api/buyer/requirements').set('Authorization', `Bearer ${buyerA.token}`).send(validRequirement);
    const id = created.body.requirement.id;
    const res = await request(app).get(`/api/buyer/requirements/${id}`).set('Authorization', `Bearer ${buyerB.token}`);
    expect(res.status).toBe(403);
  });

  it('Farmer cannot create Requirement (403)', async () => {
    const farmer = await signupUser('9100000050', 'farmer', 'Farmer One');
    const res = await request(app).post('/api/buyer/requirements').set('Authorization', `Bearer ${farmer.token}`).send(validRequirement);
    expect(res.status).toBe(403);
  });

  it('Farmer cannot update Requirement (403)', async () => {
    const buyer = await signupUser('9100000051', 'buyer');
    const farmer = await signupUser('9100000052', 'farmer');
    const created = await request(app).post('/api/buyer/requirements').set('Authorization', `Bearer ${buyer.token}`).send(validRequirement);
    const id = created.body.requirement.id;
    const res = await request(app)
      .patch(`/api/buyer/requirements/${id}`)
      .set('Authorization', `Bearer ${farmer.token}`)
      .send({ minQuantity: 99 });
    expect(res.status).toBe(403);
  });

  it('Unauthenticated request is rejected (401)', async () => {
    const res = await request(app).post('/api/buyer/requirements').send(validRequirement);
    expect(res.status).toBe(401);
    const res2 = await request(app).get('/api/buyer/requirements');
    expect(res2.status).toBe(401);
  });

  it('Invalid requirement ID returns 404', async () => {
    const { token } = await signupUser('9100000060', 'buyer');
    const res = await request(app).get('/api/buyer/requirements/non-existent-id').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(404);
  });

  it('Invalid request data rejected (400) — missing cropName', async () => {
    const { token } = await signupUser('9100000070', 'buyer');
    const res = await request(app)
      .post('/api/buyer/requirements')
      .set('Authorization', `Bearer ${token}`)
      .send({ ...validRequirement, cropName: '' });
    expect(res.status).toBe(400);
  });

  it('Invalid minQuantity rejected (400)', async () => {
    const { token } = await signupUser('9100000071', 'buyer');
    const res = await request(app)
      .post('/api/buyer/requirements')
      .set('Authorization', `Bearer ${token}`)
      .send({ ...validRequirement, minQuantity: -5 });
    expect(res.status).toBe(400);
  });

  it('PATCH ownership override rejected (400)', async () => {
    const { token } = await signupUser('9100000080', 'buyer');
    const created = await request(app).post('/api/buyer/requirements').set('Authorization', `Bearer ${token}`).send(validRequirement);
    const id = created.body.requirement.id;
    const res = await request(app)
      .patch(`/api/buyer/requirements/${id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ buyerId: 'evil-id', minQuantity: 20 });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/cannot change ownership/i);
  });

  it('Invalid preferredLogistics rejected (400)', async () => {
    const { token } = await signupUser('9100000081', 'buyer');
    const res = await request(app)
      .post('/api/buyer/requirements')
      .set('Authorization', `Bearer ${token}`)
      .send({ ...validRequirement, preferredLogistics: 'drone_delivery' });
    expect(res.status).toBe(400);
  });

  it('Invalid validTill rejected (400)', async () => {
    const { token } = await signupUser('9100000082', 'buyer');
    const res = await request(app)
      .post('/api/buyer/requirements')
      .set('Authorization', `Bearer ${token}`)
      .send({ ...validRequirement, validTill: 'not-a-date' });
    expect(res.status).toBe(400);
  });
});
