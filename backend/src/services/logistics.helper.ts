import { calculateNetRevenue } from './revenue-engine.js';
import type { PickupTerms } from '@prisma/client';

// Known Madhya Pradesh mandi & district coordinates for deterministic geo lookup
export const MP_LOCATIONS: Record<string, { lat: number; lng: number; label: string }> = {
  sehore: { label: 'Sehore, MP', lat: 23.2016, lng: 77.0851 },
  bhopal: { label: 'Bhopal, MP', lat: 23.2599, lng: 77.4126 },
  indore: { label: 'Indore, MP', lat: 22.7196, lng: 75.8577 },
  ujjain: { label: 'Ujjain, MP', lat: 23.1793, lng: 75.7849 },
  dewas: { label: 'Dewas, MP', lat: 22.9657, lng: 76.0611 },
  vidisha: { label: 'Vidisha, MP', lat: 23.525, lng: 77.808 },
  jabalpur: { label: 'Jabalpur, MP', lat: 23.1815, lng: 79.9864 },
  gwalior: { label: 'Gwalior, MP', lat: 26.2183, lng: 78.1828 },
  ratlam: { label: 'Ratlam, MP', lat: 23.3315, lng: 75.0367 },
  sagar: { label: 'Sagar, MP', lat: 23.8388, lng: 78.7378 },
};

/**
 * Resolves coordinates from a free-text MP location string (e.g. "Sehore, Madhya Pradesh").
 */
export function resolveLocationCoords(location: string): { lat: number; lng: number } | null {
  const normalized = location.toLowerCase();
  for (const [key, coords] of Object.entries(MP_LOCATIONS)) {
    if (normalized.includes(key)) {
      return { lat: coords.lat, lng: coords.lng };
    }
  }
  return null;
}

// Simple MVP Haversine formula to compute straight-line distance in km
export function getDistanceKm(
  lat1: number | null | undefined,
  lon1: number | null | undefined,
  lat2: number | null | undefined,
  lon2: number | null | undefined
): number {
  if (lat1 == null || lon1 == null || lat2 == null || lon2 == null) {
    return 50; // default fallback if geo unavailable
  }
  const R = 6371; // km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

// Global logistics defaults for this MVP
export const LOGISTICS = {
  handlingCost: 200,
  transport: {
    baseFreight: 500,
    ratePerKm: 20,
    vehicleCapacityQuintals: 40,
  },
};

/**
 * Computes transport cost and net revenue deterministically using the Revenue Engine.
 */
export function computeOfferFinancials(params: {
  pricePerQ: number;
  quantityQuintals: number;
  distanceKm: number;
  deliveryMode: PickupTerms | 'buyer_pickup' | 'farmer_delivery';
}) {
  const { pricePerQ, quantityQuintals, distanceKm, deliveryMode } = params;
  const isFarmerDelivery = deliveryMode === 'farmer_delivery' && quantityQuintals > 0;
  const vehiclesNeeded = isFarmerDelivery
    ? Math.ceil(quantityQuintals / LOGISTICS.transport.vehicleCapacityQuintals)
    : 0;
  const transportCost = isFarmerDelivery
    ? (LOGISTICS.transport.baseFreight + LOGISTICS.transport.ratePerKm * distanceKm) * vehiclesNeeded
    : 0;

  const netTotal = calculateNetRevenue({
    offeredPricePerQuintal: pricePerQ,
    quantityQuintals,
    handlingCost: LOGISTICS.handlingCost,
    deliveryMode,
    transportConfig: { ...LOGISTICS.transport, distanceKm },
  });

  return {
    transportCost: Number(transportCost.toFixed(2)),
    handlingCost: LOGISTICS.handlingCost,
    netTotal: Number(netTotal.toFixed(2)),
  };
}
