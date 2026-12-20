import { Router } from 'express';
import { prisma } from '../db/client.js';
import { authenticate } from '../middleware/auth.js';
import { MP_LOCATIONS, resolveLocationCoords } from '../services/logistics.helper.js';

const router = Router();

// GET /api/market/overview — Public map data (no auth required, no phone/PII exposed)
router.get('/overview', async (_req, res) => {
  try {
    const [listings, requirements] = await Promise.all([
      prisma.cropListing.findMany({
        where: { status: 'active' },
        include: {
          farmer: {
            select: {
              id: true,
              name: true,
              location: true,
              lat: true,
              lng: true,
              isVerified: true,
              rating: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.requirement.findMany({
        where: { status: 'active' },
        include: {
          buyer: {
            select: {
              id: true,
              name: true,
              location: true,
              lat: true,
              lng: true,
              isVerified: true,
              rating: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    const mappedListings = listings.map((l) => {
      const fallback = resolveLocationCoords(l.farmer.location);
      return {
        id: l.id,
        farmerId: l.farmer.id,
        farmerName: l.farmer.name,
        isVerified: l.farmer.isVerified,
        rating: l.farmer.rating,
        location: l.farmer.location,
        lat: l.farmer.lat ?? fallback?.lat ?? MP_LOCATIONS.bhopal.lat,
        lng: l.farmer.lng ?? fallback?.lng ?? MP_LOCATIONS.bhopal.lng,
        cropName: l.cropName,
        variety: l.variety,
        grade: l.grade,
        quantityQuintals: l.quantityQuintals,
        askingPricePerQ: l.askingPricePerQ,
        pickupTerms: l.pickupTerms,
      };
    });

    const mappedRequirements = requirements.map((r) => {
      const fallback = resolveLocationCoords(r.buyer.location);
      return {
        id: r.id,
        buyerId: r.buyer.id,
        buyerName: r.buyer.name,
        isVerified: r.buyer.isVerified,
        rating: r.buyer.rating,
        location: r.buyer.location,
        lat: r.buyer.lat ?? fallback?.lat ?? MP_LOCATIONS.indore.lat,
        lng: r.buyer.lng ?? fallback?.lng ?? MP_LOCATIONS.indore.lng,
        cropName: r.cropName,
        minQuantity: r.minQuantity,
        targetGrade: r.targetGrade,
        maxBudgetPerQ: r.maxBudgetPerQ,
        preferredLogistics: r.preferredLogistics,
      };
    });

    res.json({
      mandiHubs: Object.values(MP_LOCATIONS),
      listings: mappedListings,
      requirements: mappedRequirements,
    });
  } catch (err) {
    console.error('Market overview error:', err);
    res.status(500).json({ error: 'Failed to load market overview' });
  }
});

// GET /api/market/users/:id — Authenticated safe counterparty profile (no phone/passwordHash)
router.get('/users/:id', authenticate, async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.params.id as string },
      select: {
        id: true,
        name: true,
        role: true,
        location: true,
        lat: true,
        lng: true,
        isVerified: true,
        rating: true,
        totalTransactions: true,
        cropListings: {
          where: { status: 'active' },
          select: {
            id: true,
            cropName: true,
            variety: true,
            grade: true,
            quantityQuintals: true,
            askingPricePerQ: true,
            pickupTerms: true,
          },
        },
        requirements: {
          where: { status: 'active' },
          select: {
            id: true,
            cropName: true,
            minQuantity: true,
            targetGrade: true,
            maxBudgetPerQ: true,
            preferredLogistics: true,
          },
        },
      },
    });

    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    res.json({ user });
  } catch (err) {
    console.error('Get user profile error:', err);
    res.status(500).json({ error: 'Failed to fetch user profile' });
  }
});

export default router;
