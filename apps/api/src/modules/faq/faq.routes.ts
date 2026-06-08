import { Router } from 'express';
import { validate } from '../../middleware/validate.middleware.js';
import { authenticate, optionalAuth } from '../../middleware/auth.middleware.js';
import { requireMinRole } from '../../middleware/rbac.middleware.js';
import * as faqController from './faq.controller.js';
import * as faqSchema from './faq.schema.js';

const router = Router();

// Public routes
router.get('/', validate(faqSchema.listFaqSchema, 'query'), faqController.listFaq);
router.get('/:id', validate(faqSchema.faqIdSchema, 'params'), faqController.getFaq);

// Admin routes
router.post(
  '/',
  authenticate,
  requireMinRole('ADMIN'),
  validate(faqSchema.createFaqSchema),
  faqController.createFaq,
);

router.put(
  '/:id',
  authenticate,
  requireMinRole('ADMIN'),
  validate(faqSchema.faqIdSchema, 'params'),
  validate(faqSchema.updateFaqSchema),
  faqController.updateFaq,
);

router.delete(
  '/:id',
  authenticate,
  requireMinRole('ADMIN'),
  validate(faqSchema.faqIdSchema, 'params'),
  faqController.deleteFaq,
);

export default router;
