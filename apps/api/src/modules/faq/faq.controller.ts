import { Request, Response, NextFunction } from 'express';
import * as faqService from './faq.service.js';

export async function listFaq(req: Request, res: Response, next: NextFunction) {
  try {
    const isAdmin = req.user ? ['SUPER_ADMIN', 'ADMIN'].includes(req.user.role) : false;
    const result = await faqService.listFaq(req.query as any, isAdmin);
    res.json({ success: true, data: result.data, meta: result.meta });
  } catch (err) {
    next(err);
  }
}

export async function getFaq(req: Request, res: Response, next: NextFunction) {
  try {
    const faq = await faqService.getFaqById(Number(req.params['id']));
    res.json({ success: true, data: faq });
  } catch (err) {
    next(err);
  }
}

export async function createFaq(req: Request, res: Response, next: NextFunction) {
  try {
    const faq = await faqService.createFaq(req.body);
    res.status(201).json({ success: true, data: faq });
  } catch (err) {
    next(err);
  }
}

export async function updateFaq(req: Request, res: Response, next: NextFunction) {
  try {
    const faq = await faqService.updateFaq(Number(req.params['id']), req.body);
    res.json({ success: true, data: faq });
  } catch (err) {
    next(err);
  }
}

export async function deleteFaq(req: Request, res: Response, next: NextFunction) {
  try {
    const faq = await faqService.deleteFaq(Number(req.params['id']));
    res.json({ success: true, data: faq });
  } catch (err) {
    next(err);
  }
}
