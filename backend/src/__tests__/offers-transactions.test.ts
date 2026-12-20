import { describe, it, expect, beforeEach, vi } from 'vitest';
import request from 'supertest';

// ── Hoisted in-memory Prisma mock ──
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
  let offerCounter = 0;
  let txCounter = 0;

  const hydrateOffer = (o: Record<string, unknown>): Record<string, unknown> => {
    const listing = listingStore.get(o.listingId as string);
    const requirement = requirementStore.get(o.requirementId as string);
    const buyer = userStore.get(o.buyerId as string);
    const farmer = listing ? userStore.get(listing.farmerId as string) : null;
    const transaction =
      [...transactionStore.values()].find((t) => t.offerId === o.id) ?? null;
    return {
      ...o,
      buyer: buyer ? { ...buyer } : null,
      requirement: requirement ? { ...requirement } : null,
      listing: listing ? { ...listing, farmer: farmer ? { ...farmer } : null } : null,
      transaction,
    };
  };

  const hydrateTx = (t: Record<string, unknown>): Record<string, unknown> => {
    const offer = offerStore.get(t.offerId as string);
    return {
      ...t,
      offer: offer ? hydrateOffer(offer) : null,
    };
  };

  const mockPrisma = {
    user: {
      findUnique: async ({ where }: { where: { id?: string } }) => {
        if (where.id) {
          const u = userStore.get(where.id);
          return u ? { ...u } : null;
        }
        return null;
      },
      update: async ({
        where,
        data,
      }: {
        where: { id: string };
        data: Record<string, unknown>;
      }) => {
        const u = userStore.get(where.id);
        if (!u) throw new Error('User not found');
        if (
          data.totalTransactions &&
          typeof data.totalTransactions === 'object' &&
          'increment' in (data.totalTransactions as Record<string, unknown>)
        ) {
          u.totalTransactions =
            Number(u.totalTransactions || 0) +
            Number((data.totalTransactions as { increment: number }).increment);
        }
        return { ...u };
      },
    },
    cropListing: {
      findUnique: async ({ where }: { where: { id: string } }) => {
        const l = listingStore.get(where.id);
        if (!l) return null;
        const farmer = userStore.get(l.farmerId as string);
        return { ...l, farmer: farmer ? { ...farmer } : null };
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
      findUnique: async ({ where }: { where: { id: string } }) => {
        const r = requirementStore.get(where.id);
        if (!r) return null;
        const buyer = userStore.get(r.buyerId as string);
        return { ...r, buyer: buyer ? { ...buyer } : null };
      },
    },
    offer: {
      create: async ({ data }: { data: Record<string, unknown> }) => {
        offerCounter += 1;
        const id = `offer-${offerCounter}`;
        const now = new Date();
        const rec: Record<string, unknown> = {
          id,
          ...data,
          counterPrice: data.counterPrice ?? null,
          createdAt: now,
          updatedAt: now,
        };
        offerStore.set(id, rec);
        return hydrateOffer(rec);
      },
      findUnique: async ({ where }: { where: { id: string } }) => {
        const o = offerStore.get(where.id);
        return o ? hydrateOffer(o) : null;
      },
      findMany: async ({
        where,
      }: {
        where?: { buyerId?: string; listing?: { farmerId?: string } };
      }) => {
        let arr = [...offerStore.values()].map(hydrateOffer);
        if (where?.buyerId) {
          arr = arr.filter((o) => o.buyerId === where.buyerId);
        }
        if (where?.listing?.farmerId) {
          arr = arr.filter(
            (o) =>
              (o.listing as { farmerId?: string } | null)?.farmerId ===
              where.listing!.farmerId
          );
        }
        return arr.reverse();
      },
      update: async ({
        where,
        data,
      }: {
        where: { id: string };
        data: Record<string, unknown>;
      }) => {
        const o = offerStore.get(where.id);
        if (!o) throw new Error('Offer not found');
        Object.assign(o, data, { updatedAt: new Date() });
        return hydrateOffer(o);
      },
    },
    transaction: {
      create: async ({ data }: { data: Record<string, unknown> }) => {
        txCounter += 1;
        const id = `tx-${txCounter}`;
        const now = new Date();
        const rec: Record<string, unknown> = {
          id,
          ...data,
          createdAt: now,
          updatedAt: now,
        };
        transactionStore.set(id, rec);
        return { ...rec };
      },
      findUnique: async ({ where }: { where: { id: string } }) => {
        const t = transactionStore.get(where.id);
        return t ? hydrateTx(t) : null;
      },
      findMany: async ({
        where,
      }: {
        where?: {
          offer?: { buyerId?: string; listing?: { farmerId?: string } };
        };
      }) => {
        let arr = [...transactionStore.values()].map(hydrateTx);
        if (where?.offer?.buyerId) {
          arr = arr.filter(
            (t) =>
              (t.offer as { buyerId?: string } | null)?.buyerId ===
              where.offer!.buyerId
          );
        }
        if (where?.offer?.listing?.farmerId) {
          arr = arr.filter(
            (t) =>
              (
                t.offer as { listing?: { farmerId?: string } | null } | null
              )?.listing?.farmerId === where.offer!.listing!.farmerId
          );
        }
        return arr.reverse();
      },
      update: async ({
        where,
        data,
      }: {
        where: { id: string };
        data: Record<string, unknown>;
      }) => {
        const t = transactionStore.get(where.id);
        if (!t) throw new Error('Transaction not found');
        Object.assign(t, data, { updatedAt: new Date() });
        return hydrateTx(t);
      },
    },
    $transaction: async (cb: (db: unknown) => Promise<unknown>) => cb(mockPrisma),
  };

  const resetAll = () => {
    userStore.clear();
    listingStore.clear();
    requirementStore.clear();
    offerStore.clear();
    transactionStore.clear();
    offerCounter = 0;
    txCounter = 0;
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

describe('Offers, Negotiation & Transactions API', () => {
  let farmerToken: string;
  let otherFarmerToken: string;
  let buyerToken: string;
  let otherBuyerToken: string;

  beforeEach(() => {
    resetAll();
    userStore.set('farmer-1', {
      id: 'farmer-1',
      name: 'Ramesh Farmer',
      role: 'farmer',
      location: 'Sehore, MP',
      lat: 23.2016,
      lng: 77.0851,
      isVerified: true,
      rating: 4.8,
      totalTransactions: 5,
    });
    userStore.set('farmer-2', {
      id: 'farmer-2',
      name: 'Other Farmer',
      role: 'farmer',
      location: 'Dewas, MP',
      lat: 22.9657,
      lng: 76.0611,
      isVerified: false,
      rating: 4.0,
      totalTransactions: 1,
    });
    userStore.set('buyer-1', {
      id: 'buyer-1',
      name: 'Bhopal Agro Traders',
      role: 'buyer',
      location: 'Bhopal, MP',
      lat: 23.2599,
      lng: 77.4126,
      isVerified: true,
      rating: 4.6,
      totalTransactions: 10,
    });
    userStore.set('buyer-2', {
      id: 'buyer-2',
      name: 'Other Buyer',
      role: 'buyer',
      location: 'Indore, MP',
      lat: 22.7196,
      lng: 75.8577,
      isVerified: false,
      rating: 4.0,
      totalTransactions: 2,
    });

    listingStore.set('listing-1', {
      id: 'listing-1',
      farmerId: 'farmer-1',
      cropName: 'Wheat',
      variety: 'Sharbati',
      grade: 'A',
      quantityQuintals: 40,
      askingPricePerQ: 2600,
      pickupTerms: 'buyer_pickup',
      harvestDate: new Date('2026-03-15'),
      status: 'active',
    });

    requirementStore.set('req-1', {
      id: 'req-1',
      buyerId: 'buyer-1',
      cropName: 'Wheat',
      minQuantity: 30,
      targetGrade: 'A',
      maxBudgetPerQ: 2700,
      maxDistanceKm: 80,
      preferredLogistics: 'buyer_pickup',
      validTill: new Date('2026-12-31'),
      status: 'active',
    });

    farmerToken = signToken({ userId: 'farmer-1', role: 'farmer' });
    otherFarmerToken = signToken({ userId: 'farmer-2', role: 'farmer' });
    buyerToken = signToken({ userId: 'buyer-1', role: 'buyer' });
    otherBuyerToken = signToken({ userId: 'buyer-2', role: 'buyer' });
  });

  it('creates an offer from buyer with deterministic revenue math', async () => {
    const res = await request(app)
      .post('/api/offers')
      .set('Authorization', `Bearer ${buyerToken}`)
      .send({
        listingId: 'listing-1',
        requirementId: 'req-1',
        offeredPricePerQ: 2550,
        quantity: 30,
      });

    expect(res.status).toBe(201);
    expect(res.body.offer.status).toBe('pending');
    expect(res.body.offer.negotiationRound).toBe(1);
    expect(res.body.offer.waitingFor).toBe('farmer');
    // buyer_pickup => transportCost = 0; netTotal = 2550*30 - 200 handling = 76300
    expect(res.body.offer.transportCost).toBe(0);
    expect(res.body.offer.netTotal).toBe(76300);
  });

  it('rejects offer creation from farmer (403) or exceeding listing quantity (400)', async () => {
    const farmerRes = await request(app)
      .post('/api/offers')
      .set('Authorization', `Bearer ${farmerToken}`)
      .send({
        listingId: 'listing-1',
        requirementId: 'req-1',
        offeredPricePerQ: 2550,
        quantity: 20,
      });
    expect(farmerRes.status).toBe(403);

    const qtyRes = await request(app)
      .post('/api/offers')
      .set('Authorization', `Bearer ${buyerToken}`)
      .send({
        listingId: 'listing-1',
        requirementId: 'req-1',
        offeredPricePerQ: 2550,
        quantity: 99,
      });
    expect(qtyRes.status).toBe(400);
  });

  it('enforces turn-based negotiation up to 3 rounds and prevents self-accept', async () => {
    const createRes = await request(app)
      .post('/api/offers')
      .set('Authorization', `Bearer ${buyerToken}`)
      .send({
        listingId: 'listing-1',
        requirementId: 'req-1',
        offeredPricePerQ: 2500,
        quantity: 40,
      });
    const offerId = createRes.body.offer.id;

    // Buyer cannot accept their own pending offer
    const selfAccept = await request(app)
      .post(`/api/offers/${offerId}/respond`)
      .set('Authorization', `Bearer ${buyerToken}`)
      .send({ action: 'accept' });
    expect(selfAccept.status).toBe(400);

    // Farmer counters -> round 2, waitingFor buyer
    const r2 = await request(app)
      .post(`/api/offers/${offerId}/respond`)
      .set('Authorization', `Bearer ${farmerToken}`)
      .send({ action: 'counter', counterPrice: 2650 });
    expect(r2.status).toBe(200);
    expect(r2.body.offer.status).toBe('countered');
    expect(r2.body.offer.negotiationRound).toBe(2);
    expect(r2.body.offer.waitingFor).toBe('buyer');
    expect(r2.body.offer.netTotal).toBe(2650 * 40 - 200);

    // Farmer cannot accept own counter
    const farmerSelfAccept = await request(app)
      .post(`/api/offers/${offerId}/respond`)
      .set('Authorization', `Bearer ${farmerToken}`)
      .send({ action: 'accept' });
    expect(farmerSelfAccept.status).toBe(400);

    // Buyer counters -> round 3, waitingFor farmer
    const r3 = await request(app)
      .post(`/api/offers/${offerId}/respond`)
      .set('Authorization', `Bearer ${buyerToken}`)
      .send({ action: 'counter', counterPrice: 2600 });
    expect(r3.status).toBe(200);
    expect(r3.body.offer.negotiationRound).toBe(3);
    expect(r3.body.offer.waitingFor).toBe('farmer');

    // Round 4 counter must be rejected
    const r4 = await request(app)
      .post(`/api/offers/${offerId}/respond`)
      .set('Authorization', `Bearer ${farmerToken}`)
      .send({ action: 'counter', counterPrice: 2620 });
    expect(r4.status).toBe(400);

    // Farmer accepts round 3 -> creates transaction & marks full-qty listing sold
    const acceptRes = await request(app)
      .post(`/api/offers/${offerId}/respond`)
      .set('Authorization', `Bearer ${farmerToken}`)
      .send({ action: 'accept' });
    expect(acceptRes.status).toBe(200);
    expect(acceptRes.body.offer.status).toBe('accepted');
    expect(acceptRes.body.transaction).toBeTruthy();
    expect(acceptRes.body.transaction.stage).toBe('contracted');
    expect(acceptRes.body.transaction.totalAmount).toBe(2600 * 40);
    expect(listingStore.get('listing-1')?.status).toBe('sold');

    // Finalized offer cannot be modified again
    const afterAccept = await request(app)
      .post(`/api/offers/${offerId}/respond`)
      .set('Authorization', `Bearer ${buyerToken}`)
      .send({ action: 'reject' });
    expect(afterAccept.status).toBe(400);
  });

  it('blocks unrelated users from responding to an offer (403)', async () => {
    const createRes = await request(app)
      .post('/api/offers')
      .set('Authorization', `Bearer ${buyerToken}`)
      .send({
        listingId: 'listing-1',
        requirementId: 'req-1',
        offeredPricePerQ: 2500,
        quantity: 20,
      });
    const offerId = createRes.body.offer.id;

    const otherFarmerRes = await request(app)
      .post(`/api/offers/${offerId}/respond`)
      .set('Authorization', `Bearer ${otherFarmerToken}`)
      .send({ action: 'accept' });
    expect(otherFarmerRes.status).toBe(403);

    const otherBuyerRes = await request(app)
      .post(`/api/offers/${offerId}/respond`)
      .set('Authorization', `Bearer ${otherBuyerToken}`)
      .send({ action: 'reject' });
    expect(otherBuyerRes.status).toBe(403);
  });

  it('advances transaction strictly through contracted -> in_transit -> inspected -> completed', async () => {
    const createRes = await request(app)
      .post('/api/offers')
      .set('Authorization', `Bearer ${buyerToken}`)
      .send({
        listingId: 'listing-1',
        requirementId: 'req-1',
        offeredPricePerQ: 2550,
        quantity: 30,
      });
    const offerId = createRes.body.offer.id;

    const acceptRes = await request(app)
      .post(`/api/offers/${offerId}/respond`)
      .set('Authorization', `Bearer ${farmerToken}`)
      .send({ action: 'accept' });
    const txId = acceptRes.body.transaction.id;

    // Both farmer & buyer can list their transactions
    const farmerList = await request(app)
      .get('/api/transactions')
      .set('Authorization', `Bearer ${farmerToken}`);
    expect(farmerList.status).toBe(200);
    expect(farmerList.body.transactions).toHaveLength(1);

    // Skipping straight to completed is rejected
    const skipRes = await request(app)
      .patch(`/api/transactions/${txId}/stage`)
      .set('Authorization', `Bearer ${farmerToken}`)
      .send({ stage: 'completed' });
    expect(skipRes.status).toBe(400);

    // Unrelated user cannot advance
    const unauthAdvance = await request(app)
      .patch(`/api/transactions/${txId}/stage`)
      .set('Authorization', `Bearer ${otherBuyerToken}`)
      .send({});
    expect(unauthAdvance.status).toBe(403);

    // Step 1: in_transit
    const s1 = await request(app)
      .patch(`/api/transactions/${txId}/stage`)
      .set('Authorization', `Bearer ${farmerToken}`)
      .send({});
    expect(s1.status).toBe(200);
    expect(s1.body.transaction.stage).toBe('in_transit');

    // Step 2: inspected
    const s2 = await request(app)
      .patch(`/api/transactions/${txId}/stage`)
      .set('Authorization', `Bearer ${buyerToken}`)
      .send({});
    expect(s2.status).toBe(200);
    expect(s2.body.transaction.stage).toBe('inspected');

    // Step 3: completed -> increments user totalTransactions
    const s3 = await request(app)
      .patch(`/api/transactions/${txId}/stage`)
      .set('Authorization', `Bearer ${buyerToken}`)
      .send({});
    expect(s3.status).toBe(200);
    expect(s3.body.transaction.stage).toBe('completed');
    expect(userStore.get('farmer-1')?.totalTransactions).toBe(6);
    expect(userStore.get('buyer-1')?.totalTransactions).toBe(11);

    // Advancing past completed fails
    const s4 = await request(app)
      .patch(`/api/transactions/${txId}/stage`)
      .set('Authorization', `Bearer ${farmerToken}`)
      .send({});
    expect(s4.status).toBe(400);
  });
});
