import { Response } from 'express';
import { prisma } from '../../config/database.js';
import { redis } from '../../config/redis.js';
import { logger } from '../../shared/logger.js';
import { AppError } from '../../middleware/error.middleware.js';
import { PricingAdapter, PriceRecord } from './adapters/pricing.adapter.js';
import type { ManualEntryInput, CreatePriceSourceInput, UpdatePriceSourceInput } from './pricing.schema.js';

/**
 * Pricing service layer.
 * Core business logic for price data, SSE broadcasting, and price source management.
 */

// ─── Types ───

export interface PriceItem {
  id?: number;
  productCode: string;
  productName: string;
  price: number;
  prevPrice?: number | null;
  currency: string;
  unit?: string | null;
  source: string;
  isExclusive: boolean;
  timestamp: string | Date;
}

export interface ChartPoint {
  date: string;
  price: number;
}

// ─── SSE In-Memory Broadcasting ───

interface SseClient {
  res: Response;
  userId: number;
}

const sseClients = new Map<string, SseClient>();

export function registerSseClient(id: string, res: Response, userId: number): void {
  sseClients.set(id, { res, userId });
  logger.debug(`SSE client registered: ${id}`);
}

export function unregisterSseClient(id: string): void {
  sseClients.delete(id);
  logger.debug(`SSE client unregistered: ${id}`);
}

export function broadcastPriceUpdate(data: any): void {
  const payload = `data: ${JSON.stringify(data)}\n\n`;
  let count = 0;
  const failedClients: string[] = [];

  for (const [id, client] of sseClients.entries()) {
    try {
      client.res.write(payload);
      count++;
    } catch (err) {
      failedClients.push(id);
    }
  }

  if (failedClients.length > 0) {
    failedClients.forEach(id => unregisterSseClient(id));
  }

  if (count > 0) {
    logger.debug(`Broadcasted price update to ${count} SSE clients`);
  }
}

// ─── Price Data Functions ───

export async function getLatestPrices(isSubscriber: boolean): Promise<PriceItem[]> {
  // Try Redis cache first
  const cacheKey = 'pricing:latest';
  const cached = await redis.get(cacheKey);

  if (cached) {
    try {
      const all = JSON.parse(cached);
      // Filter for non-subscriber (5 non-exclusive items) or all for subscriber
      return isSubscriber ? all : all.filter((p: any) => !p.isExclusive).slice(0, 5);
    } catch (err) {
      logger.warn('Failed to parse cached prices:', err);
    }
  }

  // Cache miss: fetch from DB
  const prices = await prisma.priceData.findMany({
    distinct: ['productCode'],
    orderBy: [{ productCode: 'asc' }, { timestamp: 'desc' }],
    take: 100, // Get distinct products with their latest timestamp
  });

  // Serialize Decimal fields
  const serialized = prices.map(p => ({
    ...p,
    price: parseFloat(p.price.toString()),
    prevPrice: p.prevPrice ? parseFloat(p.prevPrice.toString()) : null,
  }));

  // Cache for 60 seconds
  await redis.setex(cacheKey, 60, JSON.stringify(serialized));

  return isSubscriber ? serialized : serialized.filter(p => !p.isExclusive).slice(0, 5);
}

export async function getPriceHistory(productCode: string, from: Date, to: Date): Promise<PriceItem[]> {
  const prices = await prisma.priceData.findMany({
    where: {
      productCode,
      timestamp: { gte: from, lte: to },
    },
    orderBy: { timestamp: 'asc' },
  });

  // Serialize Decimal fields
  return prices.map(p => ({
    ...p,
    price: parseFloat(p.price.toString()),
    prevPrice: p.prevPrice ? parseFloat(p.prevPrice.toString()) : null,
  }));
}

export async function getChartData(productCode: string, interval: 'hourly' | 'daily' | 'weekly' | 'monthly', from: Date, to: Date): Promise<ChartPoint[]> {
  const history = await getPriceHistory(productCode, from, to);

  // Group by interval and average prices
  const grouped = new Map<string, { prices: number[]; date: string }>();

  for (const point of history) {
    let key: string;

    if (interval === 'hourly') {
      const d = new Date(point.timestamp);
      key = d.toISOString().substring(0, 13); // YYYY-MM-DDTHH
    } else if (interval === 'daily') {
      const d = new Date(point.timestamp);
      key = d.toISOString().substring(0, 10); // YYYY-MM-DD
    } else if (interval === 'weekly') {
      const d = new Date(point.timestamp);
      const weekStart = new Date(d.setDate(d.getDate() - d.getDay()));
      key = weekStart.toISOString().substring(0, 10);
    } else {
      // monthly
      const d = new Date(point.timestamp);
      key = d.toISOString().substring(0, 7); // YYYY-MM
    }

    if (!grouped.has(key)) {
      grouped.set(key, { prices: [], date: key });
    }
    grouped.get(key)!.prices.push(point.price);
  }

  // Calculate average for each period
  return Array.from(grouped.values())
    .map(g => ({
      date: g.date,
      price: parseFloat((g.prices.reduce((a, b) => a + b, 0) / g.prices.length).toFixed(2)),
    }))
    .sort((a, b) => a.date.localeCompare(b.date));
}

export async function syncPrices(adapter: PricingAdapter): Promise<{ count: number }> {
  let count = 0;

  try {
    const records = await adapter.fetchPrices();

    for (const record of records) {
      try {
        await prisma.priceData.upsert({
          where: {
            productCode_source_timestamp: {
              productCode: record.productCode,
              source: record.source,
              timestamp: record.timestamp,
            },
          },
          create: {
            productCode: record.productCode,
            productName: record.productName,
            price: record.price,
            prevPrice: record.prevPrice,
            currency: record.currency,
            unit: record.unit,
            source: record.source,
            isExclusive: record.isExclusive,
            timestamp: record.timestamp,
          },
          update: {
            price: record.price,
            prevPrice: record.prevPrice,
          },
        });
        count++;
      } catch (err) {
        logger.warn(`Failed to upsert price for ${record.productCode}:`, err);
      }
    }

    // Invalidate cache
    await redis.del('pricing:latest');

    // Broadcast to SSE clients
    const updated = await getLatestPrices(true);
    broadcastPriceUpdate(updated);

    return { count };
  } catch (err) {
    logger.error('Price sync error:', err);
    throw new AppError(500, 'INTERNAL_ERROR', 'Price sync failed');
  }
}

export async function manualEntry(dto: ManualEntryInput) {
  const entry = await prisma.priceData.create({
    data: {
      productCode: dto.productCode,
      productName: dto.productName,
      price: dto.price,
      prevPrice: dto.prevPrice,
      currency: dto.currency,
      unit: dto.unit,
      source: dto.source,
      isExclusive: dto.isExclusive,
      timestamp: dto.timestamp,
      productId: dto.productId,
    },
  });

  // Invalidate cache and broadcast
  await redis.del('pricing:latest');
  const updated = await getLatestPrices(true);
  broadcastPriceUpdate(updated);

  // Serialize response
  return {
    ...entry,
    price: parseFloat(entry.price.toString()),
    prevPrice: entry.prevPrice ? parseFloat(entry.prevPrice.toString()) : null,
  };
}

export async function exportCsv(isSubscriber: boolean): Promise<string> {
  const prices = await getLatestPrices(isSubscriber);

  const header = 'productCode,productName,price,currency,unit,source,timestamp\n';
  const rows = prices
    .map((p: PriceItem) => `${p.productCode},${p.productName},${p.price},${p.currency},${p.unit ?? ''},${p.source},${p.timestamp}`)
    .join('\n');

  return header + rows;
}

// ─── Price Source CRUD ───

export async function listPriceSources() {
  return prisma.priceSource.findMany({
    orderBy: { name: 'asc' },
  });
}

export async function getPriceSourceById(id: number) {
  const source = await prisma.priceSource.findUnique({ where: { id } });
  if (!source) {
    throw new AppError(404, 'NOT_FOUND', 'Price source not found');
  }
  return source;
}

export async function createPriceSource(dto: CreatePriceSourceInput) {
  // Check for duplicate name
  const existing = await prisma.priceSource.findUnique({ where: { name: dto.name } });
  if (existing) {
    throw new AppError(400, 'BAD_REQUEST', 'Price source with this name already exists');
  }

  return prisma.priceSource.create({
    data: {
      name: dto.name,
      displayName: dto.displayName,
      apiEndpoint: dto.apiEndpoint || null,
      apiKey: dto.apiKey || null,
      isActive: dto.isActive,
      syncInterval: dto.syncInterval,
    },
  });
}

export async function updatePriceSource(id: number, dto: UpdatePriceSourceInput) {
  await getPriceSourceById(id); // Ensure exists

  // Check for duplicate name if changing
  if (dto.name) {
    const existing = await prisma.priceSource.findUnique({ where: { name: dto.name } });
    if (existing && existing.id !== id) {
      throw new AppError(400, 'BAD_REQUEST', 'Price source with this name already exists');
    }
  }

  return prisma.priceSource.update({
    where: { id },
    data: {
      name: dto.name,
      displayName: dto.displayName,
      apiEndpoint: dto.apiEndpoint === '' ? null : dto.apiEndpoint,
      apiKey: dto.apiKey === '' ? null : dto.apiKey,
      isActive: dto.isActive,
      syncInterval: dto.syncInterval,
    },
  });
}

export async function deletePriceSource(id: number) {
  await getPriceSourceById(id); // Ensure exists

  return prisma.priceSource.delete({ where: { id } });
}

export async function triggerSync() {
  // Called by admin to manually trigger a sync
  // In Phase 5, only mock adapter is available
  const { mockAdapter } = await import('./adapters/mock.adapter.js');
  return syncPrices(mockAdapter);
}
