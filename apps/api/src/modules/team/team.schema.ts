import { z } from 'zod';
import { paginationSchema } from '../../shared/pagination.js';

export const createTeamMemberSchema = z.object({
  name: z.string().min(2).max(200),
  title: z.string().min(2).max(200),
  bio: z.string().max(1000).optional(),
  imageUrl: z.string().url().optional(),
  email: z.string().email().optional(),
  linkedIn: z.string().url().optional(),
  sortOrder: z.coerce.number().int().nonnegative().default(0),
  isActive: z.coerce.boolean().default(true),
});

export const updateTeamMemberSchema = createTeamMemberSchema.partial();

export const listTeamSchema = paginationSchema.extend({
  isActive: z.string().transform(v => v === 'true').pipe(z.boolean()).optional(),
});

export const teamMemberIdSchema = z.object({
  id: z.coerce.number().int().positive(),
});

export type CreateTeamMemberInput = z.infer<typeof createTeamMemberSchema>;
export type UpdateTeamMemberInput = z.infer<typeof updateTeamMemberSchema>;
export type ListTeamParams = z.infer<typeof listTeamSchema>;
