import { describe, it, expect, vi, beforeAll, beforeEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../app.js';
import { signToken } from '../lib/jwt.js';

process.env.JWT_SECRET = 'test-secret-for-unit-tests-only-32chars';

// Hoist Prisma mock before imports
const mockPrisma = vi.hoisted(() => ({
  cropListing: {
    findUnique: vi.fn(),
    findMany: vi.fn(),
  },
  requirement: {
    findUnique: vi.fn(),
    findMany: vi.fn(),
  },
}));

vi.mock('../db/client.js', () => ({
  prisma: mockPrisma,
}));

describe('Step 5 - Market Match APIs', () => {
  beforeAll(() => {
    process.env.JWT_SECRET = 'test-secret-for-unit-tests-only-32chars';
  });

  const app = createApp();

  const tokenFarmerA = signToken({ userId: 'farmer-1', role: 'farmer' });
  const tokenFarmerB = signToken({ userId: 'farmer-B', role: 'farmer' });
  const tokenBuyer = signToken({ userId: 'buyer-1', role: 'buyer' });
  
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('GET /api/farmer/best-place-to-sell/:listingId', () => {
    const listingId = 'list-1';

    it('rejects unauthenticated request', async () => {
      const res = await request(app).get(`/api/farmer/best-place-to-sell/${listingId}`);
      expect(res.status).toBe(401);
    });

    it('rejects buyer (wrong role)', async () => {
      const res = await request(app)
        .get(`/api/farmer/best-place-to-sell/${listingId}`)
        .set('Authorization', `Bearer ${tokenBuyer}`);
      expect(res.status).toBe(403);
    });

    it('handles missing listing (404)', async () => {
      mockPrisma.cropListing.findUnique.mockResolvedValueOnce(null);
      const res = await request(app)
        .get(`/api/farmer/best-place-to-sell/${listingId}`)
        .set('Authorization', `Bearer ${tokenFarmerA}`);
      
      expect(res.status).toBe(404);
      expect(res.body.error).toBe('Listing not found');
    });

    it('rejects if it belongs to another farmer (403)', async () => {
      mockPrisma.cropListing.findUnique.mockResolvedValueOnce({
        id: listingId,
        farmerId: 'farmer-1'
      });
      // But caller is Farmer B
      const res = await request(app)
        .get(`/api/farmer/best-place-to-sell/${listingId}`)
        .set('Authorization', `Bearer ${tokenFarmerB}`);
      
      expect(res.status).toBe(403);
      expect(res.body.error).toBe('Unauthorized listing access');
    });

    it('handles no-match case cleanly', async () => {
      mockPrisma.cropListing.findUnique.mockResolvedValueOnce({
        id: listingId,
        farmerId: 'farmer-1',
        cropName: 'Wheat'
      });
      // No active requirements found
      mockPrisma.requirement.findMany.mockResolvedValueOnce([]);

      const res = await request(app)
        .get(`/api/farmer/best-place-to-sell/${listingId}`)
        .set('Authorization', `Bearer ${tokenFarmerA}`);
      
      expect(res.status).toBe(200);
      expect(res.body.results).toEqual([]);
    });

    it('ranks multiple opportunities by Net Revenue descending', async () => {
      mockPrisma.cropListing.findUnique.mockResolvedValueOnce({
        id: listingId,
        farmerId: 'farmer-1',
        cropName: 'Wheat',
        quantityQuintals: 100,
        farmer: { lat: 0, lng: 0 } // dummy geo
      });

      // 2 options: One offers high price but wants farmer delivery far away. One offers low price but buyer pickup.
      mockPrisma.requirement.findMany.mockResolvedValueOnce([
        {
          id: 'req-low-pickup',
          cropName: 'Wheat',
          maxBudgetPerQ: 2000,
          minQuantity: 50,
          preferredLogistics: 'buyer_pickup', // Transport cost = 0
          buyer: { lat: 10, lng: 10, name: 'Buyer Pickup', rating: 4 }
        },
        {
          id: 'req-high-delivery',
          cropName: 'Wheat',
          maxBudgetPerQ: 2100,
          minQuantity: 50, // 50 * 2100 = 105,000. Transport = cost.
          preferredLogistics: 'farmer_delivery',
          buyer: { lat: 20, lng: 20, name: 'Buyer Delivery', rating: 5 }
        },
        {
          id: 'req-medium-pickup',
          cropName: 'Wheat',
          maxBudgetPerQ: 2050, // 50 * 2050 = 102500 - 0 = 102500 - handling(200) = 102300!
          minQuantity: 50, // 50 * 2000 for req-low = 100000 - 200 = 99800
          preferredLogistics: 'buyer_pickup',
          buyer: { lat: 15, lng: 15, name: 'Buyer Mid', rating: 3 }
        }
      ]);

      const res = await request(app)
        .get(`/api/farmer/best-place-to-sell/${listingId}`)
        .set('Authorization', `Bearer ${tokenFarmerA}`);
      
      expect(res.status).toBe(200);
      expect(res.body.results.length).toBe(3);

      // Values:
      // req-medium-pickup: 50 * 2050 = 102500, trans=0, handling=200 -> Net 102300
      // req-low-pickup: 50 * 2000 = 100000, trans=0, handling=200 -> Net 99800
      // req-high-delivery: higher price, but has transport cost

      // Filtering out null/NaN from bad distance tests - after fix, none should be null
      const nets: number[] = res.body.results.map((r: any) => r.netRevenue);
      expect(nets.every((n) => typeof n === 'number' && Number.isFinite(n))).toBe(true);
      expect(nets[0] >= nets[1]).toBe(true);
      expect(nets[1] >= nets[2]).toBe(true);
    });
  });

  describe('GET /api/buyer/matching-farmers/:requirementId', () => {
    const requirementId = 'req-1';

    it('rejects unauthenticated request', async () => {
      const res = await request(app).get(`/api/buyer/matching-farmers/${requirementId}`);
      expect(res.status).toBe(401);
    });

    it('rejects farmer (wrong role)', async () => {
      const res = await request(app)
        .get(`/api/buyer/matching-farmers/${requirementId}`)
        .set('Authorization', `Bearer ${tokenFarmerA}`);
      expect(res.status).toBe(403);
    });

    it('handles missing requirement (404)', async () => {
      mockPrisma.requirement.findUnique.mockResolvedValueOnce(null);
      const res = await request(app)
        .get(`/api/buyer/matching-farmers/${requirementId}`)
        .set('Authorization', `Bearer ${tokenBuyer}`);
      
      expect(res.status).toBe(404);
      expect(res.body.error).toBe('Requirement not found');
    });

    it('rejects if it belongs to another buyer (403)', async () => {
      mockPrisma.requirement.findUnique.mockResolvedValueOnce({
        id: requirementId,
        buyerId: 'buyer-2'
      });
      const res = await request(app)
        .get(`/api/buyer/matching-farmers/${requirementId}`)
        .set('Authorization', `Bearer ${tokenBuyer}`); // token is 'buyer-1'
      
      expect(res.status).toBe(403);
      expect(res.body.error).toBe('Unauthorized requirement access');
    });

    it('handles no candidates case cleanly', async () => {
      mockPrisma.requirement.findUnique.mockResolvedValueOnce({
        id: requirementId,
        buyerId: 'buyer-1',
        cropName: 'Corn'
      });
      mockPrisma.cropListing.findMany.mockResolvedValueOnce([]);

      const res = await request(app)
        .get(`/api/buyer/matching-farmers/${requirementId}`)
        .set('Authorization', `Bearer ${tokenBuyer}`);
      
      expect(res.status).toBe(200);
      expect(res.body.results).toEqual([]);
    });

    it('scores and ranks matching farmers descending', async () => {
      mockPrisma.requirement.findUnique.mockResolvedValueOnce({
        id: requirementId,
        buyerId: 'buyer-1',
        cropName: 'Corn',
        maxBudgetPerQ: 1500,
        maxDistanceKm: 100,
        minQuantity: 50,
        targetGrade: 'A',
        preferredLogistics: 'farmer_delivery',
        buyer: { lat: 0, lng: 0 }
      });

      mockPrisma.cropListing.findMany.mockResolvedValueOnce([
        {
          id: 'list-ok',
          cropName: 'Corn',
          quantityQuintals: 50,
          askingPricePerQ: 1500, // exact budget -> max score
          grade: 'A', // exact match -> 1.0 quality
          pickupTerms: 'farmer_delivery', // match -> 1.0
          farmerId: 'farmer-1',
          farmer: { lat: 0.1, lng: 0.1, rating: 5.0, name: 'Best Farmer' }
        },
        {
          id: 'list-poor',
          cropName: 'Corn',
          quantityQuintals: 10,
          askingPricePerQ: 2000, 
          grade: 'B', 
          pickupTerms: 'buyer_pickup', 
          farmerId: 'farmer-2',
          farmer: { lat: 0.5, lng: 0.5, rating: 2.0, name: 'Poor Match Farmer' }
        }
      ]);

      const res = await request(app)
        .get(`/api/buyer/matching-farmers/${requirementId}`)
        .set('Authorization', `Bearer ${tokenBuyer}`);
      
      expect(res.status).toBe(200);
      expect(res.body.results.length).toBe(2);
      
      const [first, second] = res.body.results;
      // Best farmer should have much higher score
      expect(first.farmerName).toBe('Best Farmer');
      expect(second.farmerName).toBe('Poor Match Farmer');
      expect(first.matchScore).toBeGreaterThan(second.matchScore);

      // Verify that individual score factors are returned
      expect(first.scoreFactors).toBeDefined();
      expect(first.scoreFactors.price).toBe(1.0); 
    });
  });
});
