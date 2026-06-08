import { z } from 'zod';
import { paginationSchema } from '../../shared/pagination.js';

export const createFaqSchema = z.object({
  question: z.string().min(3, 'Question must be at least 3 characters').max(500),
  answer: z.string().min(1, 'Answer cannot be empty'),
  category: z.string().max(100).optional(),
  sortOrder: z.coerce.number().int().nonnegative().default(0),
  isActive: z.coerce.boolean().default(true),
});

export const updateFaqSchema = createFaqSchema.partial();

export const listFaqSchema = paginationSchema.extend({
  category: z.string().optional(),
  isActive: z.string().transform(v => v === 'true').pipe(z.boolean()).optional(),
});

export const faqIdSchema = z.object({
  id: z.coerce.number().int().positive(),
});

export type CreateFaqInput = z.infer<typeof createFaqSchema>;
export type UpdateFaqInput = z.infer<typeof updateFaqSchema>;
export type ListFaqParams = z.infer<typeof listFaqSchema>;
