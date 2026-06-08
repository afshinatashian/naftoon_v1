import { Router } from 'express';
import { validate } from '../../middleware/validate.middleware.js';
import { authenticate } from '../../middleware/auth.middleware.js';
import { requireMinRole } from '../../middleware/rbac.middleware.js';
import * as testimonialsController from './testimonials.controller.js';
import * as testimonialsSchema from './testimonials.schema.js';

const router = Router();

// Public routes
router.get('/', validate(testimonialsSchema.listTestimonialSchema, 'query'), testimonialsController.listTestimonials);
router.get('/:id', validate(testimonialsSchema.testimonialIdSchema, 'params'), testimonialsController.getTestimonial);

// Admin routes
router.post(
  '/',
  authenticate,
  requireMinRole('ADMIN'),
  validate(testimonialsSchema.createTestimonialSchema),
  testimonialsController.createTestimonial,
);

router.put(
  '/:id',
  authenticate,
  requireMinRole('ADMIN'),
  validate(testimonialsSchema.testimonialIdSchema, 'params'),
  validate(testimonialsSchema.updateTestimonialSchema),
  testimonialsController.updateTestimonial,
);

router.delete(
  '/:id',
  authenticate,
  requireMinRole('ADMIN'),
  validate(testimonialsSchema.testimonialIdSchema, 'params'),
  testimonialsController.deleteTestimonial,
);

export default router;
