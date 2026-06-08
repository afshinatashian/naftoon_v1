import { z } from 'zod';
import { paginationSchema } from '../../shared/pagination.js';

export const createLocationSchema = z.object({
  name: z.string().min(2).max(200),
  address: z.string().min(2),
  city: z.string().min(2).max(100),
  country: z.string().min(2).max(100),
  latitude: z.coerce.number().min(-90).max(90).optional(),
  longitude: z.coerce.number().min(-180).max(180).optional(),
  phone: z.string().optional(),
  email: z.string().email().optional(),
  isHQ: z.coerce.boolean().default(false),
  isActive: z.coerce.boolean().default(true),
  sortOrder: z.coerce.number().int().nonnegative().default(0),
});

export const updateLocationSchema = createLocationSchema.partial();

export const listLocationSchema = paginationSchema.extend({
  isActive: z.string().transform(v => v === 'true').pipe(z.boolean()).optional(),
});

export const locationIdSchema = z.object({
  id: z.coerce.number().int().positive(),
});

export type CreateLocationInput = z.infer<typeof createLocationSchema>;
export type UpdateLocationInput = z.infer<typeof updateLocationSchema>;
export type ListLocationParams = z.infer<typeof listLocationSchema>;
