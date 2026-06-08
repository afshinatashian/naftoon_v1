import { z } from 'zod';
import { paginationSchema } from '../../shared/pagination.js';

export const subscribePlanSchema = z.object({
  plan: z.enum(['MONTHLY', 'YEARLY', 'ENTERPRISE']),
});

export const cancelSubscriptionSchema = z.object({});

export const listSubscriptionsSchema = paginationSchema.extend({
  status: z.enum(['ACTIVE', 'EXPIRED', 'CANCELLED', 'PENDING']).optional(),
  userId: z.string().transform(Number).optional(),
});

export const subscriptionIdSchema = z.object({
  id: z.string().transform(Number),
});

export type SubscribePlanInput = z.infer<typeof subscribePlanSchema>;
export type ListSubscriptionsParams = z.infer<typeof listSubscriptionsSchema>;
export type SubscriptionIdParams = z.infer<typeof subscriptionIdSchema>;
