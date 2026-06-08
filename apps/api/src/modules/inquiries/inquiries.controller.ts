import type { Request, Response, NextFunction } from 'express';
import * as inquiryService from './inquiries.service.js';
import type { SubmitInquiryInput, ListInquiriesParams, UpdateInquiryStatusInput, AssignInquiryInput } from './inquiries.schema.js';

export async function submitInquiry(req: Request, res: Response, next: NextFunction) {
  try {
    const input = req.body as SubmitInquiryInput;
    const inquiry = await inquiryService.submitInquiry(input);
    res.status(201).json({ success: true, data: inquiry });
  } catch (error) {
    next(error);
  }
}

export async function listInquiries(req: Request, res: Response, next: NextFunction) {
  try {
    const params = req.query as unknown as ListInquiriesParams;
    const result = await inquiryService.listInquiries(params);
    res.json({ success: true, ...result });
  } catch (error) {
    next(error);
  }
}

export async function getInquiryById(req: Request, res: Response, next: NextFunction) {
  try {
    const id = parseInt(String(req.params['id']), 10);
    if (isNaN(id)) return next(new Error('Invalid inquiry ID'));
    const inquiry = await inquiryService.getInquiryById(id);
    res.json({ success: true, data: inquiry });
  } catch (error) {
    next(error);
  }
}

export async function updateInquiryStatus(req: Request, res: Response, next: NextFunction) {
  try {
    const id = parseInt(String(req.params['id']), 10);
    if (isNaN(id)) return next(new Error('Invalid inquiry ID'));
    const input = req.body as UpdateInquiryStatusInput;
    const inquiry = await inquiryService.updateInquiryStatus(id, input);
    res.json({ success: true, data: inquiry });
  } catch (error) {
    next(error);
  }
}

export async function assignInquiry(req: Request, res: Response, next: NextFunction) {
  try {
    const id = parseInt(String(req.params['id']), 10);
    if (isNaN(id)) return next(new Error('Invalid inquiry ID'));
    const input = req.body as AssignInquiryInput;
    const inquiry = await inquiryService.assignInquiry(id, input);
    res.json({ success: true, data: inquiry });
  } catch (error) {
    next(error);
  }
}
