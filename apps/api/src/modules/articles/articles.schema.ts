import { z } from 'zod';
import { paginationSchema } from '../../shared/pagination.js';

export const createArticleSchema = z.object({
  title: z.string().min(3).max(500),
  content: z.string().min(1),
  excerpt: z.string().max(1000).optional(),
  category: z.enum([
    'CLIMATE_ENERGY',
    'SPEECHES',
    'ARTICLES',
    'PRESS_RELEASE',
    'INDUSTRY_NEWS',
  ]),
  tags: z.array(z.string().max(50)).default([]),
  coverImageId: z.number().int().positive().optional(),
  isExclusive: z.boolean().default(false),
  scheduledAt: z.coerce.date().optional(),
});

export const updateArticleSchema = createArticleSchema.partial();

export const changeStatusSchema = z.object({
  status: z.enum(['DRAFT', 'REVIEW', 'PUBLISHED', 'ARCHIVED']),
});

export const listArticlesSchema = paginationSchema.extend({
  category: z
    .enum(['CLIMATE_ENERGY', 'SPEECHES', 'ARTICLES', 'PRESS_RELEASE', 'INDUSTRY_NEWS'])
    .optional(),
  tag: z.string().optional(),
  search: z.string().optional(),
  status: z.enum(['DRAFT', 'REVIEW', 'PUBLISHED', 'ARCHIVED']).optional(),
  authorId: z.coerce.number().int().positive().optional(),
  sortBy: z.enum(['publishedAt', 'createdAt', 'viewCount', 'title']).default('publishedAt'),
});

export const articleIdSchema = z.object({
  id: z.coerce.number().int().positive(),
});

export const articleSlugSchema = z.object({
  slug: z.string().min(1),
});
