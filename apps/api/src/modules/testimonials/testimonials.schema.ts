import { z } from 'zod';
import { paginationSchema } from '../../shared/pagination.js';

export const createTestimonialSchema = z.object({
  serviceId: z.coerce.number().int().positive().optional(),
  clientName: z.string().min(2).max(200),
  clientTitle: z.string().max(200).optional(),
  company: z.string().max(200).optional(),
  content: z.string().min(10).max(2000),
  rating: z.coerce.number().int().min(1).max(5).optional(),
  imageUrl: z.string().url().optional(),
  isActive: z.coerce.boolean().default(true),
  sortOrder: z.coerce.number().int().nonnegative().default(0),
});

export const updateTestimonialSchema = createTestimonialSchema.partial();

export const listTestimonialSchema = paginationSchema.extend({
  serviceId: z.coerce.number().int().positive().optional(),
  isActive: z.string().transform(v => v === 'true').pipe(z.boolean()).optional(),
});

export const testimonialIdSchema = z.object({
  id: z.coerce.number().int().positive(),
});

export type CreateTestimonialInput = z.infer<typeof createTestimonialSchema>;
export type UpdateTestimonialInput = z.infer<typeof updateTestimonialSchema>;
export type ListTestimonialParams = z.infer<typeof listTestimonialSchema>;
