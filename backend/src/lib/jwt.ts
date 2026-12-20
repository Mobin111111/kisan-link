import jwt from 'jsonwebtoken';

export interface JwtPayload {
  userId: string;
  role: string;
}

function getSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET is not configured. Set it in .env');
  }
  return secret;
}

/**
 * Sign a JWT containing only userId and role.
 * Expiry: 7 days — long enough for demo, stateless.
 */
export function signToken(payload: JwtPayload): string {
  const secret = getSecret();
  return jwt.sign(payload, secret, { expiresIn: '7d' });
}

/**
 * Verify and decode a JWT. Throws on invalid/expired.
 */
export function verifyToken(token: string): JwtPayload {
  const secret = getSecret();
  const decoded = jwt.verify(token, secret) as JwtPayload & jwt.JwtPayload;
  return { userId: decoded.userId, role: decoded.role };
}
