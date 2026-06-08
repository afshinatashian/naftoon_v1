import type { SubscriptionPlanInfo } from '../types/subscription.types.js';

export const SUBSCRIPTION_PLANS: SubscriptionPlanInfo[] = [
  {
    plan: 'MONTHLY',
    name: 'Monthly',
    description: 'Access to all pricing data and exclusive content for 30 days',
    priceIRR: 2_500_000,
    priceUSD: 49,
    durationDays: 30,
    features: [
      'Full pricing dashboard access',
      'Historical price data',
      'Exclusive articles',
      'Price alerts',
      'CSV export',
    ],
  },
  {
    plan: 'YEARLY',
    name: 'Yearly',
    description: 'Best value — 12 months of full access with 2 months free',
    priceIRR: 25_000_000,
    priceUSD: 490,
    durationDays: 365,
    features: [
      'Everything in Monthly',
      '2 months free',
      'Priority support',
      'API access',
    ],
  },
  {
    plan: 'ENTERPRISE',
    name: 'Enterprise',
    description: 'Custom plan for large organizations with dedicated support',
    priceIRR: 0, // Custom pricing
    priceUSD: 0,
    durationDays: 365,
    features: [
      'Everything in Yearly',
      'Dedicated account manager',
      'Custom integrations',
      'SLA guarantee',
      'Multiple user seats',
    ],
  },
];
