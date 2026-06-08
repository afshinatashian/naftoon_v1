import type { Request, Response, NextFunction } from 'express';
import * as paymentService from './payments.service.js';

export async function initiatePayment(req: Request, res: Response, next: NextFunction) {
  try {
    const { subscriptionId } = req.body;
    const callbackUrl = `${process.env.FRONTEND_URL || 'http://localhost:5173'}/payment/callback`;

    const result = await paymentService.initiatePayment(subscriptionId, callbackUrl);
    res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
}

export async function verifyPayment(req: Request, res: Response, next: NextFunction) {
  try {
    const { authority } = req.body;
    const result = await paymentService.verifyPayment(authority);
    res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
}

export async function getMyPaymentHistory(req: Request, res: Response, next: NextFunction) {
  try {
    const userId = req.user!.id;
    const payments = await paymentService.getMyPaymentHistory(userId);
    res.json({ success: true, data: payments });
  } catch (error) {
    next(error);
  }
}

export async function listPayments(req: Request, res: Response, next: NextFunction) {
  try {
    const params = req.query as any;
    const result = await paymentService.listPayments(params);
    res.json({ success: true, ...result });
  } catch (error) {
    next(error);
  }
}
