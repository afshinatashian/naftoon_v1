import { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';
import { Errors } from './error.middleware.js';

const CSRF_COOKIE = 'csrf_token';
const CSRF_HEADER = 'x-csrf-token';
const STATE_CHANGING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

/**
 * CSRF protection using the Double Submit Cookie pattern.
 *
 * On login, call setCsrfCookie(res) to set a readable (non-httpOnly) cookie.
 * On state-changing requests, this middleware validates that the
 * X-CSRF-Token header matches the csrf_token cookie.
 *
 * Exempt paths: /auth/login, /auth/register, /auth/refresh (no cookie yet)
 */

export function generateCsrfToken(): string {
  return crypto.randomBytes(32).toString('hex');
}

/**
 * Whether cookies should require HTTPS. Defaults to true in production but can
 * be set to "false" via COOKIE_SECURE for HTTP-only deployments behind a trusted
 * private network or while SSL hasn't been provisioned yet. Without this escape
 * hatch, the browser silently drops every Secure cookie on http:// origins and
 * every state-changing request fails CSRF validation with 403.
 */
function cookieSecureFlag(): boolean {
  if (process.env.COOKIE_SECURE !== undefined) {
    return process.env.COOKIE_SECURE === 'true';
  }
  return process.env.NODE_ENV === 'production';
}

export function setCsrfCookie(res: Response): string {
  const token = generateCsrfToken();
  res.cookie(CSRF_COOKIE, token, {
    httpOnly: false, // Must be readable by JavaScript
    secure: cookieSecureFlag(),
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days (matches refresh token)
    path: '/',
  });
  return token;
}

const CSRF_EXEMPT_PATHS = [
  '/auth/login',
  '/auth/register',
  '/auth/refresh',
  '/auth/logout',
  '/auth/forgot-password',
  '/auth/reset-password',
  '/auth/verify-email',
  // Public, anonymous endpoint — visitors don't have a csrf_token cookie.
  // Protected from abuse by the upstream rate limiter (generalLimiter).
  '/inquiries',
];

export function csrfProtection(req: Request, _res: Response, next: NextFunction) {
  // Skip CSRF in test environment
  if (process.env.NODE_ENV === 'test') {
    return next();
  }

  // Only check state-changing methods
  if (!STATE_CHANGING_METHODS.has(req.method)) {
    return next();
  }

  // All exempt paths start with '/', so endsWith already enforces a segment boundary
  // (e.g. '/auth/login-fake' does NOT end with '/auth/login').
  const isExempt = CSRF_EXEMPT_PATHS.some((exemptPath) => req.path.endsWith(exemptPath));
  if (isExempt) {
    return next();
  }

  const cookieToken = req.cookies[CSRF_COOKIE] as string | undefined;
  const headerToken = req.headers[CSRF_HEADER] as string | undefined;

  if (!cookieToken || !headerToken) {
    return next(Errors.forbidden('CSRF token missing'));
  }

  // Constant-time comparison to prevent timing attacks
  const cookieBuf = Buffer.from(cookieToken);
  const headerBuf = Buffer.from(headerToken);

  if (
    cookieBuf.length !== headerBuf.length ||
    !crypto.timingSafeEqual(cookieBuf, headerBuf)
  ) {
    return next(Errors.forbidden('Invalid CSRF token'));
  }

  next();
}
