import { Request, Response, NextFunction } from 'express';
import { periodSchema } from './analytics.schema.js';
import * as analyticsService from './analytics.service.js';

export async function getOverview(req: Request, res: Response, next: NextFunction) {
  try {
    const { period } = periodSchema.parse(req.query);
    const data = await analyticsService.getOverview(period);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function getRevenue(req: Request, res: Response, next: NextFunction) {
  try {
    const { period } = periodSchema.parse(req.query);
    const data = await analyticsService.getRevenue(period);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function getSubscriptionBreakdown(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await analyticsService.getSubscriptionBreakdown();
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function getInquiryBreakdown(req: Request, res: Response, next: NextFunction) {
  try {
    const { period } = periodSchema.parse(req.query);
    const data = await analyticsService.getInquiryBreakdown(period);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}
