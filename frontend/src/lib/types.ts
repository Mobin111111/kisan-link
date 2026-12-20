export type UserRole = 'farmer' | 'buyer' | 'mandi'

export interface User {
  id: string
  name: string
  phone: string
  role: UserRole
  location: string
  isVerified: boolean
  rating: number
  totalTransactions: number
}

export type CropGrade = 'A' | 'B' | 'C'
export type PickupTerms = 'buyer_pickup' | 'farmer_delivery'
export type ListingStatus = 'active' | 'sold' | 'expired'

export interface CropListing {
  id: string
  farmerId: string
  cropName: string
  variety: string
  quantityQuintals: number
  grade: CropGrade
  askingPricePerQ: number
  harvestDate: string
  pickupTerms: PickupTerms
  status: ListingStatus
  createdAt: string
}

export interface BuyerOption {
  id: string
  buyerName: string
  buyerType: 'mandi' | 'trader' | 'direct_buyer'
  isVerified: boolean
  pricePerQuintal: number
  distanceKm: number
  pickupTerms: PickupTerms
  rating: number
  location: string
}

export type OfferStatus = 'pending' | 'countered' | 'accepted' | 'rejected'

export interface Offer {
  id: string
  listingId: string
  requirementId?: string
  buyerId: string
  buyerName: string
  isVerified: boolean
  cropName: string
  quantityQuintals: number
  offeredPricePerQ: number
  transportCost: number
  netTotal: number
  status: OfferStatus
  counterPrice?: number
  negotiationRound: number
  waitingFor?: 'farmer' | 'buyer' | null
  transactionId?: string | null
  createdAt: string
}

export type TransactionStage = 'contracted' | 'in_transit' | 'inspected' | 'completed'

export interface Transaction {
  id: string
  offerId: string
  buyerId: string
  buyerName: string
  farmerId?: string
  farmerName?: string
  cropName: string
  quantityQuintals: number
  totalAmount: number
  netTotal?: number
  transportCost?: number
  stage: TransactionStage
  deliveryMode: PickupTerms
  createdAt: string
}

export interface SellerOption extends BuyerOption {
  grossRevenue: number
  transportCost: number
  netRevenue: number
}

export interface Rating {
  id: string
  transactionId: string
  fromUserId: string
  toUserId: string
  score: number
  comment: string
  createdAt: string
}

// --- Buyer flow types ---

export interface Requirement {
  id: string
  buyerId: string
  cropName: string
  minQuantity: number
  targetGrade: CropGrade
  maxBudgetPerQ: number
  maxDistanceKm: number
  preferredLogistics: PickupTerms
  validTill: string
  createdAt: string
}

export interface FarmerListing {
  id: string
  farmerId: string
  farmerName: string
  isVerified: boolean
  location: string
  distanceKm: number
  cropName: string
  variety: string
  quantityQuintals: number
  grade: CropGrade
  askingPricePerQ: number
  pickupTerms: PickupTerms
  reliability: number
  totalTransactions: number
}

export type BuyerOfferStatus = 'pending' | 'countered' | 'accepted' | 'rejected'

export interface BuyerOffer {
  id: string
  listingId?: string
  requirementId: string
  farmerId: string
  farmerName: string
  isVerified: boolean
  cropName: string
  quantityQuintals: number
  offeredPricePerQ: number
  transportCost?: number
  netTotal?: number
  status: BuyerOfferStatus
  farmerCounterPrice?: number
  negotiationRound: number
  waitingFor?: 'farmer' | 'buyer' | null
  transactionId?: string | null
  createdAt: string
}

export interface MatchScoreBreakdown {
  farmerListing: FarmerListing
  totalScore: number
  priceScore: number
  distanceScore: number
  quantityScore: number
  gradeScore: number
  logisticsScore: number
  reliabilityScore: number
}
