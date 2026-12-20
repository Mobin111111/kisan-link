import { prisma } from '../db/client.js';
import { calculateMatchScore } from './matching-engine.js';
import { getDistanceKm, computeOfferFinancials } from './logistics.helper.js';

/**
 * Ranks all available buyer requirements for a specific farmer crop listing.
 */
export async function getBestPlacesToSell(farmerId: string, listingId: string) {
  // 1. Load the listing + verify ownership
  const listing = await prisma.cropListing.findUnique({
    where: { id: listingId },
    include: { farmer: true }
  });

  if (!listing) {
    const error: any = new Error('Listing not found');
    error.statusCode = 404;
    throw error;
  }
  if (listing.farmerId !== farmerId) {
    const error: any = new Error('Unauthorized listing access');
    error.statusCode = 403;
    throw error;
  }

  // 2. Find applicable opportunities (open requirements for the exact same crop)
  const opportunities = await prisma.requirement.findMany({
    where: { 
      cropName: listing.cropName,
      status: 'active'
    },
    include: { buyer: true }
  });

  if (opportunities.length === 0) {
    return [];
  }

  // 3. Process each candidate
  const evaluated = opportunities.map(req => {
    const distanceKm = getDistanceKm(listing.farmer.lat, listing.farmer.lng, req.buyer.lat, req.buyer.lng);

    // Delivery mode is defined by the requirement preference.
    // If requirement prefers buyer_pickup, cost is 0. If farmer_delivery, transport cost applies.
    const deliveryMode = req.preferredLogistics;

    const quantityToSell = Math.min(listing.quantityQuintals, req.minQuantity);

    const financials = computeOfferFinancials({
      pricePerQ: req.maxBudgetPerQ,
      quantityQuintals: quantityToSell,
      distanceKm,
      deliveryMode,
    });

    return {
      opportunityId: req.id,
      buyerId: req.buyerId,
      buyerName: req.buyer.name,
      buyerRating: req.buyer.rating,
      buyerLocation: req.buyer.location,
      location: req.buyer.location,
      crop: req.cropName,
      offeredPricePerQ: req.maxBudgetPerQ,
      quantityToSell: quantityToSell,
      distanceKm: Number(distanceKm.toFixed(1)),
      transportCost: financials.transportCost,
      handlingCost: financials.handlingCost,
      deliveryMode: deliveryMode,
      netRevenue: financials.netTotal
    };
  });

  // 4. Rank descending by net revenue
  evaluated.sort((a, b) => b.netRevenue - a.netRevenue);

  return evaluated;
}

/**
 * Evaluates and ranks all farmers for a specific buyer requirement.
 */
export async function getMatchingFarmers(buyerId: string, requirementId: string) {
  // 1. Load requirement + verify ownership
  const req = await prisma.requirement.findUnique({
    where: { id: requirementId },
    include: { buyer: true }
  });

  if (!req) {
    const error: any = new Error('Requirement not found');
    error.statusCode = 404;
    throw error;
  }
  if (req.buyerId !== buyerId) {
    const error: any = new Error('Unauthorized requirement access');
    error.statusCode = 403;
    throw error;
  }

  // 2. Query available farmers' listings (same crop, active only)
  const listings = await prisma.cropListing.findMany({
    where: {
      cropName: req.cropName,
      status: 'active'
    },
    include: { farmer: true }
  });

  if (listings.length === 0) {
    return [];
  }

  // 3. Score candidates
  const evaluated = listings.map(listing => {
    const distanceKm = getDistanceKm(listing.farmer.lat, listing.farmer.lng, req.buyer.lat, req.buyer.lng);

    const matchResult = calculateMatchScore({
      farmerAskPerQ: listing.askingPricePerQ,
      buyerBudgetPerQ: req.maxBudgetPerQ,
      distanceKm,
      buyerMaxDistanceKm: req.maxDistanceKm,
      farmerQuantityQ: listing.quantityQuintals,
      buyerMinQuantityQ: req.minQuantity,
      farmerGrade: listing.grade,
      buyerTargetGrade: req.targetGrade,
      farmerPickupTerms: listing.pickupTerms,
      buyerPreferredLogistics: req.preferredLogistics,
      farmerRatingOutOf5: listing.farmer.rating
    });

    return {
      listingId: listing.id,
      farmerId: listing.farmerId,
      farmerName: listing.farmer.name,
      farmerRating: listing.farmer.rating,
      farmerLocation: listing.farmer.location,
      location: listing.farmer.location,
      crop: listing.cropName,
      variety: listing.variety,
      grade: listing.grade,
      pickupTerms: listing.pickupTerms,
      quantityAvailable: listing.quantityQuintals,
      askingPricePerQ: listing.askingPricePerQ,
      distanceKm: Number(distanceKm.toFixed(1)),
      matchScore: Number(matchResult.totalScore.toFixed(3)),
      scoreFactors: matchResult.factors
    };
  });

  // 4. Rank descending by match score
  evaluated.sort((a, b) => b.matchScore - a.matchScore);

  return evaluated;
}
