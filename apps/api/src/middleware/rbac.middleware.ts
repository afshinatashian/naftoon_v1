import { Request, Response, NextFunction } from 'express';
import { Errors } from './error.middleware.js';
import type { AuthUser } from '../types/express.js';

type Role = AuthUser['role'];

const ROLE_HIERARCHY: Record<Role, number> = {
  SUPER_ADMIN: 4,
  ADMIN: 3,
  EDITOR: 2,
  USER: 1,
};

/**
 * Require the authenticated user to have one of the specified roles.
 * Must be used AFTER authenticate middleware.
 *
 * Usage: router.get('/', authenticate, requireRole('ADMIN', 'SUPER_ADMIN'), controller.list)
 */
export function requireRole(...roles: Role[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) {
      return next(Errors.unauthorized());
    }
    if (!roles.includes(req.user.role)) {
      return next(Errors.forbidden('Insufficient permissions'));
    }
    next();
  };
}

/**
 * Require the user to be at least at a minimum role level.
 * E.g. requireMinRole('EDITOR') allows EDITOR, ADMIN, and SUPER_ADMIN.
 */
export function requireMinRole(minRole: Role) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) {
      return next(Errors.unauthorized());
    }
    if (ROLE_HIERARCHY[req.user.role] < ROLE_HIERARCHY[minRole]) {
      return next(Errors.forbidden('Insufficient permissions'));
    }
    next();
  };
}

/**
 * Allow access if the user owns the resource (id matches a URL param)
 * OR has one of the given roles.
 *
 * Usage: requireOwnerOrRole('id', 'ADMIN', 'SUPER_ADMIN')
 */
export function requireOwnerOrRole(paramField: string, ...roles: Role[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) {
      return next(Errors.unauthorized());
    }

    const resourceId = parseInt(String(req.params[paramField]), 10);
    if (isNaN(resourceId)) {
      return next(Errors.forbidden('Insufficient permissions'));
    }
    const isOwner = req.user.id === resourceId;
    const hasRole = roles.includes(req.user.role);

    if (isOwner || hasRole) {
      return next();
    }

    next(Errors.forbidden('Insufficient permissions'));
  };
}
