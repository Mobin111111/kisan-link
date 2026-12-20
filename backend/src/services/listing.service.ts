import { prisma } from '../db/client.js';

export interface CreateListingInput {
  cropName: string;
  variety: string;
  grade: string;
  quantityQuintals: number;
  askingPricePerQ: number;
  pickupTerms: string;
  harvestDate: string; // ISO string from client
}

export interface UpdateListingInput {
  cropName?: string;
  variety?: string;
  grade?: string;
  quantityQuintals?: number;
  askingPricePerQ?: number;
  pickupTerms?: string;
  harvestDate?: string;
  status?: string;
}

const VALID_GRADES = ['A', 'B', 'C'];
const VALID_PICKUP = ['buyer_pickup', 'farmer_delivery'];
const VALID_STATUS = ['active', 'sold', 'expired'];

export function validateListingCreate(body: Record<string, unknown>): string | null {
  if (!body.cropName || typeof body.cropName !== 'string' || !body.cropName.trim()) return 'cropName is required';
  if (!body.variety || typeof body.variety !== 'string' || !body.variety.trim()) return 'variety is required';
  if (!body.grade || typeof body.grade !== 'string' || !VALID_GRADES.includes(body.grade)) return 'grade must be one of A, B, C';
  if (body.quantityQuintals === undefined || body.quantityQuintals === null) return 'quantityQuintals is required';
  if (typeof body.quantityQuintals !== 'number' || !Number.isFinite(body.quantityQuintals) || body.quantityQuintals <= 0)
    return 'quantityQuintals must be a positive number';
  if (body.askingPricePerQ === undefined || body.askingPricePerQ === null) return 'askingPricePerQ is required';
  if (typeof body.askingPricePerQ !== 'number' || !Number.isFinite(body.askingPricePerQ) || body.askingPricePerQ <= 0)
    return 'askingPricePerQ must be a positive number';
  if (!body.pickupTerms || typeof body.pickupTerms !== 'string' || !VALID_PICKUP.includes(body.pickupTerms))
    return 'pickupTerms must be buyer_pickup or farmer_delivery';
  if (!body.harvestDate || typeof body.harvestDate !== 'string') return 'harvestDate is required';
  const d = new Date(body.harvestDate);
  if (isNaN(d.getTime())) return 'harvestDate must be a valid date';
  return null;
}

export function validateListingUpdate(body: Record<string, unknown>): string | null {
  // Forbid ownership override
  if ('farmerId' in body || 'farmer_id' in body || 'userId' in body) return 'cannot change ownership';
  if (body.cropName !== undefined && (typeof body.cropName !== 'string' || !body.cropName.trim())) return 'cropName cannot be empty';
  if (body.variety !== undefined && (typeof body.variety !== 'string' || !body.variety.trim())) return 'variety cannot be empty';
  if (body.grade !== undefined && (typeof body.grade !== 'string' || !VALID_GRADES.includes(body.grade)))
    return 'grade must be one of A, B, C';
  if (body.quantityQuintals !== undefined) {
    if (typeof body.quantityQuintals !== 'number' || !Number.isFinite(body.quantityQuintals) || body.quantityQuintals <= 0)
      return 'quantityQuintals must be a positive number';
  }
  if (body.askingPricePerQ !== undefined) {
    if (typeof body.askingPricePerQ !== 'number' || !Number.isFinite(body.askingPricePerQ) || body.askingPricePerQ <= 0)
      return 'askingPricePerQ must be a positive number';
  }
  if (body.pickupTerms !== undefined && (typeof body.pickupTerms !== 'string' || !VALID_PICKUP.includes(body.pickupTerms)))
    return 'pickupTerms must be buyer_pickup or farmer_delivery';
  if (body.harvestDate !== undefined) {
    if (typeof body.harvestDate !== 'string') return 'harvestDate must be a valid date string';
    const d = new Date(body.harvestDate);
    if (isNaN(d.getTime())) return 'harvestDate must be a valid date';
  }
  if (body.status !== undefined && (typeof body.status !== 'string' || !VALID_STATUS.includes(body.status)))
    return 'status must be active, sold or expired';
  return null;
}

export function buildListingCreateData(farmerId: string, input: CreateListingInput) {
  return {
    farmerId,
    cropName: input.cropName.trim(),
    variety: input.variety.trim(),
    grade: input.grade,
    quantityQuintals: input.quantityQuintals,
    askingPricePerQ: input.askingPricePerQ,
    pickupTerms: input.pickupTerms as 'buyer_pickup' | 'farmer_delivery',
    harvestDate: new Date(input.harvestDate),
  };
}

export function buildListingUpdateData(input: UpdateListingInput) {
  const data: Record<string, unknown> = {};
  if (input.cropName !== undefined) data.cropName = input.cropName.trim();
  if (input.variety !== undefined) data.variety = input.variety.trim();
  if (input.grade !== undefined) data.grade = input.grade;
  if (input.quantityQuintals !== undefined) data.quantityQuintals = input.quantityQuintals;
  if (input.askingPricePerQ !== undefined) data.askingPricePerQ = input.askingPricePerQ;
  if (input.pickupTerms !== undefined) data.pickupTerms = input.pickupTerms;
  if (input.harvestDate !== undefined) data.harvestDate = new Date(input.harvestDate);
  if (input.status !== undefined) data.status = input.status;
  return data;
}

// ── DB operations (thin wrappers) ──
export async function createListing(farmerId: string, input: CreateListingInput) {
  const data = buildListingCreateData(farmerId, input);
  return prisma.cropListing.create({ data });
}

export async function listOwnListings(farmerId: string) {
  return prisma.cropListing.findMany({ where: { farmerId }, orderBy: { createdAt: 'desc' } });
}

export async function getOwnListing(farmerId: string, listingId: string) {
  const listing = await prisma.cropListing.findUnique({ where: { id: listingId } });
  if (!listing) {
    const err = new Error('CropListing not found') as Error & { statusCode: number };
    err.statusCode = 404;
    throw err;
  }
  if (listing.farmerId !== farmerId) {
    const err = new Error('Access denied. This listing belongs to another farmer') as Error & { statusCode: number };
    err.statusCode = 403;
    throw err;
  }
  return listing;
}

export async function updateOwnListing(farmerId: string, listingId: string, input: UpdateListingInput) {
  // Ownership check first
  await getOwnListing(farmerId, listingId);
  const data = buildListingUpdateData(input);
  if (Object.keys(data).length === 0) {
    const err = new Error('No valid fields to update') as Error & { statusCode: number };
    err.statusCode = 400;
    throw err;
  }
  return prisma.cropListing.update({ where: { id: listingId }, data });
}
