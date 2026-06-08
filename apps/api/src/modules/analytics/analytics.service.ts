import { Prisma } from '@prisma/client';
import { prisma } from '../../config/database.js';
import { periodToDate, periodToMonths } from './analytics.schema.js';

export interface OverviewMetrics {
  revenueIRR: number;
  revenueUSD: number;
  activeSubscriptions: number;
  openInquiries: number;
  newUsers: number;
}

export interface RevenueData {
  month: string;
  irr: number;
  usd: number;
}

export interface BreakdownItem {
  label: string;
  value: number;
}

export interface SubscriptionBreakdown {
  byPlan: BreakdownItem[];
  byStatus: BreakdownItem[];
}

export interface InquiryBreakdown {
  byType: BreakdownItem[];
  byStatus: BreakdownItem[];
}

export async function getOverview(period: string): Promise<OverviewMetrics> {
  const since = periodToDate(period);

  const [revenueIRRResult, revenueUSDResult, activeSubsResult, openInquiriesResult, newUsersResult] =
    await Promise.all([
      prisma.payment.aggregate({
        _sum: { amount: true },
        where: {
          status: 'SUCCESS',
          paidAt: { gte: since },
          currency: 'IRR',
        },
      }),
      prisma.payment.aggregate({
        _sum: { amount: true },
        where: {
          status: 'SUCCESS',
          paidAt: { gte: since },
          currency: 'USD',
        },
      }),
      prisma.subscription.count({
        where: { status: 'ACTIVE' },
      }),
      prisma.inquiry.count({
        where: { status: { in: ['NEW', 'IN_PROGRESS'] } },
      }),
      prisma.user.count({
        where: { createdAt: { gte: since } },
      }),
    ]);

  return {
    revenueIRR: parseFloat(revenueIRRResult._sum.amount?.toString() ?? '0'),
    revenueUSD: parseFloat(revenueUSDResult._sum.amount?.toString() ?? '0'),
    activeSubscriptions: activeSubsResult,
    openInquiries: openInquiriesResult,
    newUsers: newUsersResult,
  };
}

export async function getRevenue(period: string): Promise<RevenueData[]> {
  const months = periodToMonths(period);

  const rows = await prisma.$queryRaw<Array<{ month: string; currency: string; total: string }>>(
    Prisma.sql`
      SELECT
        TO_CHAR(DATE_TRUNC('month', "paidAt"), 'YYYY-MM') AS month,
        currency,
        SUM(amount)::text AS total
      FROM "Payment"
      WHERE status = 'SUCCESS'
        AND "paidAt" >= NOW() - (${months} * INTERVAL '1 month')
      GROUP BY month, currency
      ORDER BY month ASC
    `
  );

  // Pivot to { month, irr, usd } format
  const map = new Map<string, { month: string; irr: number; usd: number }>();

  rows.forEach((row) => {
    const existing = map.get(row.month) || {
      month: row.month,
      irr: 0,
      usd: 0,
    };

    if (row.currency === 'IRR') {
      existing.irr = parseFloat(row.total);
    } else if (row.currency === 'USD') {
      existing.usd = parseFloat(row.total);
    }

    map.set(row.month, existing);
  });

  return Array.from(map.values());
}

export async function getSubscriptionBreakdown(): Promise<SubscriptionBreakdown> {
  const [byPlanResult, byStatusResult] = await Promise.all([
    prisma.subscription.groupBy({
      by: ['plan'],
      _count: { _all: true },
    }),
    prisma.subscription.groupBy({
      by: ['status'],
      _count: { _all: true },
    }),
  ]);

  const byPlan: BreakdownItem[] = byPlanResult.map((item) => ({
    label: item.plan,
    value: item._count._all,
  }));

  const byStatus: BreakdownItem[] = byStatusResult.map((item) => ({
    label: item.status,
    value: item._count._all,
  }));

  return { byPlan, byStatus };
}

export async function getInquiryBreakdown(period: string): Promise<InquiryBreakdown> {
  const since = periodToDate(period);

  const [byTypeResult, byStatusResult] = await Promise.all([
    prisma.inquiry.groupBy({
      by: ['type'],
      _count: { _all: true },
      where: { createdAt: { gte: since } },
    }),
    prisma.inquiry.groupBy({
      by: ['status'],
      _count: { _all: true },
      where: { createdAt: { gte: since } },
    }),
  ]);

  const byType: BreakdownItem[] = byTypeResult.map((item) => ({
    label: item.type,
    value: item._count._all,
  }));

  const byStatus: BreakdownItem[] = byStatusResult.map((item) => ({
    label: item.status,
    value: item._count._all,
  }));

  return { byType, byStatus };
}
