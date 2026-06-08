import rateLimit from 'express-rate-limit';

/**
 * Rate limiting middleware factories.
 *
 * Different limits for different endpoint categories:
 * - Auth: strict (prevent brute force)
 * - Public API: moderate
 * - Admin API: relaxed
 * - Inquiry submission: strict (prevent spam)
 */

/** General API rate limit: 100 requests per minute per IP */
export const generalLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      code: 'TOO_MANY_REQUESTS',
      message: 'Too many requests, please try again later',
    },
  },
});

/** Auth endpoints: 10 requests per minute per IP (prevent brute force) */
export const authLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      code: 'TOO_MANY_REQUESTS',
      message: 'Too many authentication attempts, please try again later',
    },
  },
});

/** Inquiry/contact form: 5 requests per hour per IP (prevent spam) */
export const inquiryLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      code: 'TOO_MANY_REQUESTS',
      message: 'Too many inquiries submitted, please try again later',
    },
  },
});

/** Admin API: 200 requests per minute per IP */
export const adminLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 200,
  standardHeaders: true,
  legacyHeaders: false,
});
