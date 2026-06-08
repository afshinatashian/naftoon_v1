import { z } from 'zod';

/**
 * Reusable pagination query schema.
 * Use in Zod validation: mySchema.merge(paginationSchema)
 */
export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  sortBy: z.string().optional(),
  order: z.enum(['asc', 'desc']).default('desc'),
});

export type PaginationQuery = z.infer<typeof paginationSchema>;

/**
 * Calculate Prisma skip/take from page/limit.
 */
export function getPaginationParams(query: PaginationQuery) {
  return {
    skip: (query.page - 1) * query.limit,
    take: query.limit,
  };
}

/**
 * Build standard paginated response metadata.
 */
export function buildPaginationMeta(total: number, query: PaginationQuery) {
  return {
    page: query.page,
    limit: query.limit,
    total,
    totalPages: Math.ceil(total / query.limit),
  };
}
