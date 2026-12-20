import type { Request, Response, NextFunction } from 'express';
import { verifyToken, type JwtPayload } from '../lib/jwt.js';

// Extend Express Request with authenticated user info
export interface AuthRequest extends Request {
  user?: JwtPayload;
}

/**
 * Authenticates via Authorization: Bearer <token>
 * - Missing header → 401
 * - Malformed Bearer → 401
 * - Invalid/expired token → 401
 * On success, attaches decoded payload to req.user and calls next().
 */
export function authenticate(req: AuthRequest, res: Response, next: NextFunction): void {
  const header = req.headers.authorization;

  if (!header) {
    res.status(401).json({ error: 'Authentication required. No token provided.' });
    return;
  }

  const parts = header.split(' ');
  if (parts.length !== 2 || parts[0] !== 'Bearer' || !parts[1]) {
    res.status(401).json({ error: 'Invalid token format. Use: Bearer <token>' });
    return;
  }

  const token = parts[1];

  try {
    const payload = verifyToken(token);
    req.user = payload;
    next();
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Invalid token';
    // jsonwebtoken uses specific messages — map expired to 401 with clear hint
    if (message.includes('expired')) {
      res.status(401).json({ error: 'Token has expired. Please login again.' });
      return;
    }
    res.status(401).json({ error: 'Invalid token. Please login again.' });
  }
}

/**
 * Role guard factory.
 * Usage: app.get('/farmer/xxx', authenticate, authorize('farmer'), handler)
 */
export function authorize(...allowedRoles: string[]) {
  return (req: AuthRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ error: 'Not authenticated' });
      return;
    }
    if (!allowedRoles.includes(req.user.role)) {
      res.status(403).json({ error: `Access denied. Required role: ${allowedRoles.join(' or ')}` });
      return;
    }
    next();
  };
}
