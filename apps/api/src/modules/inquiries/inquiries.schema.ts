import { z } from 'zod';
import { paginationSchema } from '../../shared/pagination.js';

export const inquiryTypeSchema = z.enum(['SALES', 'SERVICE', 'GENERAL', 'QUOTE_REQUEST']);
export const inquiryStatusSchema = z.enum(['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED']);

export const submitInquirySchema = z.object({
  type: inquiryTypeSchema,
  name: z.string().min(2).max(100),
  email: z.string().email(),
  phone: z.string().min(10).max(20),
  company: z.string().max(100).optional(),
  country: z.string().max(100).optional(),
  productName: z.string().max(200).optional(),
  serviceName: z.string().max(200).optional(),
  message: z.string().min(10).max(5000),
});

export const updateInquiryStatusSchema = z.object({
  status: inquiryStatusSchema,
  internalNote: z.string().max(2000).optional(),
});

export const assignInquirySchema = z.object({
  assigneeId: z.coerce.number(),
});

export const listInquiriesSchema = paginationSchema.extend({
  type: inquiryTypeSchema.optional(),
  status: inquiryStatusSchema.optional(),
  assigneeId: z.coerce.number().optional(),
  dateFrom: z.string().optional(),
  dateTo: z.string().optional(),
});

export const inquiryIdSchema = z.object({
  id: z.string().transform(Number),
});

export type SubmitInquiryInput = z.infer<typeof submitInquirySchema>;
export type UpdateInquiryStatusInput = z.infer<typeof updateInquiryStatusSchema>;
export type AssignInquiryInput = z.infer<typeof assignInquirySchema>;
export type ListInquiriesParams = z.infer<typeof listInquiriesSchema>;
export type InquiryIdParams = z.infer<typeof inquiryIdSchema>;
