import { PickupTerms } from '@prisma/client';

export interface MatchingFactors {
  farmerAskPerQ: number;
  buyerBudgetPerQ: number;

  distanceKm: number;
  buyerMaxDistanceKm: number;

  farmerQuantityQ: number;
  buyerMinQuantityQ: number;

  farmerGrade: string; 
  buyerTargetGrade: string;

  farmerPickupTerms: PickupTerms | string;
  buyerPreferredLogistics: PickupTerms | string;

  farmerRatingOutOf5: number;
}

export interface MatchScoreResult {
  totalScore: number;
  factors: {
    price: number;
    distance: number;
    quantity: number;
    quality: number;
    logistics: number;
    reliability: number;
  };
}

export const MATCH_WEIGHTS = {
  price: 0.25,
  distance: 0.20,
  quantity: 0.20,
  quality: 0.15,
  logistics: 0.10,
  reliability: 0.10,
};

function getGradeValue(grade: string): number {
  const g = grade.toUpperCase();
  if (g === 'A') return 3;
  if (g === 'B') return 2;
  if (g === 'C') return 1;
  return 0; // Unrecognized/poor grade
}

/**
 * Calculates a Buyer-Farmer Match Score based on the deterministic weights mapped in ARCHITECTURE.md.
 * Final score is out of 1.0.
 */
export function calculateMatchScore(factors: MatchingFactors): MatchScoreResult {
  
  // 1. Price Competitiveness (Weight: 25%)
  // Delta between farmer ask and buyer budget
  let priceScore = 0;
  if (factors.farmerAskPerQ <= factors.buyerBudgetPerQ) {
    priceScore = 1.0; 
  } else {
    // Linear penalty if ask > budget
    // e.g. 10% over budget = 1.0 - 0.10 = 0.90
    const overageRatio = (factors.farmerAskPerQ - factors.buyerBudgetPerQ) / factors.buyerBudgetPerQ;
    priceScore = Math.max(0, 1.0 - overageRatio);
  }

  // 2. Distance & Proximity (Weight: 20%)
  // Normalized inverse decay of road distance based on buyer max distance
  let distanceScore = 0;
  if (factors.distanceKm <= 0) {
    distanceScore = 1.0;
  } else if (factors.buyerMaxDistanceKm > 0) {
    distanceScore = Math.max(0, 1.0 - (factors.distanceKm / factors.buyerMaxDistanceKm));
  } else {
    // If max distance is 0 but actual dist > 0, score is 0
    distanceScore = 0.0;
  }

  // 3. Quantity fulfillment (Weight: 20%)
  // Formula: min(1.0, Q_available / Q_required)
  let quantityScore = 0;
  if (factors.buyerMinQuantityQ > 0) {
    quantityScore = Math.min(1.0, factors.farmerQuantityQ / factors.buyerMinQuantityQ);
  }

  // 4. Quality & grade match (Weight: 15%)
  // Strict grade matrix match: farmer must meet or exceed buyer's target grade
  const farmerVal = getGradeValue(factors.farmerGrade);
  const buyerVal = getGradeValue(factors.buyerTargetGrade);
  // Using 1.0 if strict match/better, 0.0 if worse 
  // (Architecture says 'strict grade matrix match')
  const qualityScore = farmerVal >= buyerVal ? 1.0 : 0.0;

  // 5. Pickup/delivery alignment (Weight: 10%)
  // Mutual preference match
  // 1.0 if perfectly aligned, otherwise 0.0
  const logisticsScore = (factors.farmerPickupTerms === factors.buyerPreferredLogistics) ? 1.0 : 0.0;

  // 6. Historical reliability (Weight: 10%)
  // Based on rating / 5. Bound it to safely stay 0..1
  const reliabilityScore = Math.max(0, Math.min(1.0, factors.farmerRatingOutOf5 / 5.0));

  // Combine Scores
  const totalScore = (
    (priceScore * MATCH_WEIGHTS.price) +
    (distanceScore * MATCH_WEIGHTS.distance) +
    (quantityScore * MATCH_WEIGHTS.quantity) +
    (qualityScore * MATCH_WEIGHTS.quality) +
    (logisticsScore * MATCH_WEIGHTS.logistics) +
    (reliabilityScore * MATCH_WEIGHTS.reliability)
  );

  return {
    totalScore,
    factors: {
      price: priceScore,
      distance: distanceScore,
      quantity: quantityScore,
      quality: qualityScore,
      logistics: logisticsScore,
      reliability: reliabilityScore,
    }
  };
}
