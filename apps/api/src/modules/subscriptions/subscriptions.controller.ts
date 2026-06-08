import type { Request, Response, NextFunction } from 'express';
import * as subscriptionService from './subscriptions.service.js';
import type { ListSubscriptionsParams, SubscribePlanInput, SubscriptionIdParams } from './subscriptions.schema.js';

export async function getMySubscription(req: Request, res: Response, next: NextFunction) {
  try {
    const userId = req.user!.id;
    const subscription = await subscriptionService.getMySubscription(userId);
    res.json({ success: true, data: subscription });
  } catch (error) {
    next(error);
  }
}

export async function getPlans(req: Request, res: Response, next: NextFunction) {
  try {
    const plans = await subscriptionService.getPlans();
    res.json({ success: true, data: plans });
  } catch (error) {
    next(error);
  }
}

export async function subscribe(req: Request, res: Response, next: NextFunction) {
  try {
    const userId = req.user!.id;
    const input = req.body as SubscribePlanInput;
    const result = await subscriptionService.subscribe(userId, input);
    res.status(201).json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
}

export async function cancelSubscription(req: Request, res: Response, next: NextFunction) {
  try {
    const userId = req.user!.id;
    const subscription = await subscriptionService.cancelSubscription(userId);
    res.json({ success: true, data: subscription });
  } catch (error) {
    next(error);
  }
}

export async function listSubscriptions(req: Request, res: Response, next: NextFunction) {
  try {
    const params = req.query as unknown as ListSubscriptionsParams;
    const result = await subscriptionService.listSubscriptions(params);
    res.json({ success: true, ...result });
  } catch (error) {
    next(error);
  }
}

export async function getSubscriptionById(req: Request, res: Response, next: NextFunction) {
  try {
    const id = parseInt(String(req.params['id']), 10);
    if (isNaN(id)) return next(new Error('Invalid subscription ID'));
    const subscription = await subscriptionService.getSubscriptionById(id);
    res.json({ success: true, data: subscription });
  } catch (error) {
    next(error);
  }
}
