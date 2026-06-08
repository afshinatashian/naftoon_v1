export type SubscriptionPlan = 'MONTHLY' | 'YEARLY' | 'ENTERPRISE';
export type SubscriptionStatus = 'ACTIVE' | 'EXPIRED' | 'CANCELLED' | 'PENDING';
export type PaymentGateway = 'ZARINPAL' | 'STRIPE';

export interface SubscriptionPlanInfo {
  plan: SubscriptionPlan;
  name: string;
  description: string;
  priceIRR: number;
  priceUSD: number;
  durationDays: number;
  features: string[];
}

export interface UserSubscription {
  id: number;
  plan: SubscriptionPlan;
  status: SubscriptionStatus;
  startDate: string;
  endDate: string;
  autoRenew: boolean;
}
