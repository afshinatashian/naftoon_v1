import { Router } from 'express';
import * as pricingController from './pricing.controller.js';
import { authenticate, optionalAuth } from '../../middleware/auth.middleware.js';
import { requireMinRole } from '../../middleware/rbac.middleware.js';
import { validate } from '../../middleware/validate.middleware.js';
import {
  listPricingSchema,
  getPriceHistorySchema,
  manualEntrySchema,
  createPriceSourceSchema,
  updatePriceSourceSchema,
  priceSourceIdSchema,
  productCodeParamSchema,
} from './pricing.schema.js';

/**
 * Pricing routes.
 * CRITICAL: Static paths MUST come before dynamic :productCode paths to avoid conflicts.
 * Order: /stream, /export/csv, /sources/* → then /:productCode paths
 */

const router = Router();

// ─── SSE & Export (Static paths) ───

/**
 * GET /pricing/stream
 * Subscribe to real-time price updates via Server-Sent Events.
 * Requires authentication (USER role or higher).
 * Client receives initial snapshot, then updates on sync, and heartbeat every 25s.
 */
router.get('/stream', authenticate, requireMinRole('USER'), pricingController.streamPrices);

/**
 * GET /pricing/export/csv
 * Download current prices as CSV.
 * Non-subscribers get 5 non-exclusive items; subscribers get all.
 */
router.get('/export/csv', authenticate, requireMinRole('USER'), pricingController.exportPricingCsv);

// ─── Price Sources (Static paths) ───

/**
 * Admin-only: manage price data sources
 */
router.get('/sources', authenticate, requireMinRole('ADMIN'), pricingController.listPriceSources);

router.post(
  '/sources',
  authenticate,
  requireMinRole('ADMIN'),
  validate(createPriceSourceSchema),
  pricingController.createPriceSource,
);

router.put(
  '/sources/:id',
  authenticate,
  requireMinRole('ADMIN'),
  validate(priceSourceIdSchema, 'params'),
  validate(updatePriceSourceSchema),
  pricingController.updatePriceSource,
);

router.delete(
  '/sources/:id',
  authenticate,
  requireMinRole('ADMIN'),
  validate(priceSourceIdSchema, 'params'),
  pricingController.deletePriceSource,
);

// ─── Admin Actions ───

/**
 * POST /pricing/sync
 * Manually trigger a price sync (admin only).
 */
router.post('/sync', authenticate, requireMinRole('ADMIN'), pricingController.triggerSync);

/**
 * POST /pricing/manual
 * Manually add a price entry (admin only).
 */
router.post(
  '/manual',
  authenticate,
  requireMinRole('ADMIN'),
  validate(manualEntrySchema),
  pricingController.manualEntry,
);

// ─── Price List & History (Dynamic paths - MUST come after static paths) ───

/**
 * GET /pricing
 * Get latest prices.
 * Public: returns 5 non-exclusive prices only, no change data
 * Authenticated: returns all prices including exclusive
 */
router.get('/', optionalAuth, validate(listPricingSchema, 'query'), pricingController.listPrices);

/**
 * GET /pricing/public/chart/:productCode?range=24h|7d|30d|90d|1y
 * Public chart data for non-exclusive products. Used by the marketing site.
 */
router.get(
  '/public/chart/:productCode',
  validate(productCodeParamSchema, 'params'),
  pricingController.getPublicChartData,
);

/**
 * GET /pricing/:productCode/history
 * Get price history for a specific product over a date range.
 * Requires authentication.
 */
router.get(
  '/:productCode/history',
  authenticate,
  requireMinRole('USER'),
  validate(productCodeParamSchema, 'params'),
  validate(getPriceHistorySchema, 'query'),
  pricingController.getPriceHistory,
);

/**
 * GET /pricing/chart/:productCode
 * Get price history formatted for Recharts (grouped by interval).
 * Requires authentication.
 */
router.get(
  '/chart/:productCode',
  authenticate,
  requireMinRole('USER'),
  validate(productCodeParamSchema, 'params'),
  validate(getPriceHistorySchema, 'query'),
  pricingController.getChartData,
);

export default router;
