import { z } from 'zod';

export const periodSchema = z.object({
  period: z.enum(['7d', '30d', '90d', '12m']).default('30d'),
});

export type PeriodParams = z.infer<typeof periodSchema>;

export function periodToDate(period: string): Date {
  const now = new Date();
  const date = new Date(now);

  switch (period) {
    case '7d':
      date.setDate(date.getDate() - 7);
      break;
    case '30d':
      date.setDate(date.getDate() - 30);
      break;
    case '90d':
      date.setDate(date.getDate() - 90);
      break;
    case '12m':
      date.setMonth(date.getMonth() - 12);
      break;
    default:
      date.setDate(date.getDate() - 30);
  }

  return date;
}

export function periodToMonths(period: string): number {
  switch (period) {
    case '7d':
      return 1;
    case '30d':
      return 1;
    case '90d':
      return 3;
    case '12m':
      return 12;
    default:
      return 1;
  }
}
