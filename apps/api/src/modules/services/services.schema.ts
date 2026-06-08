import { z } from 'zod';
import { paginationSchema } from '../../shared/pagination.js';

const serviceCategories = ['SUPPLY_CHAIN_LOGISTICS', 'TECHNICAL_CONSULTING', 'REFINING_SOLUTIONS', 'CUSTOM_FORMULATION', 'QUALITY_TESTING', 'SUSTAINABILITY'] as const;

export const createServiceSchema = z.object({
  name: z.string().min(2).max(300),
  slug: z.string().optional(),
  description: z.string().min(10),
  shortDescription: z.string().max(500).optional(),
  category: z.enum(serviceCategories),
  serviceAreas: z.record(z.unknown()).optional(),
  processFlow: z.record(z.unknown()).optional(),
  isActive: z.coerce.boolean().default(true),
  sortOrder: z.coerce.number().int().nonnegative().default(0),
});

export const updateServiceSchema = createServiceSchema.partial();

export const createCaseStudySchema = z.object({
  title: z.string().min(2).max(300),
  description: z.string().min(10),
  results: z.string().optional(),
  imageUrl: z.string().url().optional(),
  clientName: z.string().optional(),
  sortOrder: z.coerce.number().int().nonnegative().default(0),
});

export const updateCaseStudySchema = createCaseStudySchema.partial();

export const listServiceSchema = paginationSchema.extend({
  category: z.enum(serviceCategories).optional(),
  isActive: z.string().transform(v => v === 'true').pipe(z.boolean()).optional(),
});

export const serviceIdSchema = z.object({
  id: z.coerce.number().int().positive(),
});

export const caseStudyParamsSchema = z.object({
  id: z.coerce.number().int().positive(),
  csId: z.coerce.number().int().positive(),
});

export const serviceSlugSchema = z.object({
  slug: z.string().min(1),
});

export type CreateServiceInput = z.infer<typeof createServiceSchema>;
export type UpdateServiceInput = z.infer<typeof updateServiceSchema>;
export type CreateCaseStudyInput = z.infer<typeof createCaseStudySchema>;
export type UpdateCaseStudyInput = z.infer<typeof updateCaseStudySchema>;
export type ListServiceParams = z.infer<typeof listServiceSchema>;
