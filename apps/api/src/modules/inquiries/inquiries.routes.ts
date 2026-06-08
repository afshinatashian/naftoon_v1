import { Router } from 'express';
import { authenticate, optionalAuth } from '../../middleware/auth.middleware.js';
import { requireMinRole } from '../../middleware/rbac.middleware.js';
import { validate } from '../../middleware/validate.middleware.js';
import { generalLimiter } from '../../middleware/rateLimit.middleware.js';
import * as controller from './inquiries.controller.js';
import {
  submitInquirySchema,
  updateInquiryStatusSchema,
  assignInquirySchema,
  listInquiriesSchema,
  inquiryIdSchema,
} from './inquiries.schema.js';

const router = Router();

/**
 * @openapi
 * /inquiries:
 *   post:
 *     tags: [Inquiries]
 *     summary: Submit a contact inquiry
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name, email, subject, message]
 *             properties:
 *               name: { type: string }
 *               email: { type: string, format: email }
 *               subject: { type: string }
 *               message: { type: string }
 *               type: { type: string, enum: [GENERAL, PRODUCT_INQUIRY, SERVICE_REQUEST] }
 *               productId: { type: string, format: uuid }
 *               serviceId: { type: string, format: uuid }
 *     responses:
 *       201:
 *         description: Inquiry submitted successfully
 *       400:
 *         description: Validation error
 *       429:
 *         description: Rate limit exceeded
 */
router.post(
  '/',
  generalLimiter,
  validate(submitInquirySchema),
  controller.submitInquiry
);

/**
 * @openapi
 * /inquiries:
 *   get:
 *     tags: [Inquiries]
 *     summary: Admin - List all inquiries
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - name: page
 *         in: query
 *         schema: { type: integer, default: 1 }
 *       - name: limit
 *         in: query
 *         schema: { type: integer, default: 10 }
 *       - name: status
 *         in: query
 *         schema: { type: string, enum: [NEW, IN_PROGRESS, CLOSED] }
 *     responses:
 *       200:
 *         description: Paginated inquiries list
 *       403:
 *         description: Insufficient permissions
 */
router.get('/', authenticate, requireMinRole('ADMIN'), validate(listInquiriesSchema, 'query'), controller.listInquiries);

/**
 * @openapi
 * /inquiries/{id}:
 *   get:
 *     tags: [Inquiries]
 *     summary: Admin - Get inquiry details
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - name: id
 *         in: path
 *         required: true
 *         schema: { type: string, format: uuid }
 *     responses:
 *       200:
 *         description: Inquiry details
 *       404:
 *         description: Inquiry not found
 */
router.get('/:id', authenticate, requireMinRole('ADMIN'), validate(inquiryIdSchema, 'params'), controller.getInquiryById);

/**
 * @openapi
 * /inquiries/{id}/status:
 *   patch:
 *     tags: [Inquiries]
 *     summary: Admin - Update inquiry status
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - name: id
 *         in: path
 *         required: true
 *         schema: { type: string, format: uuid }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [status]
 *             properties:
 *               status: { type: string, enum: [NEW, IN_PROGRESS, CLOSED] }
 *     responses:
 *       200:
 *         description: Inquiry status updated
 *       404:
 *         description: Inquiry not found
 */
router.patch(
  '/:id/status',
  authenticate,
  requireMinRole('ADMIN'),
  validate(inquiryIdSchema, 'params'),
  validate(updateInquiryStatusSchema),
  controller.updateInquiryStatus
);

/**
 * @openapi
 * /inquiries/{id}/assign:
 *   patch:
 *     tags: [Inquiries]
 *     summary: Admin - Assign inquiry to staff
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - name: id
 *         in: path
 *         required: true
 *         schema: { type: string, format: uuid }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [assignedTo]
 *             properties:
 *               assignedTo: { type: string, format: uuid }
 *     responses:
 *       200:
 *         description: Inquiry assigned
 *       404:
 *         description: Inquiry or user not found
 */
router.patch(
  '/:id/assign',
  authenticate,
  requireMinRole('ADMIN'),
  validate(inquiryIdSchema, 'params'),
  validate(assignInquirySchema),
  controller.assignInquiry
);

export default router;
