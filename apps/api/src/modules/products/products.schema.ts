import { z } from 'zod';
import { paginationSchema } from '../../shared/pagination.js';

const productCategories = ['CRUDE_OIL', 'PETROCHEMICALS', 'LUBRICANTS', 'FUELS', 'SPECIALTIES'] as const;
const sortByOptions = ['name', 'createdAt', 'sortOrder'] as const;

export const createProductSchema = z.object({
  name: z.string().min(2).max(300),
  slug: z.string().optional(),
  description: z.string().min(10),
  shortDescription: z.string().max(500).optional(),
  category: z.enum(productCategories),
  grade: z.string().max(100).optional(),
  specifications: z.record(z.unknown()).optional(),
  certifications: z.array(z.string()).default([]),
  packaging: z.record(z.unknown()).optional(),
  regionalAvailability: z.array(z.string()).default([]),
  datasheetUrl: z.string().url().optional(),
  safetyDataSheet: z.string().url().optional(),
  images: z.array(z.string().url()).default([]),
  isActive: z.coerce.boolean().default(true),
  sortOrder: z.coerce.number().int().nonnegative().default(0),
});

export const updateProductSchema = createProductSchema.partial();

export const listProductSchema = paginationSchema.extend({
  category: z.enum(productCategories).optional(),
  grade: z.string().optional(),
  certification: z.string().optional(),
  region: z.string().optional(),
  search: z.string().optional(),
  sortBy: z.enum(sortByOptions).default('sortOrder'),
  isActive: z.string().transform(v => v === 'true').pipe(z.boolean()).optional(),
});

export const compareProductsSchema = z.object({
  ids: z.string().transform(v =>
    v.split(',').map(s => parseInt(s, 10)).filter(n => !isNaN(n) && n > 0)
  ).refine(
    ids => ids.length >= 2 && ids.length <= 4,
    'Provide 2 to 4 product IDs'
  ),
});

export const productIdSchema = z.object({
  id: z.coerce.number().int().positive(),
});

export const productSlugSchema = z.object({
  slug: z.string().min(1),
});

export type CreateProductInput = z.infer<typeof createProductSchema>;
export type UpdateProductInput = z.infer<typeof updateProductSchema>;
export type ListProductParams = z.infer<typeof listProductSchema>;
