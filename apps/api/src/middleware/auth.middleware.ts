import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { Errors } from './error.middleware.js';
import type { AuthUser } from '../types/express.js';

function extractBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (header?.startsWith('Bearer ')) {
    return header.slice(7);
  }
  return null;
}

/**
 * Require a valid JWT. Attaches decoded user to req.user.
 * Returns 401 if token is missing or invalid.
 */
export function authenticate(req: Request, _res: Response, next: NextFunction) {
  const token = extractBearerToken(req);
  if (!token) {
    return next(Errors.unauthorized('Authentication required'));
  }

  try {
    const decoded = jwt.verify(token, env.JWT_SECRET);
    if (
      typeof decoded !== 'object' ||
      decoded === null ||
      typeof (decoded as Record<string, unknown>)['id'] !== 'number' ||
      typeof (decoded as Record<string, unknown>)['email'] !== 'string' ||
      typeof (decoded as Record<string, unknown>)['role'] !== 'string'
    ) {
      return next(Errors.unauthorized('Invalid token payload'));
    }
    req.user = decoded as AuthUser;
    next();
  } catch {
    next(Errors.unauthorized('Invalid or expired token'));
  }
}

/**
 * Optionally authenticate. Attaches user if token is present and valid,
 * but does NOT fail for unauthenticated requests.
 */
export function optionalAuth(req: Request, _res: Response, next: NextFunction) {
  const token = extractBearerToken(req);
  if (!token) return next();

  try {
    const decoded = jwt.verify(token, env.JWT_SECRET);
    if (
      typeof decoded === 'object' &&
      decoded !== null &&
      typeof (decoded as Record<string, unknown>)['id'] === 'number' &&
      typeof (decoded as Record<string, unknown>)['email'] === 'string' &&
      typeof (decoded as Record<string, unknown>)['role'] === 'string'
    ) {
      req.user = decoded as AuthUser;
    }
  } catch {
    // Ignore invalid token — treat as unauthenticated
  }
  next();
}
