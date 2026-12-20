import { describe, it, expect } from 'vitest';
import { calculateNetRevenue } from '../services/revenue-engine';
import { PickupTerms } from '@prisma/client';

describe('Revenue Engine', () => {

  const baseConfig = {
    baseFreight: 500, // INR
    ratePerKm: 20, // INR/km
    distanceKm: 50, // 50km
    vehicleCapacityQuintals: 40 // 40Q per truck
  }; // cost per vehicle = 500 + (20 * 50) = 1500

  it('calculates net revenue exactly for buyer_pickup (zero transport)', () => {
    const net = calculateNetRevenue({
      offeredPricePerQuintal: 2000,
      quantityQuintals: 30,
      handlingCost: 1000,
      deliveryMode: 'buyer_pickup',
      transportConfig: baseConfig
    });

    // 2000 * 30 = 60000
    // trans = 0
    // handling = 1000
    // Result = 59000
    expect(net).toBe(59000);
  });

  it('calculates net revenue exactly for farmer_delivery', () => {
    const net = calculateNetRevenue({
      offeredPricePerQuintal: 2000,
      quantityQuintals: 30, // 1 truck needed (ceil(30/40) = 1)
      handlingCost: 1000,
      deliveryMode: 'farmer_delivery',
      transportConfig: baseConfig
    });

    // Gross: 60000
    // Trans: 1500 * 1 = 1500
    // Handling: 1000
    // Result = 57500
    expect(net).toBe(57500);
  });

  it('handles edge case: zero quantity', () => {
    const net = calculateNetRevenue({
      offeredPricePerQuintal: 2000,
      quantityQuintals: 0,
      handlingCost: 0,
      deliveryMode: 'farmer_delivery', // Should not charge transport for 0
      transportConfig: baseConfig
    });

    // Gross: 0
    // Trans: 0
    // Result: 0
    expect(net).toBe(0);
  });

  it('handles exact boundary matches for vehicle capacity', () => {
    const net = calculateNetRevenue({
      offeredPricePerQuintal: 2000,
      quantityQuintals: 40, // exactly 1 truck (ceil(40/40) = 1)
      handlingCost: 0,
      deliveryMode: 'farmer_delivery',
      transportConfig: baseConfig
    });

    // Trans = 1500 * 1 = 1500
    expect(net).toBe(2000 * 40 - 1500);
  });

  it('calculates correctly for multiple vehicles', () => {
    const net = calculateNetRevenue({
      offeredPricePerQuintal: 2000,
      quantityQuintals: 41, // ceil(41/40) = 2 trucks
      handlingCost: 500,
      deliveryMode: 'farmer_delivery',
      transportConfig: baseConfig
    });

    // Gross: 2000 * 41 = 82000
    // Trans = 1500 * 2 = 3000
    // Handling = 500
    // Net = 82000 - 3000 - 500 = 78500
    expect(net).toBe(78500);
  });

  it('matches manual calculation', () => {
    // Manual scenario:
    // Rate: 1650/q, Qty: 85q
    // Distance: 120km, Base: 1000, Rate/km: 15, Cap: 50
    // Vehicles: ceil(85/50) = 2
    // Per vehicle: 1000 + (15 * 120) = 1000 + 1800 = 2800
    // Total Transport = 5600
    // Handling = 2000
    // Gross = 1650 * 85 = 140250
    // Net = 140250 - 5600 - 2000 = 132650
    
    const net = calculateNetRevenue({
      offeredPricePerQuintal: 1650,
      quantityQuintals: 85,
      handlingCost: 2000,
      deliveryMode: PickupTerms.farmer_delivery,
      transportConfig: {
        baseFreight: 1000,
        ratePerKm: 15,
        distanceKm: 120,
        vehicleCapacityQuintals: 50
      }
    });

    expect(net).toBe(132650);
  });
});
