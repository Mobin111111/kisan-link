import { describe, it, expect } from 'vitest';
import { calculateMatchScore, MATCH_WEIGHTS } from '../services/matching-engine';
import { PickupTerms } from '@prisma/client';

describe('Matching Engine', () => {

  it('weights sum to exactly 1.0', () => {
    const sum = Object.values(MATCH_WEIGHTS).reduce((a, b) => a + b, 0);
    // Floating point math might be slightly off 1, so use toBeCloseTo
    expect(sum).toBeCloseTo(1.0);
  });

  const baseFactors = {
    farmerAskPerQ: 1000,
    buyerBudgetPerQ: 1500, // Very competitive price
    distanceKm: 10,
    buyerMaxDistanceKm: 100, // Very close
    farmerQuantityQ: 100,
    buyerMinQuantityQ: 100, // Perfect quantity
    farmerGrade: 'A',
    buyerTargetGrade: 'B', // Grade Exceeds
    farmerPickupTerms: PickupTerms.buyer_pickup,
    buyerPreferredLogistics: PickupTerms.buyer_pickup, // Logistics match
    farmerRatingOutOf5: 5.0, // Perfect reliability
  };

  it('calculates a full perfect score for a completely ideal match', () => {
    const result = calculateMatchScore({
      ...baseFactors,
      farmerGrade: 'A',
      buyerTargetGrade: 'A',
    });

    expect(result.factors.price).toBe(1.0);
    expect(result.factors.quantity).toBe(1.0);
    expect(result.factors.quality).toBe(1.0);
    expect(result.factors.logistics).toBe(1.0);
    expect(result.factors.reliability).toBe(1.0);
    // Distance 10 out of 100 max = 0.9
    expect(result.factors.distance).toBe(0.9);

    const expectedTotal = 
      (1.0 * 0.25) + 
      (0.9 * 0.20) + 
      (1.0 * 0.20) + 
      (1.0 * 0.15) + 
      (1.0 * 0.10) + 
      (1.0 * 0.10); 
    
    expect(result.totalScore).toBeCloseTo(expectedTotal);
  });

  it('handles negative price competitiveness decay correctly', () => {
    const result = calculateMatchScore({
      ...baseFactors,
      farmerAskPerQ: 1650, // 10% over buyer budget of 1500
      buyerBudgetPerQ: 1500
    });
    // penalty is 150 / 1500 = 0.10. Score = 0.90
    expect(result.factors.price).toBeCloseTo(0.90);

    const wayOverResult = calculateMatchScore({
      ...baseFactors,
      farmerAskPerQ: 3500, // More than 100% over budget
      buyerBudgetPerQ: 1500 // Result should floor at 0
    });
    expect(wayOverResult.factors.price).toBe(0.0);
  });

  it('handles distance decay properly', () => {
    const result = calculateMatchScore({
      ...baseFactors,
      distanceKm: 50,
      buyerMaxDistanceKm: 100,
    });
    expect(result.factors.distance).toBe(0.5);

    const outOfBoundsResult = calculateMatchScore({
      ...baseFactors,
      distanceKm: 150,
      buyerMaxDistanceKm: 100,
    });
    expect(outOfBoundsResult.factors.distance).toBe(0.0);
  });

  it('handles partial quantity fulfillment', () => {
    const result = calculateMatchScore({
      ...baseFactors,
      farmerQuantityQ: 60,
      buyerMinQuantityQ: 100,
    });
    expect(result.factors.quantity).toBe(0.6);

    const overFulfilledResult = calculateMatchScore({
      ...baseFactors,
      farmerQuantityQ: 150,
      buyerMinQuantityQ: 100,
    });
    // Cap at 1.0
    expect(overFulfilledResult.factors.quantity).toBe(1.0);
  });

  it('applies strict grade matrix evaluation', () => {
    // Exact match = 1
    let result = calculateMatchScore({ ...baseFactors, farmerGrade: 'B', buyerTargetGrade: 'B' });
    expect(result.factors.quality).toBe(1.0);

    // Exceeds match = 1
    result = calculateMatchScore({ ...baseFactors, farmerGrade: 'A', buyerTargetGrade: 'B' });
    expect(result.factors.quality).toBe(1.0);

    // Fails match = 0
    result = calculateMatchScore({ ...baseFactors, farmerGrade: 'C', buyerTargetGrade: 'B' });
    expect(result.factors.quality).toBe(0.0);
  });

  it('evaluates pickup alignment mutual preference', () => {
    // Both buyer pickup
    let result = calculateMatchScore({ ...baseFactors, farmerPickupTerms: 'buyer_pickup', buyerPreferredLogistics: 'buyer_pickup' });
    expect(result.factors.logistics).toBe(1.0);

    // Mismatch
    result = calculateMatchScore({ ...baseFactors, farmerPickupTerms: 'farmer_delivery', buyerPreferredLogistics: 'buyer_pickup' });
    expect(result.factors.logistics).toBe(0.0);
  });

  it('calculates historical reliability properly', () => {
    let result = calculateMatchScore({ ...baseFactors, farmerRatingOutOf5: 3.5 });
    expect(result.factors.reliability).toBe(0.7);

    // Out of bounds negative (failsafe)
    result = calculateMatchScore({ ...baseFactors, farmerRatingOutOf5: -1 });
    expect(result.factors.reliability).toBe(0.0);
    
    // Out of bounds high (failsafe)
    result = calculateMatchScore({ ...baseFactors, farmerRatingOutOf5: 8 });
    expect(result.factors.reliability).toBe(1.0);
  });

  it('creates manual hand-calculated full weighted example', () => {
    // Price: Ask=1200, Budget=1000. Overage 20%. Score = 1 - 0.2 = 0.8. Weight 0.25 -> 0.20
    // Distance: 40km, Max 50km. Score = 1 - (40/50) = 0.2. Weight 0.20 -> 0.04
    // Quantity: Farmer=40Q, Req=50Q. Score = 40/50 = 0.8. Weight 0.20 -> 0.16
    // Grade: Farmer=A, Target=A. Score = 1.0. Weight 0.15 -> 0.15
    // Logistics: Farmer=farmer_delivery, Buyer=farmer_delivery. Score = 1.0. Weight 0.10 -> 0.10
    // Reliability: Rating=4.0. Score = 0.8. Weight 0.10 -> 0.08
    
    // Expected Factor Scores: [0.8, 0.2, 0.8, 1.0, 1.0, 0.8]
    // Expected Total = 0.20 + 0.04 + 0.16 + 0.15 + 0.10 + 0.08 = 0.73
    
    const result = calculateMatchScore({
      farmerAskPerQ: 1200,
      buyerBudgetPerQ: 1000,
      distanceKm: 40,
      buyerMaxDistanceKm: 50,
      farmerQuantityQ: 40,
      buyerMinQuantityQ: 50,
      farmerGrade: 'A',
      buyerTargetGrade: 'A',
      farmerPickupTerms: 'farmer_delivery',
      buyerPreferredLogistics: 'farmer_delivery',
      farmerRatingOutOf5: 4.0
    });

    expect(result.factors.price).toBeCloseTo(0.8);
    expect(result.factors.distance).toBeCloseTo(0.2);
    expect(result.factors.quantity).toBeCloseTo(0.8);
    expect(result.factors.quality).toBe(1.0);
    expect(result.factors.logistics).toBe(1.0);
    expect(result.factors.reliability).toBeCloseTo(0.8);
    
    expect(result.totalScore).toBeCloseTo(0.73);
  });

});
