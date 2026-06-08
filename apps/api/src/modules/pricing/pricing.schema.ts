import { z } from 'zod';
import { paginationSchema } from '../../shared/pagination.js';

/**
 * Pricing module Zod schemas.
 * Handles validation for pricing list, history, manual entry, and price source management.
 */

// ─── List/Query Schemas ───

export const listPricingSchema = paginationSchema.extend({
  currency: z.enum(['USD', 'EUR', 'IRR']).default('USD').optional(),
  source: z.string().optional(),
  isExclusive: z.string().transform(v => v === 'true').pipe(z.boolean()).optional(),
});

export const getPriceHistorySchema = z.object({
  productCode: z.string().min(1, 'Product code is required'),
  from: z.coerce.date(),
  to: z.coerce.date(),
  interval: z.enum(['hourly', 'daily', 'weekly', 'monthly']).default('daily'),
});

// ─── Create/Update Schemas ───

export const manualEntrySchema = z.object({
  productId: z.coerce.number().int().positive().optional(),
  productCode: z.string().min(1, 'Product code is required'),
  productName: z.string().min(1, 'Product name is required'),
  price: z.coerce.number().positive('Price must be positive'),
  prevPrice: z.coerce.number().positive('Previous price must be positive').optional(),
  currency: z.enum(['USD', 'EUR', 'IRR']).default('USD'),
  unit: z.string().optional(),
  source: z.string().min(1, 'Source is required'),
  isExclusive: z.boolean().default(false),
  timestamp: z.coerce.date().default(() => new Date()),
});

export const createPriceSourceSchema = z.object({
  name: z.string().min(1, 'Name is required').max(100),
  displayName: z.string().min(1, 'Display name is required').max(200),
  apiEndpoint: z.string().url().optional().or(z.literal('')),
  apiKey: z.string().optional().or(z.literal('')),
  isActive: z.boolean().default(true),
  syncInterval: z.coerce.number().int().min(30).default(300),
});

export const updatePriceSourceSchema = createPriceSourceSchema.partial();

// ─── ID/Param Schemas ───

export const priceSourceIdSchema = z.object({
  id: z.coerce.number().int().positive('ID must be a positive integer'),
});

export const productCodeParamSchema = z.object({
  productCode: z.string().min(1, 'Product code is required'),
});

// ─── Type Exports ───

export type ListPricingParams = z.infer<typeof listPricingSchema>;
export type GetPriceHistoryInput = z.infer<typeof getPriceHistorySchema>;
export type ManualEntryInput = z.infer<typeof manualEntrySchema>;
export type CreatePriceSourceInput = z.infer<typeof createPriceSourceSchema>;
export type UpdatePriceSourceInput = z.infer<typeof updatePriceSourceSchema>;
