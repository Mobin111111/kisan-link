// Central API client — Step 7 real backend wiring
// Base URL via VITE_API_URL in production, Vite proxy /api -> 3001 in dev

const API_URL = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '') ?? '';

export const apiUrl = API_URL || '';

export function getApiBase(): string {
  return API_URL;
}

export function isApiConfigured(): boolean {
  return Boolean(API_URL);
}

type ApiOptions = RequestInit & { token?: string };

export interface ApiError extends Error {
  status: number;
  data: unknown;
}

/**
 * Thin wrapper around fetch that:
 * - prefixes API_URL (if set)
 * - attaches Bearer token when provided
 * - parses JSON and throws with { status, error } on non-2xx or network failure
 */
export async function apiFetch<T = unknown>(path: string, opts: ApiOptions = {}): Promise<T> {
  const url = API_URL ? `${API_URL}${path}` : path;
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(opts.headers as Record<string, string> | undefined),
  };
  if (opts.token) headers['Authorization'] = `Bearer ${opts.token}`;

  let res: Response;
  try {
    res = await fetch(url, { ...opts, headers });
  } catch (e) {
    const err = new Error('Network error. Please check your connection.') as ApiError;
    err.status = 0;
    err.data = { error: 'Network error' };
    throw err;
  }
  const data: unknown = await res.json().catch(() => ({}));

  if (!res.ok) {
    const msg = (data as { error?: string }).error || `Request failed (${res.status})`;
    const err = new Error(msg) as ApiError;
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data as T;
}

// Typed helpers for auth
export interface AuthUser {
  id: string;
  phone: string;
  name: string;
  role: 'farmer' | 'buyer' | 'admin';
  location: string;
  lat?: number | null;
  lng?: number | null;
  isVerified?: boolean;
  rating: number;
  totalTransactions: number;
}

export interface AuthResponse {
  message: string;
  user: AuthUser;
  token: string;
}

export function signup(payload: {
  phone: string;
  password: string;
  name: string;
  role: 'farmer' | 'buyer';
  location: string;
}) {
  return apiFetch<AuthResponse>('/api/auth/signup', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function login(payload: { phone: string; password: string }) {
  return apiFetch<AuthResponse>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function fetchMe(token: string) {
  return apiFetch<{ user: AuthUser }>('/api/auth/me', { token });
}

export function updateProfileApi(token: string, payload: { name?: string; location?: string }) {
  return apiFetch<{ user: AuthUser }>('/api/auth/me', {
    method: 'PATCH',
    token,
    body: JSON.stringify(payload),
  });
}

export interface MarketOverviewListing {
  id: string;
  farmerId: string;
  farmerName: string;
  isVerified: boolean;
  rating: number;
  location: string;
  lat: number;
  lng: number;
  cropName: string;
  variety: string;
  grade: string;
  quantityQuintals: number;
  askingPricePerQ: number;
  pickupTerms: string;
}

export interface MarketOverviewRequirement {
  id: string;
  buyerId: string;
  buyerName: string;
  isVerified: boolean;
  rating: number;
  location: string;
  lat: number;
  lng: number;
  cropName: string;
  minQuantity: number;
  targetGrade: string;
  maxBudgetPerQ: number;
  preferredLogistics: string;
}

export interface MarketOverviewResponse {
  mandiHubs: { label: string; lat: number; lng: number }[];
  listings: MarketOverviewListing[];
  requirements: MarketOverviewRequirement[];
}

export function fetchMarketOverview() {
  return apiFetch<MarketOverviewResponse>('/api/market/overview');
}

export interface PublicUserProfileResponse {
  user: {
    id: string;
    name: string;
    role: 'farmer' | 'buyer' | 'mandi' | 'admin';
    location: string;
    lat: number | null;
    lng: number | null;
    isVerified: boolean;
    rating: number;
    totalTransactions: number;
    cropListings: {
      id: string;
      cropName: string;
      variety: string;
      grade: string;
      quantityQuintals: number;
      askingPricePerQ: number;
      pickupTerms: string;
    }[];
    requirements: {
      id: string;
      cropName: string;
      minQuantity: number;
      targetGrade: string;
      maxBudgetPerQ: number;
      preferredLogistics: string;
    }[];
  };
}

export function fetchPublicUserProfile(token: string, userId: string) {
  return apiFetch<PublicUserProfileResponse>(`/api/market/users/${userId}`, { token });
}

// -- Shared response types (match Prisma snake->camel via backend json) --

export interface CropListingDto {
  id: string;
  farmerId: string;
  cropName: string;
  variety: string;
  quantityQuintals: number;
  grade: string;
  askingPricePerQ: number;
  harvestDate: string;
  pickupTerms: string;
  status: string;
  createdAt: string;
  updatedAt?: string;
}

export interface RequirementDto {
  id: string;
  buyerId: string;
  cropName: string;
  minQuantity: number;
  targetGrade: string;
  maxBudgetPerQ: number;
  maxDistanceKm: number;
  preferredLogistics: string;
  validTill: string;
  status: string;
  createdAt: string;
}

export interface BestPlaceResult {
  opportunityId: string;
  buyerId?: string;
  buyerName: string;
  buyerRating: number;
  buyerLocation?: string;
  crop: string;
  offeredPricePerQ: number;
  quantityToSell: number;
  distanceKm: number;
  transportCost: number;
  handlingCost: number;
  deliveryMode: string;
  netRevenue: number;
  location?: string;
}

export interface MatchingFarmerResult {
  listingId: string;
  farmerId?: string;
  farmerName: string;
  farmerRating: number;
  farmerLocation?: string;
  crop: string;
  variety?: string;
  grade: string;
  pickupTerms?: string;
  quantityAvailable: number;
  askingPricePerQ: number;
  distanceKm: number;
  matchScore: number;
  scoreFactors: {
    price: number;
    distance: number;
    quantity: number;
    quality: number;
    logistics: number;
    reliability: number;
  };
  location?: string;
}

export interface OfferDto {
  id: string;
  listingId: string;
  requirementId: string;
  buyerId: string;
  buyerName: string;
  buyerVerified: boolean;
  farmerId: string;
  farmerName: string;
  farmerVerified: boolean;
  cropName: string;
  deliveryMode: string;
  offeredPricePerQ: number;
  quantity: number;
  transportCost: number;
  netTotal: number;
  status: 'pending' | 'accepted' | 'rejected' | 'countered';
  negotiationRound: number;
  counterPrice: number | null;
  waitingFor: 'farmer' | 'buyer' | null;
  transactionId: string | null;
  createdAt: string;
  updatedAt?: string;
}

export interface TransactionDto {
  id: string;
  offerId: string;
  buyerId: string;
  buyerName: string;
  farmerId: string;
  farmerName: string;
  cropName: string;
  quantityQuintals: number;
  totalAmount: number;
  netTotal: number;
  transportCost: number;
  stage: 'contracted' | 'in_transit' | 'inspected' | 'completed';
  deliveryMode: 'buyer_pickup' | 'farmer_delivery';
  paymentStatus: string;
  fulfillmentStatus: string;
  createdAt: string;
  updatedAt?: string;
}

// -- Messaging Endpoints --

export interface MessageDto {
  id: string;
  transactionId: string;
  senderId: string;
  content: string;
  createdAt: string;
  sender: {
    name: string;
  };
}

export function fetchMessages(token: string, transactionId: string) {
  return apiFetch<{ messages: MessageDto[] }>(`/api/messages/${transactionId}`, { token });
}

export function postMessage(token: string, payload: { transactionId: string; content: string }) {
  return apiFetch<{ message: MessageDto }>('/api/messages', {
    method: 'POST',
    token,
    body: JSON.stringify(payload),
  });
}

// -- Farmer Endpoints --

export function createListing(token: string, payload: Record<string, unknown>) {
  return apiFetch<{ listing: CropListingDto }>('/api/farmer/listings', {
    method: 'POST',
    token,
    body: JSON.stringify(payload),
  });
}

export function fetchFarmerListings(token: string) {
  return apiFetch<{ listings: CropListingDto[] }>('/api/farmer/listings', { token });
}

export function fetchFarmerListing(token: string, listingId: string) {
  return apiFetch<{ listing: CropListingDto }>(`/api/farmer/listings/${listingId}`, { token });
}

export function updateFarmerListing(token: string, listingId: string, payload: Record<string, unknown>) {
  return apiFetch<{ listing: CropListingDto }>(`/api/farmer/listings/${listingId}`, {
    method: 'PATCH',
    token,
    body: JSON.stringify(payload),
  });
}

export function fetchBestPlacesToSell(token: string, listingId: string) {
  return apiFetch<{ results: BestPlaceResult[] }>(`/api/farmer/best-place-to-sell/${listingId}`, { token });
}

// -- Buyer Endpoints --

export function createRequirement(token: string, payload: Record<string, unknown>) {
  return apiFetch<{ requirement: RequirementDto }>('/api/buyer/requirements', {
    method: 'POST',
    token,
    body: JSON.stringify(payload),
  });
}

export function fetchBuyerRequirements(token: string) {
  return apiFetch<{ requirements: RequirementDto[] }>('/api/buyer/requirements', { token });
}

export function fetchBuyerRequirement(token: string, requirementId: string) {
  return apiFetch<{ requirement: RequirementDto }>(`/api/buyer/requirements/${requirementId}`, { token });
}

export function updateBuyerRequirement(token: string, requirementId: string, payload: Record<string, unknown>) {
  return apiFetch<{ requirement: RequirementDto }>(`/api/buyer/requirements/${requirementId}`, {
    method: 'PATCH',
    token,
    body: JSON.stringify(payload),
  });
}

export function fetchMatchingFarmers(token: string, requirementId: string) {
  return apiFetch<{ results: MatchingFarmerResult[] }>(`/api/buyer/matching-farmers/${requirementId}`, { token });
}

// -- Offers & Transactions Endpoints (shared farmer & buyer) --

export function createOffer(
  token: string,
  payload: { listingId: string; requirementId: string; offeredPricePerQ: number; quantity: number }
) {
  return apiFetch<{ offer: OfferDto }>('/api/offers', {
    method: 'POST',
    token,
    body: JSON.stringify(payload),
  });
}

export function fetchOffers(token: string) {
  return apiFetch<{ offers: OfferDto[] }>('/api/offers', { token });
}

export function respondToOffer(
  token: string,
  offerId: string,
  payload: { action: 'accept' | 'reject' | 'counter'; counterPrice?: number }
) {
  return apiFetch<{ offer: OfferDto; transaction: TransactionDto | null }>(
    `/api/offers/${offerId}/respond`,
    {
      method: 'POST',
      token,
      body: JSON.stringify(payload),
    }
  );
}

export function fetchTransactions(token: string) {
  return apiFetch<{ transactions: TransactionDto[] }>('/api/transactions', { token });
}

export function advanceTransactionStageApi(token: string, transactionId: string, stage?: string) {
  return apiFetch<{ transaction: TransactionDto }>(`/api/transactions/${transactionId}/stage`, {
    method: 'PATCH',
    token,
    body: JSON.stringify(stage ? { stage } : {}),
  });
}

// -- Analytics & Admin Endpoints --

export interface CropAnalyticsItem {
  cropName: string;
  count: number;
  totalQuantityQ: number;
  avgPricePerQ: number;
  realizedValue: number;
}

export interface AnalyticsDto {
  role: 'farmer' | 'buyer';
  totalListings?: number;
  activeListings?: number;
  soldListings?: number;
  totalRequirements?: number;
  activeRequirements?: number;
  fulfilledRequirements?: number;
  totalOffersReceived?: number;
  totalOffersSent?: number;
  acceptedOffers: number;
  rejectedOffers: number;
  offerAcceptanceRate: number;
  completedTransactions: number;
  activeTransactions: number;
  totalGrossRevenue?: number;
  totalNetRevenue?: number;
  totalSpend?: number;
  totalQuantityPurchasedQ?: number;
  avgPricePerQ: number;
  cropBreakdown: CropAnalyticsItem[];
}

export function fetchMyAnalytics(token: string) {
  return apiFetch<{ analytics: AnalyticsDto }>('/api/analytics/me', { token });
}

export interface AdminOverviewDto {
  summary: {
    totalFarmers: number;
    totalBuyers: number;
    verifiedUsers: number;
    activeListings: number;
    totalListings: number;
    activeRequirements: number;
    totalOffers: number;
    totalTransactions: number;
    completedTransactions: number;
    totalTransactionVolume: number;
  };
  users: {
    id: string;
    phone: string;
    name: string;
    role: string;
    location: string;
    isVerified: boolean;
    rating: number;
    totalTransactions: number;
    createdAt: string;
  }[];
  listings: {
    id: string;
    cropName: string;
    variety: string;
    grade: string;
    quantityQuintals: number;
    askingPricePerQ: number;
    status: 'active' | 'sold' | 'expired';
    farmerName: string;
    location: string;
    createdAt: string;
  }[];
  transactions: {
    id: string;
    cropName: string;
    quantityQuintals: number;
    totalAmount: number;
    stage: string;
    deliveryMode: string;
    farmerName: string;
    buyerName: string;
    createdAt: string;
  }[];
}

export function fetchAdminOverview(token: string) {
  return apiFetch<AdminOverviewDto>('/api/admin/overview', { token });
}

export function verifyUserAdmin(token: string, userId: string, isVerified: boolean) {
  return apiFetch<{ user: AuthUser }>(`/api/admin/users/${userId}/verify`, {
    method: 'PATCH',
    token,
    body: JSON.stringify({ isVerified }),
  });
}

export function updateListingStatusAdminApi(
  token: string,
  listingId: string,
  status: 'active' | 'sold' | 'expired'
) {
  return apiFetch<{ listing: CropListingDto }>(`/api/admin/listings/${listingId}/status`, {
    method: 'PATCH',
    token,
    body: JSON.stringify({ status }),
  });
}

