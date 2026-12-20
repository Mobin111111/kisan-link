import { describe, it, expect, beforeEach, vi } from 'vitest';
import request from 'supertest';

const {
  userStore,
  listingStore,
  requirementStore,
  offerStore,
  transactionStore,
  mockPrisma,
  resetAll,
} = vi.hoisted(() => {
  const userStore = new Map<string, Record<string, unknown>>();
  const listingStore = new Map<string, Record<string, unknown>>();
  const requirementStore = new Map<string, Record<string, unknown>>();
  const offerStore = new Map<string, Record<string, unknown>>();
  const transactionStore = new Map<string, Record<string, unknown>>();

  const mockPrisma = {
    user: {
      findUnique: async ({ where }: { where: { id?: string } }) => {
        const u = where.id ? userStore.get(where.id) : null;
        return u ? { ...u } : null;
      },
      findMany: async () => [...userStore.values()].map((u) => ({ ...u })),
      update: async ({
        where,
        data,
      }: {
        where: { id: string };
        data: Record<string, unknown>;
      }) => {
        const u = userStore.get(where.id);
        if (!u) throw new Error('User not found');
        Object.assign(u, data, { updatedAt: new Date() });
        return { ...u };
      },
    },
    cropListing: {
      findUnique: async ({ where }: { where: { id: string } }) => {
        const l = listingStore.get(where.id);
        return l ? { ...l } : null;
      },
      findMany: async ({
        where,
      }: { where?: { farmerId?: string } } = {}) => {
        let arr = [...listingStore.values()];
        if (where?.farmerId) arr = arr.filter((l) => l.farmerId === where.farmerId);
        return arr.map((l) => ({
          ...l,
          farmer: userStore.get(l.farmerId as string) ?? null,
        }));
      },
      update: async ({
        where,
        data,
      }: {
        where: { id: string };
        data: Record<string, unknown>;
      }) => {
        const l = listingStore.get(where.id);
        if (!l) throw new Error('Listing not found');
        Object.assign(l, data, { updatedAt: new Date() });
        return { ...l };
      },
    },
    requirement: {
      findMany: async ({
        where,
      }: { where?: { buyerId?: string } } = {}) => {
        let arr = [...requirementStore.values()];
        if (where?.buyerId) arr = arr.filter((r) => r.buyerId === where.buyerId);
        return arr.map((r) => ({
          ...r,
          buyer: userStore.get(r.buyerId as string) ?? null,
        }));
      },
    },
    offer: {
      findMany: async ({
        where,
      }: {
        where?: { buyerId?: string; listing?: { farmerId?: string } };
      } = {}) => {
        let arr: Record<string, unknown>[] = [...offerStore.values()].map((o) => ({
          ...o,
          listing: listingStore.get(o.listingId as string) ?? null,
        }));
        if (where?.buyerId) arr = arr.filter((o) => o.buyerId === where.buyerId);
        if (where?.listing?.farmerId) {
          arr = arr.filter(
            (o) =>
              (o.listing as { farmerId?: string } | null)?.farmerId ===
              where.listing!.farmerId
          );
        }
        return arr;
      },
    },
    transaction: {
      findMany: async ({
        where,
      }: {
        where?: { offer?: { buyerId?: string; listing?: { farmerId?: string } } };
      } = {}) => {
        let arr: Array<Record<string, unknown> & { offer: (Record<string, unknown> & { buyerId?: string; listing?: Record<string, unknown> | null }) | null }> = [...transactionStore.values()].map((t) => {
          const offer = offerStore.get(t.offerId as string);
          const listing = offer ? listingStore.get(offer.listingId as string) : null;
          const buyer = offer ? userStore.get(offer.buyerId as string) : null;
          const farmer = listing ? userStore.get(listing.farmerId as string) : null;
          return {
            ...t,
            offer: offer
              ? {
                  ...offer,
                  buyer: buyer ?? null,
                  listing: listing ? { ...listing, farmer: farmer ?? null } : null,
                }
              : null,
          };
        });
        if (where?.offer?.buyerId) {
          arr = arr.filter((t) => t.offer?.buyerId === where.offer!.buyerId);
        }
        if (where?.offer?.listing?.farmerId) {
          arr = arr.filter(
            (t) =>
              (t.offer?.listing as { farmerId?: string } | null)?.farmerId ===
              where.offer!.listing!.farmerId
          );
        }
        return arr;
      },
    },
  };

  const resetAll = () => {
    userStore.clear();
    listingStore.clear();
    requirementStore.clear();
    offerStore.clear();
    transactionStore.clear();
  };

  return {
    userStore,
    listingStore,
    requirementStore,
    offerStore,
    transactionStore,
    mockPrisma,
    resetAll,
  };
});

vi.mock('../db/client.js', () => ({ prisma: mockPrisma }));

import { createApp } from '../app.js';
import { signToken } from '../lib/jwt.js';

process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-jwt-secret-key';

const app = createApp();

describe('Analytics & Admin Dashboard APIs', () => {
  let farmerToken: string;
  let buyerToken: string;
  let adminToken: string;

  beforeEach(() => {
    resetAll();
    userStore.set('farmer-1', {
      id: 'farmer-1',
      phone: '9000000001',
      passwordHash: 'hash1',
      name: 'Ramesh Patel',
      role: 'farmer',
      location: 'Sehore, MP',
      isVerified: false,
      rating: 4.5,
      totalTransactions: 1,
    });
    userStore.set('buyer-1', {
      id: 'buyer-1',
      phone: '9100000001',
      passwordHash: 'hash2',
      name: 'Bhopal Agro',
      role: 'buyer',
      location: 'Bhopal, MP',
      isVerified: true,
      rating: 4.6,
      totalTransactions: 1,
    });
    userStore.set('admin-1', {
      id: 'admin-1',
      phone: '9900000001',
      passwordHash: 'hash3',
      name: 'Platform Admin',
      role: 'admin',
      location: 'Bhopal, MP',
      isVerified: true,
      rating: 5,
      totalTransactions: 0,
    });

    listingStore.set('listing-1', {
      id: 'listing-1',
      farmerId: 'farmer-1',
      cropName: 'Wheat',
      variety: 'Sharbati',
      grade: 'A',
      quantityQuintals: 40,
      askingPricePerQ: 2500,
      status: 'sold',
    });
    listingStore.set('listing-2', {
      id: 'listing-2',
      farmerId: 'farmer-1',
      cropName: 'Soybean',
      variety: 'JS-335',
      grade: 'A',
      quantityQuintals: 30,
      askingPricePerQ: 4500,
      status: 'active',
    });

    requirementStore.set('req-1', {
      id: 'req-1',
      buyerId: 'buyer-1',
      cropName: 'Wheat',
      minQuantity: 30,
      targetGrade: 'A',
      maxBudgetPerQ: 2700,
      status: 'active',
    });

    offerStore.set('offer-1', {
      id: 'offer-1',
      listingId: 'listing-1',
      requirementId: 'req-1',
      buyerId: 'buyer-1',
      offeredPricePerQ: 2600,
      quantity: 40,
      transportCost: 0,
      netTotal: 103800,
      status: 'accepted',
    });
    offerStore.set('offer-2', {
      id: 'offer-2',
      listingId: 'listing-2',
      requirementId: 'req-1',
      buyerId: 'buyer-1',
      offeredPricePerQ: 4200,
      quantity: 20,
      transportCost: 0,
      netTotal: 83800,
      status: 'rejected',
    });

    transactionStore.set('tx-1', {
      id: 'tx-1',
      offerId: 'offer-1',
      totalAmount: 104000,
      deliveryMode: 'buyer_pickup',
      stage: 'completed',
    });

    farmerToken = signToken({ userId: 'farmer-1', role: 'farmer' });
    buyerToken = signToken({ userId: 'buyer-1', role: 'buyer' });
    adminToken = signToken({ userId: 'admin-1', role: 'admin' });
  });

  it('computes farmer analytics aggregates & crop breakdown', async () => {
    const res = await request(app)
      .get('/api/analytics/me')
      .set('Authorization', `Bearer ${farmerToken}`);
    expect(res.status).toBe(200);
    expect(res.body.analytics.role).toBe('farmer');
    expect(res.body.analytics.totalListings).toBe(2);
    expect(res.body.analytics.activeListings).toBe(1);
    expect(res.body.analytics.soldListings).toBe(1);
    expect(res.body.analytics.offerAcceptanceRate).toBe(50);
    expect(res.body.analytics.totalNetRevenue).toBe(103800);
    expect(res.body.analytics.cropBreakdown).toHaveLength(2);
  });

  it('computes buyer analytics aggregates & blocks admin from /api/analytics/me', async () => {
    const res = await request(app)
      .get('/api/analytics/me')
      .set('Authorization', `Bearer ${buyerToken}`);
    expect(res.status).toBe(200);
    expect(res.body.analytics.role).toBe('buyer');
    expect(res.body.analytics.totalSpend).toBe(104000);
    expect(res.body.analytics.totalQuantityPurchasedQ).toBe(40);

    const adminRes = await request(app)
      .get('/api/analytics/me')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(adminRes.status).toBe(403);
  });

  it('allows admin to view overview, verify users, and moderate listings while blocking non-admins', async () => {
    const farmerAttempt = await request(app)
      .get('/api/admin/overview')
      .set('Authorization', `Bearer ${farmerToken}`);
    expect(farmerAttempt.status).toBe(403);

    const overview = await request(app)
      .get('/api/admin/overview')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(overview.status).toBe(200);
    expect(overview.body.summary.totalFarmers).toBe(1);
    expect(overview.body.summary.totalBuyers).toBe(1);
    expect(overview.body.summary.totalTransactionVolume).toBe(104000);

    const verifyRes = await request(app)
      .patch('/api/admin/users/farmer-1/verify')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ isVerified: true });
    expect(verifyRes.status).toBe(200);
    expect(verifyRes.body.user.isVerified).toBe(true);
    expect(verifyRes.body.user.passwordHash).toBeUndefined();

    const statusRes = await request(app)
      .patch('/api/admin/listings/listing-2/status')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'expired' });
    expect(statusRes.status).toBe(200);
    expect(statusRes.body.listing.status).toBe('expired');
  });
});
