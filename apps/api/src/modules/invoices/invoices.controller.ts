import { Request, Response, NextFunction } from 'express';
import { listInvoicesSchema, invoiceIdSchema } from './invoices.schema.js';
import * as invoicesService from './invoices.service.js';

export async function getMyInvoices(req: Request, res: Response, next: NextFunction) {
  try {
    const userId = req.user!.id;
    const data = await invoicesService.getMyInvoices(userId);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function getInvoice(req: Request, res: Response, next: NextFunction) {
  try {
    const paymentId = invoiceIdSchema.parse({ id: req.params.id }).id;
    const userId = req.user!.id;
    const isAdmin = ['ADMIN', 'SUPER_ADMIN'].includes(req.user!.role);
    const data = await invoicesService.getInvoiceById(paymentId, userId, isAdmin);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function listAllInvoices(req: Request, res: Response, next: NextFunction) {
  try {
    const params = listInvoicesSchema.parse(req.query);
    const result = await invoicesService.listAllInvoices(params);
    res.json({ success: true, data: result.data, meta: result.meta });
  } catch (error) {
    next(error);
  }
}
