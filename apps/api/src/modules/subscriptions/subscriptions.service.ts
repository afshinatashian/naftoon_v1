import { prisma } from '../../config/database.js';
import { redis } from '../../config/redis.js';
import { AppError, Errors } from '../../middleware/error.middleware.js';
import { getPaginationParams, buildPaginationMeta } from '../../shared/pagination.js';
import type { ListSubscriptionsParams, SubscribePlanInput } from './subscriptions.schema.js';

interface Plan {
  id: string;
  name: string;
  priceIRR: number;
  priceUSD: number;
  durationDays: number;
  features: string[];
}

interface SubscriptionData {
  id: number;
  userId: number;
  plan: string;
  status: string;
  startDate: Date;
  endDate: Date;
  autoRenew: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export async function getPlans(): Promise<Plan[]> {
  const cacheKey = 'subscriptions:plans';
  const cached = await redis.get(cacheKey);
  if (cached) return JSON.parse(cached);

  // Read plan prices from SiteSettings
  const settings = await prisma.siteSetting.findMany({
    where: {
      key: {
        in: [
          'plan_monthly_irr',
          'plan_monthly_usd',
          'plan_yearly_irr',
          'plan_yearly_usd',
          'plan_enterprise_irr',
          'plan_enterprise_usd',
        ],
      },
    },
  });

  const settingsMap = new Map<string, number>();
  settings.forEach((s: any) => {
    const val = typeof s.value === 'number' ? s.value : (s.value as unknown as { value?: number })?.value ?? 0;
    settingsMap.set(s.key, val);
  });

  const plans: Plan[] = [
    {
      id: 'MONTHLY',
      name: 'Monthly Plan',
      priceIRR: settingsMap.get('plan_monthly_irr') || 500000,
      priceUSD: settingsMap.get('plan_monthly_usd') || 15,
      durationDays: 30,
      features: [
        'Access to pricing dashboard',
        'Real-time price updates',
        'Historical pricing data',
        'CSV export',
        'Priority support',
      ],
    },
    {
      id: 'YEARLY',
      name: 'Yearly Plan',
      priceIRR: settingsMap.get('plan_yearly_irr') || 5000000,
      priceUSD: settingsMap.get('plan_yearly_usd') || 150,
      durationDays: 365,
      features: [
        'All Monthly features',
        'Custom reports',
        'API access (beta)',
        'Dedicated account manager',
        '20% discount vs monthly',
      ],
    },
    {
      id: 'ENTERPRISE',
      name: 'Enterprise Plan',
      priceIRR: settingsMap.get('plan_enterprise_irr') || 20000000,
      priceUSD: settingsMap.get('plan_enterprise_usd') || 600,
      durationDays: 365,
      features: [
        'All Yearly features',
        'White-label dashboard',
        'Custom integrations',
        'SLA guarantee',
        'Unlimited API calls',
        'Custom pricing',
      ],
    },
  ];

  await redis.setex(cacheKey, 3600, JSON.stringify(plans)); // 1 hour
  return plans;
}

export async function getMySubscription(userId: number): Promise<(SubscriptionData & { plan?: { name: string; durationDays: number } }) | null> {
  const subscription = await prisma.subscription.findUnique({
    where: { userId },
  });

  if (!subscription) return null;

  // Enrich with plan metadata
  const plans = await getPlans();
  const planData = plans.find((p) => p.id === subscription.plan);

  return {
    ...subscription,
    plan: planData ? ({ name: planData.name, durationDays: planData.durationDays } as any) : undefined,
  };
}

export async function subscribe(
  userId: number,
  input: SubscribePlanInput
): Promise<{ subscriptionId: number; paymentId: number; redirectUrl: string }> {
  // Check if user already has an active subscription
  const existing = await prisma.subscription.findUnique({
    where: { userId },
  });

  if (existing && existing.status === 'ACTIVE') {
    throw new AppError(409, 'ALREADY_SUBSCRIBED', 'User already has an active subscription');
  }

  // Get plan details
  const plans = await getPlans();
  const plan = plans.find((p) => p.id === input.plan);
  if (!plan) {
    throw Errors.badRequest('Invalid subscription plan');
  }

  // Create subscription (PENDING)
  const now = new Date();
  const endDate = new Date(now.getTime() + plan.durationDays * 24 * 60 * 60 * 1000);

  const subscription = await prisma.subscription.upsert({
    where: { userId },
    update: {
      plan: input.plan as any,
      status: 'PENDING',
      startDate: now,
      endDate,
      autoRenew: false,
    },
    create: {
      userId,
      plan: input.plan as any,
      status: 'PENDING',
      startDate: now,
      endDate,
      autoRenew: false,
    },
  });

  // Create payment record
  const payment = await prisma.payment.create({
    data: {
      subscriptionId: subscription.id,
      amount: plan.priceUSD, // Always store in USD in DB, frontend handles currency
      currency: 'USD',
      gateway: 'ZARINPAL', // Default; will be overridden by mock
      status: 'PENDING',
    },
  });

  // Will be set by payment gateway
  // For now, return mock redirect (payment service will handle this properly)
  const redirectUrl = `/payment?authority=mock_${payment.id}`;

  return {
    subscriptionId: subscription.id,
    paymentId: payment.id,
    redirectUrl,
  };
}

export async function activateSubscription(subscriptionId: number): Promise<SubscriptionData> {
  const subscription = await prisma.subscription.update({
    where: { id: subscriptionId },
    data: {
      status: 'ACTIVE',
    },
  });

  // Invalidate cache
  const userId = subscription.userId;
  await redis.del(`subscriptions:${userId}`);

  return subscription;
}

export async function cancelSubscription(userId: number): Promise<SubscriptionData> {
  const subscription = await prisma.subscription.findUnique({
    where: { userId },
  });

  if (!subscription) {
    throw Errors.notFound('Subscription not found');
  }

  const updated = await prisma.subscription.update({
    where: { id: subscription.id },
    data: {
      status: 'CANCELLED',
    },
  });

  // Invalidate cache
  await redis.del(`subscriptions:${userId}`);

  return updated;
}

export async function listSubscriptions(params: ListSubscriptionsParams): Promise<{ data: SubscriptionData[]; meta: any }> {
  const page = params.page || 1;
  const limit = params.limit || 25;
  const ALLOWED_SORT = new Set(['id', 'createdAt', 'updatedAt', 'status', 'userId', 'plan', 'endDate', 'startDate']);
  const rawSortBy = (params as any).sortBy;
  const sortBy = rawSortBy && ALLOWED_SORT.has(rawSortBy) ? rawSortBy : 'createdAt';
  const order = (params as any).order || 'desc';

  const where: any = {};
  if (params.status) where.status = params.status;
  if (params.userId) where.userId = params.userId;

  const [subscriptions, total] = await Promise.all([
    prisma.subscription.findMany({
      where,
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { [sortBy]: order.toLowerCase() },
    }),
    prisma.subscription.count({ where }),
  ]);

  return {
    data: subscriptions,
    meta: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}

export async function getSubscriptionById(id: number): Promise<SubscriptionData> {
  const subscription = await prisma.subscription.findUnique({
    where: { id },
  });

  if (!subscription) {
    throw Errors.notFound('Subscription not found');
  }

  return subscription;
}

export async function expireOverdueSubscriptions(): Promise<number> {
  const now = new Date();
  const result = await prisma.subscription.updateMany({
    where: {
      endDate: { lt: now },
      status: 'ACTIVE',
    },
    data: {
      status: 'EXPIRED',
    },
  });

  return result.count;
}
