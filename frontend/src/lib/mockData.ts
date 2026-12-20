import type {
  User,
  CropListing,
  BuyerOption,
  Offer,
  Transaction,
  Rating,
  Requirement,
  FarmerListing,
  BuyerOffer,
} from './types'

// Transport constants (used in Net Revenue formula)
export const BASE_FREIGHT = 500
export const RATE_PER_KM = 12
export const VEHICLE_CAPACITY = 10 // quintals

// Logged-in farmer (mock current user)
export const CURRENT_FARMER: User = {
  id: 'f1',
  name: 'Ramesh Kumar',
  phone: '9876543210',
  role: 'farmer',
  location: 'Sehore, Madhya Pradesh',
  isVerified: true,
  rating: 4.3,
  totalTransactions: 7,
}

// 3 mock crop listings belonging to the current farmer
export const INITIAL_LISTINGS: CropListing[] = [
  {
    id: 'l1',
    farmerId: 'f1',
    cropName: 'Soybean',
    variety: 'JS 9560',
    quantityQuintals: 25,
    grade: 'A',
    askingPricePerQ: 4200,
    harvestDate: '2026-08-15',
    pickupTerms: 'buyer_pickup',
    status: 'active',
    createdAt: '2026-08-20',
  },
  {
    id: 'l2',
    farmerId: 'f1',
    cropName: 'Wheat',
    variety: 'HD 3226',
    quantityQuintals: 40,
    grade: 'A',
    askingPricePerQ: 2350,
    harvestDate: '2026-04-10',
    pickupTerms: 'farmer_delivery',
    status: 'active',
    createdAt: '2026-04-15',
  },
  {
    id: 'l3',
    farmerId: 'f1',
    cropName: 'Chickpea',
    variety: 'JG 11',
    quantityQuintals: 15,
    grade: 'B',
    askingPricePerQ: 5100,
    harvestDate: '2026-03-20',
    pickupTerms: 'buyer_pickup',
    status: 'active',
    createdAt: '2026-03-25',
  },
]

// 4-5 mock buyer options per crop with varied prices/distances
export const BUYER_OPTIONS: Record<string, BuyerOption[]> = {
  l1: [
    {
      id: 'b1',
      buyerName: 'Sharma Mandi, Sehore',
      buyerType: 'mandi',
      isVerified: true,
      pricePerQuintal: 4100,
      distanceKm: 8,
      pickupTerms: 'buyer_pickup',
      rating: 4.1,
      location: 'Sehore',
    },
    {
      id: 'b2',
      buyerName: 'Indore Agri Traders',
      buyerType: 'trader',
      isVerified: true,
      pricePerQuintal: 4350,
      distanceKm: 62,
      pickupTerms: 'farmer_delivery',
      rating: 4.5,
      location: 'Indore',
    },
    {
      id: 'b3',
      buyerName: 'Bhopal Grain Mart',
      buyerType: 'mandi',
      isVerified: false,
      pricePerQuintal: 4280,
      distanceKm: 38,
      pickupTerms: 'farmer_delivery',
      rating: 3.8,
      location: 'Bhopal',
    },
    {
      id: 'b4',
      buyerName: 'Ravi Direct Purchase',
      buyerType: 'direct_buyer',
      isVerified: true,
      pricePerQuintal: 4050,
      distanceKm: 5,
      pickupTerms: 'buyer_pickup',
      rating: 4.6,
      location: 'Sehore',
    },
    {
      id: 'b5',
      buyerName: 'Ujjain Agro Exports',
      buyerType: 'trader',
      isVerified: true,
      pricePerQuintal: 4400,
      distanceKm: 85,
      pickupTerms: 'farmer_delivery',
      rating: 4.2,
      location: 'Ujjain',
    },
  ],
  l2: [
    {
      id: 'b6',
      buyerName: 'Vidisha Grain Cooperative',
      buyerType: 'mandi',
      isVerified: true,
      pricePerQuintal: 2300,
      distanceKm: 45,
      pickupTerms: 'buyer_pickup',
      rating: 4.0,
      location: 'Vidisha',
    },
    {
      id: 'b7',
      buyerName: 'Dewas Wheat Processing',
      buyerType: 'trader',
      isVerified: true,
      pricePerQuintal: 2420,
      distanceKm: 55,
      pickupTerms: 'farmer_delivery',
      rating: 4.3,
      location: 'Dewas',
    },
    {
      id: 'b8',
      buyerName: 'Bhopal Mandi Committee',
      buyerType: 'mandi',
      isVerified: true,
      pricePerQuintal: 2380,
      distanceKm: 38,
      pickupTerms: 'farmer_delivery',
      rating: 3.9,
      location: 'Bhopal',
    },
    {
      id: 'b9',
      buyerName: 'Suresh Flour Mills',
      buyerType: 'direct_buyer',
      isVerified: false,
      pricePerQuintal: 2250,
      distanceKm: 12,
      pickupTerms: 'buyer_pickup',
      rating: 4.4,
      location: 'Sehore',
    },
  ],
  l3: [
    {
      id: 'b10',
      buyerName: 'Sehore Pulse Traders',
      buyerType: 'mandi',
      isVerified: true,
      pricePerQuintal: 5050,
      distanceKm: 10,
      pickupTerms: 'buyer_pickup',
      rating: 4.2,
      location: 'Sehore',
    },
    {
      id: 'b11',
      buyerName: 'Indore Chana Mandi',
      buyerType: 'mandi',
      isVerified: true,
      pricePerQuintal: 5300,
      distanceKm: 62,
      pickupTerms: 'farmer_delivery',
      rating: 4.0,
      location: 'Indore',
    },
    {
      id: 'b12',
      buyerName: 'Nagpur Legume Exports',
      buyerType: 'trader',
      isVerified: true,
      pricePerQuintal: 5450,
      distanceKm: 210,
      pickupTerms: 'farmer_delivery',
      rating: 4.6,
      location: 'Nagpur',
    },
    {
      id: 'b13',
      buyerName: 'Rajasthan Dal Mill',
      buyerType: 'trader',
      isVerified: false,
      pricePerQuintal: 5200,
      distanceKm: 160,
      pickupTerms: 'farmer_delivery',
      rating: 3.7,
      location: 'Ratlam',
    },
  ],
}

// 3 mock incoming offers
export const INITIAL_OFFERS: Offer[] = [
  {
    id: 'o1',
    listingId: 'l1',
    buyerId: 'b1',
    buyerName: 'Sharma Mandi, Sehore',
    isVerified: true,
    cropName: 'Soybean',
    quantityQuintals: 25,
    offeredPricePerQ: 4000,
    transportCost: 0,
    netTotal: 100000,
    status: 'pending',
    negotiationRound: 1,
    createdAt: '2026-09-10',
  },
  {
    id: 'o2',
    listingId: 'l2',
    buyerId: 'b7',
    buyerName: 'Dewas Wheat Processing',
    isVerified: true,
    cropName: 'Wheat',
    quantityQuintals: 40,
    offeredPricePerQ: 2300,
    transportCost: 29380,
    netTotal: 62620,
    status: 'countered',
    counterPrice: 2380,
    negotiationRound: 2,
    createdAt: '2026-09-08',
  },
  {
    id: 'o3',
    listingId: 'l1',
    buyerId: 'b4',
    buyerName: 'Ravi Direct Purchase',
    isVerified: true,
    cropName: 'Soybean',
    quantityQuintals: 25,
    offeredPricePerQ: 3950,
    transportCost: 0,
    netTotal: 98750,
    status: 'accepted',
    negotiationRound: 1,
    createdAt: '2026-09-05',
  },
]

// Transaction for the accepted offer
export const INITIAL_TRANSACTIONS: Transaction[] = [
  {
    id: 't1',
    offerId: 'o3',
    buyerId: 'b4',
    buyerName: 'Ravi Direct Purchase',
    cropName: 'Soybean',
    quantityQuintals: 25,
    totalAmount: 98750,
    stage: 'in_transit',
    deliveryMode: 'buyer_pickup',
    createdAt: '2026-09-06',
  },
]

// Mock ratings
export const INITIAL_RATINGS: Rating[] = []

// Helper: compute transport cost per ARCHITECTURE.md formula
export function computeTransportCost(
  pickupTerms: 'buyer_pickup' | 'farmer_delivery',
  distanceKm: number,
  quantityQuintals: number
): number {
  if (pickupTerms === 'buyer_pickup') return 0
  const vehiclesNeeded = Math.ceil(quantityQuintals / VEHICLE_CAPACITY)
  return (BASE_FREIGHT + RATE_PER_KM * distanceKm) * vehiclesNeeded
}

// Helper: compute net revenue
export function computeNetRevenue(
  pricePerQ: number,
  quantity: number,
  transportCost: number
): number {
  return pricePerQ * quantity - transportCost
}

// ============================================================
// BUYER FLOW MOCK DATA
// ============================================================

// Logged-in buyer (mock current user)
export const CURRENT_BUYER: User = {
  id: 'buy1',
  name: 'Vikram Agro Traders',
  phone: '9123456780',
  role: 'buyer',
  location: 'Bhopal, Madhya Pradesh',
  isVerified: true,
  rating: 4.5,
  totalTransactions: 12,
}

// 2 mock requirements already belonging to the logged-in buyer
export const INITIAL_REQUIREMENTS: Requirement[] = [
  {
    id: 'req1',
    buyerId: 'buy1',
    cropName: 'Wheat',
    minQuantity: 30,
    targetGrade: 'A',
    maxBudgetPerQ: 2500,
    maxDistanceKm: 100,
    preferredLogistics: 'buyer_pickup',
    validTill: '2026-10-30',
    createdAt: '2026-09-01',
  },
  {
    id: 'req2',
    buyerId: 'buy1',
    cropName: 'Soybean',
    minQuantity: 20,
    targetGrade: 'B',
    maxBudgetPerQ: 4000,
    maxDistanceKm: 150,
    preferredLogistics: 'farmer_delivery',
    validTill: '2026-11-15',
    createdAt: '2026-09-05',
  },
]

// 5-6 mock farmer listings with varied crops, grades, prices, distances
export const MOCK_FARMER_LISTINGS: FarmerListing[] = [
  {
    id: 'fl1',
    farmerId: 'f10',
    farmerName: 'Ramesh Kumar',
    isVerified: true,
    location: 'Sehore',
    distanceKm: 35,
    cropName: 'Wheat',
    variety: 'HD 3226',
    quantityQuintals: 40,
    grade: 'A',
    askingPricePerQ: 2350,
    pickupTerms: 'buyer_pickup',
    reliability: 4.3,
    totalTransactions: 7,
  },
  {
    id: 'fl2',
    farmerId: 'f11',
    farmerName: 'Suresh Patel',
    isVerified: true,
    location: 'Dewas',
    distanceKm: 55,
    cropName: 'Wheat',
    variety: 'PBW 725',
    quantityQuintals: 60,
    grade: 'A',
    askingPricePerQ: 2280,
    pickupTerms: 'farmer_delivery',
    reliability: 4.6,
    totalTransactions: 15,
  },
  {
    id: 'fl3',
    farmerId: 'f12',
    farmerName: 'Anita Devi',
    isVerified: false,
    location: 'Vidisha',
    distanceKm: 80,
    cropName: 'Wheat',
    variety: 'WH 1124',
    quantityQuintals: 25,
    grade: 'B',
    askingPricePerQ: 2150,
    pickupTerms: 'buyer_pickup',
    reliability: 3.9,
    totalTransactions: 3,
  },
  {
    id: 'fl4',
    farmerId: 'f13',
    farmerName: 'Mohan Lal',
    isVerified: true,
    location: 'Ujjain',
    distanceKm: 120,
    cropName: 'Soybean',
    variety: 'JS 9560',
    quantityQuintals: 35,
    grade: 'A',
    askingPricePerQ: 4200,
    pickupTerms: 'farmer_delivery',
    reliability: 4.1,
    totalTransactions: 5,
  },
  {
    id: 'fl5',
    farmerId: 'f14',
    farmerName: 'Priya Sharma',
    isVerified: true,
    location: 'Indore',
    distanceKm: 65,
    cropName: 'Soybean',
    variety: 'JS 335',
    quantityQuintals: 20,
    grade: 'B',
    askingPricePerQ: 3900,
    pickupTerms: 'buyer_pickup',
    reliability: 4.4,
    totalTransactions: 9,
  },
  {
    id: 'fl6',
    farmerId: 'f15',
    farmerName: 'Dinesh Verma',
    isVerified: false,
    location: 'Hoshangabad',
    distanceKm: 45,
    cropName: 'Wheat',
    variety: 'Lok 1',
    quantityQuintals: 50,
    grade: 'A',
    askingPricePerQ: 2400,
    pickupTerms: 'buyer_pickup',
    reliability: 3.7,
    totalTransactions: 2,
  },
]

// 3 mock outgoing offers from the buyer
export const INITIAL_BUYER_OFFERS: BuyerOffer[] = [
  {
    id: 'bo1',
    requirementId: 'req1',
    farmerId: 'f10',
    farmerName: 'Ramesh Kumar',
    isVerified: true,
    cropName: 'Wheat',
    quantityQuintals: 30,
    offeredPricePerQ: 2300,
    status: 'pending',
    negotiationRound: 1,
    createdAt: '2026-09-10',
  },
  {
    id: 'bo2',
    requirementId: 'req1',
    farmerId: 'f11',
    farmerName: 'Suresh Patel',
    isVerified: true,
    cropName: 'Wheat',
    quantityQuintals: 35,
    offeredPricePerQ: 2250,
    status: 'countered',
    farmerCounterPrice: 2350,
    negotiationRound: 2,
    createdAt: '2026-09-08',
  },
  {
    id: 'bo3',
    requirementId: 'req2',
    farmerId: 'f14',
    farmerName: 'Priya Sharma',
    isVerified: true,
    cropName: 'Soybean',
    quantityQuintals: 20,
    offeredPricePerQ: 3850,
    status: 'accepted',
    negotiationRound: 1,
    createdAt: '2026-09-05',
  },
]

// Transactions for accepted buyer offers
export const INITIAL_BUYER_TRANSACTIONS: Transaction[] = [
  {
    id: 'bt1',
    offerId: 'bo3',
    buyerId: 'buy1',
    buyerName: 'Vikram Agro Traders',
    cropName: 'Soybean',
    quantityQuintals: 20,
    totalAmount: 77000,
    stage: 'in_transit',
    deliveryMode: 'buyer_pickup',
    createdAt: '2026-09-06',
  },
]

// Match score computation per ARCHITECTURE.md formula
// Weights: price 0.25, distance 0.20, quantity 0.20, grade 0.15, logistics 0.10, reliability 0.10
const W_PRICE = 0.25
const W_DISTANCE = 0.20
const W_QUANTITY = 0.20
const W_GRADE = 0.15
const W_LOGISTICS = 0.10
const W_RELIABILITY = 0.10

const GRADE_RANK: Record<string, number> = { A: 3, B: 2, C: 1 }

export function computeMatchScore(
  listing: FarmerListing,
  req: Requirement
) {
  // Price competitiveness: how close listing price is below buyer budget (0-100)
  const priceDelta = Math.max(0, req.maxBudgetPerQ - listing.askingPricePerQ)
  const priceRange = req.maxBudgetPerQ * 0.5
  const priceScore = Math.min(100, (priceDelta / priceRange) * 100)

  // Distance: inverse decay — closer is better (0-100)
  const distanceScore = Math.max(
    0,
    100 - (listing.distanceKm / req.maxDistanceKm) * 100
  )

  // Quantity fulfillment: min(100, available/required * 100)
  const quantityScore = Math.min(
    100,
    (listing.quantityQuintals / req.minQuantity) * 100
  )

  // Grade match: strict match or upgrade
  const reqGradeRank = GRADE_RANK[req.targetGrade] ?? 2
  const listingGradeRank = GRADE_RANK[listing.grade] ?? 2
  const gradeScore =
    listingGradeRank >= reqGradeRank
      ? 100
      : (listingGradeRank / reqGradeRank) * 60

  // Logistics alignment: mutual preference match
  const logisticsScore =
    listing.pickupTerms === req.preferredLogistics ? 100 : 30

  // Reliability: normalize 0-5 rating to 0-100
  const reliabilityScore = (listing.reliability / 5) * 100

  const totalScore =
    priceScore * W_PRICE +
    distanceScore * W_DISTANCE +
    quantityScore * W_QUANTITY +
    gradeScore * W_GRADE +
    logisticsScore * W_LOGISTICS +
    reliabilityScore * W_RELIABILITY

  return {
    farmerListing: listing,
    totalScore: Math.round(totalScore * 10) / 10,
    priceScore: Math.round(priceScore),
    distanceScore: Math.round(distanceScore),
    quantityScore: Math.round(quantityScore),
    gradeScore: Math.round(gradeScore),
    logisticsScore: Math.round(logisticsScore),
    reliabilityScore: Math.round(reliabilityScore),
  }
}
