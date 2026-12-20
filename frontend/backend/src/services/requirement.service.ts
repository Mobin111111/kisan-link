import { prisma } from '../db/client.js';

export interface CreateRequirementInput {
  cropName: string;
  minQuantity: number;
  targetGrade: string;
  maxBudgetPerQ: number;
  maxDistanceKm: number;
  preferredLogistics: string;
  validTill: string; // ISO string
}

export interface UpdateRequirementInput {
  cropName?: string;
  minQuantity?: number;
  targetGrade?: string;
  maxBudgetPerQ?: number;
  maxDistanceKm?: number;
  preferredLogistics?: string;
  validTill?: string;
  status?: string;
}

const VALID_GRADES = ['A', 'B', 'C'];
const VALID_LOGISTICS = ['buyer_pickup', 'farmer_delivery'];
const VALID_STATUS = ['active', 'fulfilled', 'expired'];

export function validateRequirementCreate(body: Record<string, unknown>): string | null {
  if (!body.cropName || typeof body.cropName !== 'string' || !body.cropName.trim()) return 'cropName is required';
  if (body.minQuantity === undefined || body.minQuantity === null) return 'minQuantity is required';
  if (typeof body.minQuantity !== 'number' || !Number.isFinite(body.minQuantity) || body.minQuantity <= 0)
    return 'minQuantity must be a positive number';
  if (!body.targetGrade || typeof body.targetGrade !== 'string' || !VALID_GRADES.includes(body.targetGrade))
    return 'targetGrade must be one of A, B, C';
  if (body.maxBudgetPerQ === undefined || body.maxBudgetPerQ === null) return 'maxBudgetPerQ is required';
  if (typeof body.maxBudgetPerQ !== 'number' || !Number.isFinite(body.maxBudgetPerQ) || body.maxBudgetPerQ <= 0)
    return 'maxBudgetPerQ must be a positive number';
  if (body.maxDistanceKm === undefined || body.maxDistanceKm === null) return 'maxDistanceKm is required';
  if (typeof body.maxDistanceKm !== 'number' || !Number.isFinite(body.maxDistanceKm) || body.maxDistanceKm <= 0)
    return 'maxDistanceKm must be a positive number';
  if (!body.preferredLogistics || typeof body.preferredLogistics !== 'string' || !VALID_LOGISTICS.includes(body.preferredLogistics))
    return 'preferredLogistics must be buyer_pickup or farmer_delivery';
  if (!body.validTill || typeof body.validTill !== 'string') return 'validTill is required';
  const d = new Date(body.validTill);
  if (isNaN(d.getTime())) return 'validTill must be a valid date';
  return null;
}

export function validateRequirementUpdate(body: Record<string, unknown>): string | null {
  if ('buyerId' in body || 'buyer_id' in body || 'userId' in body) return 'cannot change ownership';
  if (body.cropName !== undefined && (typeof body.cropName !== 'string' || !body.cropName.trim())) return 'cropName cannot be empty';
  if (body.minQuantity !== undefined) {
    if (typeof body.minQuantity !== 'number' || !Number.isFinite(body.minQuantity) || body.minQuantity <= 0)
      return 'minQuantity must be a positive number';
  }
  if (body.targetGrade !== undefined && (typeof body.targetGrade !== 'string' || !VALID_GRADES.includes(body.targetGrade)))
    return 'targetGrade must be one of A, B, C';
  if (body.maxBudgetPerQ !== undefined) {
    if (typeof body.maxBudgetPerQ !== 'number' || !Number.isFinite(body.maxBudgetPerQ) || body.maxBudgetPerQ <= 0)
      return 'maxBudgetPerQ must be a positive number';
  }
  if (body.maxDistanceKm !== undefined) {
    if (typeof body.maxDistanceKm !== 'number' || !Number.isFinite(body.maxDistanceKm) || body.maxDistanceKm <= 0)
      return 'maxDistanceKm must be a positive number';
  }
  if (body.preferredLogistics !== undefined && (typeof body.preferredLogistics !== 'string' || !VALID_LOGISTICS.includes(body.preferredLogistics)))
    return 'preferredLogistics must be buyer_pickup or farmer_delivery';
  if (body.validTill !== undefined) {
    if (typeof body.validTill !== 'string') return 'validTill must be a valid date string';
    const d = new Date(body.validTill);
    if (isNaN(d.getTime())) return 'validTill must be a valid date';
  }
  if (body.status !== undefined && (typeof body.status !== 'string' || !VALID_STATUS.includes(body.status)))
    return 'status must be active, fulfilled or expired';
  return null;
}

export function buildRequirementCreateData(buyerId: string, input: CreateRequirementInput) {
  return {
    buyerId,
    cropName: input.cropName.trim(),
    minQuantity: input.minQuantity,
    targetGrade: input.targetGrade,
    maxBudgetPerQ: input.maxBudgetPerQ,
    maxDistanceKm: input.maxDistanceKm,
    preferredLogistics: input.preferredLogistics as 'buyer_pickup' | 'farmer_delivery',
    validTill: new Date(input.validTill),
  };
}

export function buildRequirementUpdateData(input: UpdateRequirementInput) {
  const data: Record<string, unknown> = {};
  if (input.cropName !== undefined) data.cropName = input.cropName.trim();
  if (input.minQuantity !== undefined) data.minQuantity = input.minQuantity;
  if (input.targetGrade !== undefined) data.targetGrade = input.targetGrade;
  if (input.maxBudgetPerQ !== undefined) data.maxBudgetPerQ = input.maxBudgetPerQ;
  if (input.maxDistanceKm !== undefined) data.maxDistanceKm = input.maxDistanceKm;
  if (input.preferredLogistics !== undefined) data.preferredLogistics = input.preferredLogistics;
  if (input.validTill !== undefined) data.validTill = new Date(input.validTill);
  if (input.status !== undefined) data.status = input.status;
  return data;
}

export async function createRequirement(buyerId: string, input: CreateRequirementInput) {
  const data = buildRequirementCreateData(buyerId, input);
  return prisma.requirement.create({ data });
}

export async function listOwnRequirements(buyerId: string) {
  return prisma.requirement.findMany({ where: { buyerId }, orderBy: { createdAt: 'desc' } });
}

export async function getOwnRequirement(buyerId: string, requirementId: string) {
  const req = await prisma.requirement.findUnique({ where: { id: requirementId } });
  if (!req) {
    const err = new Error('Requirement not found') as Error & { statusCode: number };
    err.statusCode = 404;
    throw err;
  }
  if (req.buyerId !== buyerId) {
    const err = new Error('Access denied. This requirement belongs to another buyer') as Error & { statusCode: number };
    err.statusCode = 403;
    throw err;
  }
  return req;
}

export async function updateOwnRequirement(buyerId: string, requirementId: string, input: UpdateRequirementInput) {
  await getOwnRequirement(buyerId, requirementId);
  const data = buildRequirementUpdateData(input);
  if (Object.keys(data).length === 0) {
    const err = new Error('No valid fields to update') as Error & { statusCode: number };
    err.statusCode = 400;
    throw err;
  }
  return prisma.requirement.update({ where: { id: requirementId }, data });
}
