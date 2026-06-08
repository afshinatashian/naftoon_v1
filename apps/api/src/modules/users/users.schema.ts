import { z } from 'zod';
import { paginationSchema } from '../../shared/pagination.js';

export const listUsersSchema = paginationSchema.extend({
  role: z.enum(['SUPER_ADMIN', 'ADMIN', 'EDITOR', 'USER']).optional(),
  search: z.string().optional(),
  isActive: z.coerce.boolean().optional(),
});

export const updateUserSchema = z.object({
  firstName: z.string().min(1).max(100).optional(),
  lastName: z.string().min(1).max(100).optional(),
  phone: z.string().max(20).optional(),
  company: z.string().max(200).optional(),
  role: z.enum(['SUPER_ADMIN', 'ADMIN', 'EDITOR', 'USER']).optional(),
  isActive: z.boolean().optional(),
});

export const userIdSchema = z.object({
  id: z.coerce.number().int().positive(),
});

export type ListUsersQuery = z.infer<typeof listUsersSchema>;
export type UpdateUserInput = z.infer<typeof updateUserSchema>;
