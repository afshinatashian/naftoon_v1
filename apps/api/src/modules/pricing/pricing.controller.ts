import { Request, Response, NextFunction } from 'express';
import * as pricingService from './pricing.service.js';
import { AppError } from '../../middleware/error.middleware.js';
import { logger } from '../../shared/logger.js';

/**
 * Pricing controller.
 * Handles HTTP requests for price data, SSE streaming, and admin endpoints.
 */

export async function listPrices(req: Request, res: Response, next: NextFunction) {
  try {
    const isSubscriber = !!req.user;
    const prices = await pricingService.getLatestPrices(isSubscriber);
    res.json({ success: true, data: prices });
  } catch (err) {
    next(err);
  }
}

export async function getPriceHistory(req: Request, res: Response, next: NextFunction) {
  try {
    const productCode = req.params.productCode as string;
    const { from, to, interval } = req.query;

    if (!from || !to) {
      throw new AppError(400, 'BAD_REQUEST', 'from and to dates are required');
    }

    const fromDate = new Date(from as string);
    const toDate = new Date(to as string);
    const intervalStr = (interval as string) || 'daily';

    if (isNaN(fromDate.getTime()) || isNaN(toDate.getTime())) {
      throw new AppError(400, 'BAD_REQUEST', 'Invalid date format');
    }

    const history = await pricingService.getPriceHistory(productCode, fromDate, toDate);
    res.json({ success: true, data: history });
  } catch (err) {
    next(err);
  }
}

export async function getChartData(req: Request, res: Response, next: NextFunction) {
  try {
    const productCode = req.params.productCode as string;
    const { from, to, interval } = req.query;

    if (!from || !to) {
      throw new AppError(400, 'BAD_REQUEST', 'from and to dates are required');
    }

    const fromDate = new Date(from as string);
    const toDate = new Date(to as string);
    const intervalStr = ((interval as string) || 'daily') as 'hourly' | 'daily' | 'weekly' | 'monthly';

    if (isNaN(fromDate.getTime()) || isNaN(toDate.getTime())) {
      throw new AppError(400, 'BAD_REQUEST', 'Invalid date format');
    }

    const chartData = await pricingService.getChartData(productCode, intervalStr, fromDate, toDate);
    res.json({ success: true, data: chartData });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /pricing/public/chart/:productCode?range=24h|7d|30d|90d|1y
 *
 * Public, unauthenticated chart endpoint for non-exclusive products only.
 * Used by the marketing site widget. Returns aggregated chart points with
 * a sensible default interval based on the chosen range.
 */
const RANGE_PRESETS: Record<string, { hours?: number; days?: number; interval: 'hourly' | 'daily' | 'weekly' | 'monthly' }> = {
  '24h': { hours: 24, interval: 'hourly' },
  '7d':  { days: 7,   interval: 'daily' },
  '30d': { days: 30,  interval: 'daily' },
  '90d': { days: 90,  interval: 'weekly' },
  '1y':  { days: 365, interval: 'weekly' },
};

export async function getPublicChartData(req: Request, res: Response, next: NextFunction) {
  try {
    const productCode = String(req.params.productCode || '').toUpperCase();
    if (!productCode) {
      throw new AppError(400, 'BAD_REQUEST', 'productCode is required');
    }

    // Confirm the product is non-exclusive (subscriber-only data is blocked here).
    const latest = await pricingService.getLatestPrices(false);
    const allowed = latest.some((p) => String(p.productCode).toUpperCase() === productCode);
    if (!allowed) {
      throw new AppError(404, 'NOT_FOUND', 'Product not available in public dataset');
    }

    const rangeKey = String(req.query.range || '30d');
    const preset = RANGE_PRESETS[rangeKey] ?? RANGE_PRESETS['30d'];

    const to = new Date();
    const from = new Date(to);
    if (preset.hours) from.setHours(from.getHours() - preset.hours);
    if (preset.days) from.setDate(from.getDate() - preset.days);

    const chartData = await pricingService.getChartData(productCode, preset.interval, from, to);
    res.json({ success: true, data: chartData, meta: { range: rangeKey, interval: preset.interval, productCode } });
  } catch (err) {
    next(err);
  }
}

export async function exportPricingCsv(req: Request, res: Response, next: NextFunction) {
  try {
    const isSubscriber = !!req.user;
    const csv = await pricingService.exportCsv(isSubscriber);

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="prices.csv"');
    res.send(csv);
  } catch (err) {
    next(err);
  }
}

export async function streamPrices(req: Request, res: Response, next: NextFunction) {
  try {
    const userId = req.user!.id;
    const clientId = `${userId}-${Date.now()}`;

    // Set SSE headers
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.flushHeaders();

    // Register client
    pricingService.registerSseClient(clientId, res, userId);

    // Send initial snapshot
    const prices = await pricingService.getLatestPrices(true);
    res.write(`data: ${JSON.stringify(prices)}\n\n`);

    // Send heartbeat every 25 seconds
    const heartbeat = setInterval(() => {
      res.write(':heartbeat\n\n');
    }, 25000);

    // Cleanup on disconnect
    req.on('close', () => {
      clearInterval(heartbeat);
      pricingService.unregisterSseClient(clientId);
    });

    req.on('error', () => {
      clearInterval(heartbeat);
      pricingService.unregisterSseClient(clientId);
    });
  } catch (err) {
    next(err);
  }
}

export async function triggerSync(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await pricingService.triggerSync();
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

export async function manualEntry(req: Request, res: Response, next: NextFunction) {
  try {
    const entry = await pricingService.manualEntry(req.body);
    res.status(201).json({ success: true, data: entry });
  } catch (err) {
    next(err);
  }
}

// ─── Price Source Endpoints ───

export async function listPriceSources(req: Request, res: Response, next: NextFunction) {
  try {
    const sources = await pricingService.listPriceSources();
    res.json({ success: true, data: sources });
  } catch (err) {
    next(err);
  }
}

export async function createPriceSource(req: Request, res: Response, next: NextFunction) {
  try {
    const source = await pricingService.createPriceSource(req.body);
    res.status(201).json({ success: true, data: source });
  } catch (err) {
    next(err);
  }
}

export async function updatePriceSource(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = req.params;
    const source = await pricingService.updatePriceSource(Number(id), req.body);
    res.json({ success: true, data: source });
  } catch (err) {
    next(err);
  }
}

export async function deletePriceSource(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = req.params;
    await pricingService.deletePriceSource(Number(id));
    res.json({ success: true, data: null });
  } catch (err) {
    next(err);
  }
}
