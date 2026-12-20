import bcrypt from 'bcryptjs';
import { prisma } from '../db/client.js';
import { signToken } from '../lib/jwt.js';
import { resolveLocationCoords } from './logistics.helper.js';

// bcrypt work factor — 10 is standard (fast enough for API, slow enough for brute force)
const BCRYPT_ROUNDS = 10;

type UserRole = 'farmer' | 'buyer';

export function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, BCRYPT_ROUNDS);
}

export function comparePassword(plain: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plain, hash);
}

/** Remove passwordHash from a user object before returning to client */
export function sanitizeUser<T extends { passwordHash: string }>(user: T): Omit<T, 'passwordHash'> {
  const { passwordHash: _omit, ...safe } = user;
  return safe;
}

export interface SignupInput {
  phone: string;
  password: string;
  name: string;
  role: UserRole;
  location: string;
}

export interface LoginInput {
  phone: string;
  password: string;
}

export async function signup(input: SignupInput) {
  const existing = await prisma.user.findUnique({ where: { phone: input.phone } });
  if (existing) {
    const err = new Error('Phone number already registered') as Error & { statusCode: number };
    err.statusCode = 409;
    throw err;
  }

  const passwordHash = await hashPassword(input.password);
  const coords = resolveLocationCoords(input.location);

  const user = await prisma.user.create({
    data: {
      phone: input.phone,
      passwordHash,
      name: input.name,
      role: input.role,
      location: input.location,
      ...(coords ? { lat: coords.lat, lng: coords.lng } : {}),
    },
  });

  const token = signToken({ userId: user.id, role: user.role });
  return { user: sanitizeUser(user), token };
}

export async function login(input: LoginInput) {
  const user = await prisma.user.findUnique({ where: { phone: input.phone } });
  if (!user) {
    const err = new Error('Invalid credentials') as Error & { statusCode: number };
    err.statusCode = 401;
    throw err;
  }

  const valid = await comparePassword(input.password, user.passwordHash);
  if (!valid) {
    const err = new Error('Invalid credentials') as Error & { statusCode: number };
    err.statusCode = 401;
    throw err;
  }

  const token = signToken({ userId: user.id, role: user.role });
  return { user: sanitizeUser(user), token };
}

export interface UpdateProfileInput {
  name?: string;
  location?: string;
}

export async function updateProfile(userId: string, input: UpdateProfileInput) {
  const existing = await prisma.user.findUnique({ where: { id: userId } });
  if (!existing) {
    const err = new Error('User not found') as Error & { statusCode: number };
    err.statusCode = 404;
    throw err;
  }

  const data: Record<string, unknown> = {};
  if (input.name !== undefined) data.name = input.name.trim();
  if (input.location !== undefined) {
    const loc = input.location.trim();
    data.location = loc;
    const coords = resolveLocationCoords(loc);
    if (coords) {
      data.lat = coords.lat;
      data.lng = coords.lng;
    }
  }

  const updated = await prisma.user.update({
    where: { id: userId },
    data,
  });

  return sanitizeUser(updated);
}
