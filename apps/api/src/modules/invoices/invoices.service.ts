import { prisma } from '../../config/database.js';
import { Errors } from '../../middleware/error.middleware.js';
import { getPaginationParams, buildPaginationMeta } from '../../shared/pagination.js';
import type { ListInvoicesParams } from './invoices.schema.js';

export interface InvoiceCustomer {
  id: number;
  firstName: string | null;
  lastName: string | null;
  email: string;
  company: string | null;
}

export interface InvoiceLineItem {
  description: string;
  period: string;
  quantity: number;
  unitPrice: number;
  total: number;
  currency: string;
}

export interface InvoicePayment {
  id: number;
  gateway: string;
  transactionId: string | null;
  paidAt: string;
}

export interface InvoiceIssuer {
  name: string;
  address: string;
  email: string;
  website: string;
}

export interface Invoice {
  invoiceNumber: string;
  issuedAt: string;
  dueAt: string;
  status: 'PAID';
  customer: InvoiceCustomer;
  items: InvoiceLineItem[];
  subtotal: number;
  tax: number;
  total: number;
  currency: string;
  payment: InvoicePayment;
  issuer: InvoiceIssuer;
}

export interface InvoiceListItem {
  id: number;
  invoiceNumber: string;
  issuedAt: string;
  amount: number;
  currency: string;
  status: string;
  customer: string;
}

const ISSUER: InvoiceIssuer = {
  name: 'Naftoon',
  address: 'Tehran, Iran',
  email: process.env.ADMIN_EMAIL || 'admin@naftoon.com',
  website: process.env.COMPANY_WEBSITE || 'https://naftoon.com',
};

function padPaymentId(id: number): string {
  return `INV-${String(id).padStart(6, '0')}`;
}

function formatDateRange(startDate: Date, endDate: Date): string {
  const start = startDate.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
  const end = endDate.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
  return `${start} – ${end}`;
}

export async function getMyInvoices(userId: number): Promise<InvoiceListItem[]> {
  const payments = await prisma.payment.findMany({
    where: {
      status: 'SUCCESS',
      subscription: { userId },
    },
    include: {
      subscription: {
        include: {
          user: true,
        },
      },
    },
    orderBy: { paidAt: 'desc' },
  });

  return payments.map((payment) => ({
    id: payment.id,
    invoiceNumber: padPaymentId(payment.id),
    issuedAt: payment.paidAt!.toISOString(),
    amount: parseFloat(payment.amount.toString()),
    currency: payment.currency,
    status: 'PAID',
    customer: `${payment.subscription.user.firstName || ''} ${payment.subscription.user.lastName || ''}`.trim() || payment.subscription.user.email,
  }));
}

export async function getInvoiceById(
  paymentId: number,
  userId: number,
  isAdmin: boolean
): Promise<Invoice> {
  const payment = await prisma.payment.findUnique({
    where: { id: paymentId },
    include: {
      subscription: {
        include: {
          user: true,
        },
      },
    },
  });

  if (!payment) {
    throw Errors.notFound('Invoice not found');
  }

  if (payment.status !== 'SUCCESS') {
    throw Errors.notFound('Invoice not found');
  }

  // Check ownership or admin role
  if (!isAdmin && payment.subscription.userId !== userId) {
    throw Errors.forbidden('You do not have access to this invoice');
  }

  const user = payment.subscription.user;
  const paidAt = payment.paidAt!;
  const amount = parseFloat(payment.amount.toString());

  // Determine subscription period
  const { subscription } = payment;
  let periodStart = subscription.startDate;
  let periodEnd = subscription.endDate;

  // If the subscription hasn't started yet, use payment date as reference
  if (periodStart > paidAt) {
    periodStart = paidAt;
    periodEnd = new Date(paidAt);
    if (subscription.plan === 'MONTHLY') {
      periodEnd.setMonth(periodEnd.getMonth() + 1);
    } else if (subscription.plan === 'YEARLY') {
      periodEnd.setFullYear(periodEnd.getFullYear() + 1);
    } else if (subscription.plan === 'ENTERPRISE') {
      periodEnd.setMonth(periodEnd.getMonth() + 3);
    }
  }

  const invoiceNumber = padPaymentId(payment.id);

  const invoice: Invoice = {
    invoiceNumber,
    issuedAt: paidAt.toISOString(),
    dueAt: paidAt.toISOString(), // Already paid
    status: 'PAID',
    customer: {
      id: user.id,
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      company: user.company || null,
    },
    items: [
      {
        description: `Naftoon Subscription — ${subscription.plan} Plan`,
        period: formatDateRange(periodStart, periodEnd),
        quantity: 1,
        unitPrice: amount,
        total: amount,
        currency: payment.currency,
      },
    ],
    subtotal: amount,
    tax: 0,
    total: amount,
    currency: payment.currency,
    payment: {
      id: payment.id,
      gateway: payment.gateway,
      transactionId: payment.transactionId,
      paidAt: paidAt.toISOString(),
    },
    issuer: ISSUER,
  };

  return invoice;
}

export async function listAllInvoices(
  params: ListInvoicesParams
): Promise<{ data: InvoiceListItem[]; meta: any }> {
  const page = params.page || 1;
  const limit = params.limit || 25;
  const ALLOWED_SORT = new Set(['id', 'paidAt', 'createdAt', 'amount', 'currency']);
  const rawSortBy = params.sortBy;
  const sortBy = rawSortBy && ALLOWED_SORT.has(rawSortBy) ? rawSortBy : 'paidAt';
  const order = params.order || 'desc';

  const { skip, take } = getPaginationParams({ page, limit, sortBy, order });

  const [payments, total] = await Promise.all([
    prisma.payment.findMany({
      where: { status: 'SUCCESS' },
      include: {
        subscription: {
          include: {
            user: true,
          },
        },
      },
      orderBy: { [sortBy]: order.toLowerCase() },
      skip,
      take,
    }),
    prisma.payment.count({
      where: { status: 'SUCCESS' },
    }),
  ]);

  const data: InvoiceListItem[] = payments.map((payment) => ({
    id: payment.id,
    invoiceNumber: padPaymentId(payment.id),
    issuedAt: payment.paidAt!.toISOString(),
    amount: parseFloat(payment.amount.toString()),
    currency: payment.currency,
    status: 'PAID',
    customer: `${payment.subscription.user.firstName || ''} ${payment.subscription.user.lastName || ''}`.trim() || payment.subscription.user.email,
  }));

  const meta = buildPaginationMeta(total, { page, limit, sortBy, order });

  return { data, meta };
}
