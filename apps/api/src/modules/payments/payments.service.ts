import { prisma } from '../../config/database.js';
import { AppError, Errors } from '../../middleware/error.middleware.js';
import { mockGateway } from './gateways/mock.gateway.js';
import * as subscriptionService from '../subscriptions/subscriptions.service.js';
import type { PaymentGatewayInterface } from './gateways/payment.gateway.js';

interface PaymentData {
  id: number;
  subscriptionId: number;
  amount: number;
  currency: string;
  gateway: string;
  transactionId: string | null;
  authority: string | null;
  status: string;
  paidAt: Date | null;
  metadata: any;
  createdAt: Date;
}

function selectGateway(currency: string): PaymentGatewayInterface {
  // For now, always use mock gateway
  // In production, you would select ZarinPal for IRR, Stripe for USD, etc.
  return mockGateway;
}

export async function initiatePayment(
  subscriptionId: number,
  callbackUrl: string
): Promise<{ paymentId: number; redirectUrl: string }> {
  const subscription = await prisma.subscription.findUnique({
    where: { id: subscriptionId },
  });

  if (!subscription) {
    throw Errors.notFound('Subscription not found');
  }

  // Find the pending payment created during subscribe()
  const existingPayment = await prisma.payment.findFirst({
    where: { subscriptionId, status: 'PENDING' },
    orderBy: { createdAt: 'desc' },
  });

  if (!existingPayment) {
    throw Errors.notFound('No pending payment found for this subscription');
  }

  const amount = parseFloat(existingPayment.amount.toString());
  const currency = existingPayment.currency;

  const gateway = selectGateway(currency);
  const gatewayResult = await gateway.initiate(amount, currency, `Naftoon Subscription - ${subscription.plan}`, callbackUrl);

  const updatedPayment = await prisma.payment.update({
    where: { id: existingPayment.id },
    data: {
      transactionId: gatewayResult.transactionId,
      authority: gatewayResult.authority,
      gateway: 'ZARINPAL',
    },
  });

  return {
    paymentId: updatedPayment.id,
    redirectUrl: gatewayResult.redirectUrl,
  };
}

export async function verifyPayment(authority: string): Promise<{ success: boolean; subscription: any }> {
  // Find payment by authority
  const payment = await prisma.payment.findFirst({
    where: { authority },
  });

  if (!payment) {
    throw Errors.notFound('Payment not found');
  }

  if (payment.status !== 'PENDING') {
    throw new AppError(400, 'PAYMENT_ALREADY_PROCESSED', 'Payment has already been processed');
  }

  // Get the gateway and verify
  const gateway = selectGateway(payment.currency);
  const verifyResult = await gateway.verify(authority, parseFloat(payment.amount.toString()));

  if (!verifyResult.success) {
    // Update payment to FAILED
    await prisma.payment.update({
      where: { id: payment.id },
      data: {
        status: 'FAILED',
        metadata: { verifyError: 'Payment verification failed' },
      },
    });
    throw new AppError(400, 'PAYMENT_VERIFICATION_FAILED', 'Payment verification failed');
  }

  // Mark payment as SUCCESS
  const updatedPayment = await prisma.payment.update({
    where: { id: payment.id },
    data: {
      status: 'SUCCESS',
      paidAt: new Date(),
      transactionId: verifyResult.refId,
      metadata: { refId: verifyResult.refId },
    },
  });

  // Activate subscription
  const subscription = await subscriptionService.activateSubscription(payment.subscriptionId);

  return {
    success: true,
    subscription,
  };
}

export async function getMyPaymentHistory(userId: number): Promise<PaymentData[]> {
  const payments = await prisma.payment.findMany({
    where: {
      subscription: {
        userId,
      },
    },
    orderBy: { createdAt: 'desc' },
  });

  return payments.map((p: any) => ({
    ...p,
    amount: parseFloat(p.amount.toString()),
  }));
}

export async function getPaymentById(id: number): Promise<PaymentData> {
  const payment = await prisma.payment.findUnique({
    where: { id },
  });

  if (!payment) {
    throw Errors.notFound('Payment not found');
  }

  return {
    ...payment,
    amount: parseFloat((payment as any).amount.toString()),
  } as PaymentData;
}

export async function listPayments(params: any): Promise<{ data: PaymentData[]; meta: any }> {
  const { page = 1, limit = 25 } = params;
  const skip = (page - 1) * limit;

  const [payments, total] = await Promise.all([
    prisma.payment.findMany({
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
    }),
    prisma.payment.count(),
  ]);

  const mappedPayments = payments.map((p: any) => ({
    ...p,
    amount: parseFloat(p.amount.toString()),
  }));

  return {
    data: mappedPayments,
    meta: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}
