import { z } from 'zod';
import { paginationSchema } from '../../shared/pagination.js';

export const listInvoicesSchema = paginationSchema;
export const invoiceIdSchema = z.object({
  id: z.coerce.number().int().positive(),
});

export type ListInvoicesParams = z.infer<typeof listInvoicesSchema>;
export type InvoiceIdParams = z.infer<typeof invoiceIdSchema>;
