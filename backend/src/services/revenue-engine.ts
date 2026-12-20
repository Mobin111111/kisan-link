import { PickupTerms } from '@prisma/client';

export interface TransportConfig {
  baseFreight: number;
  ratePerKm: number;
  distanceKm: number;
  vehicleCapacityQuintals: number;
}

export interface RevenueCalculationArgs {
  offeredPricePerQuintal: number;
  quantityQuintals: number;
  handlingCost: number;
  deliveryMode: PickupTerms | 'buyer_pickup' | 'farmer_delivery';
  transportConfig: TransportConfig;
}

/**
 * Calculates the Net Farmer Revenue based on deterministic inputs.
 * 
 * Formula (from ARCHITECTURE.md):
 * Net Revenue = (P_spot * Q) - C_transport - C_handling
 * 
 * where C_transport = 0 for buyer_pickup,
 * and C_transport = (Base Freight + (Rate/km * Distance)) * ceil(Q / Vehicle Capacity) for farmer_delivery
 */
export function calculateNetRevenue(args: RevenueCalculationArgs): number {
  const { 
    offeredPricePerQuintal, 
    quantityQuintals, 
    handlingCost, 
    deliveryMode, 
    transportConfig 
  } = args;

  // Gross Revenue (P_spot * Q)
  const grossRevenue = offeredPricePerQuintal * quantityQuintals;

  // C_transport
  let transportCost = 0;
  if (deliveryMode === 'farmer_delivery' && quantityQuintals > 0) {
    const vehiclesNeeded = Math.ceil(quantityQuintals / transportConfig.vehicleCapacityQuintals);
    const costPerVehicle = transportConfig.baseFreight + (transportConfig.ratePerKm * transportConfig.distanceKm);
    transportCost = costPerVehicle * vehiclesNeeded;
  }

  // Net Revenue
  return grossRevenue - transportCost - handlingCost;
}
