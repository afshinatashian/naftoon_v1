import { Router } from 'express';
import { validate } from '../../middleware/validate.middleware.js';
import { authenticate } from '../../middleware/auth.middleware.js';
import { requireMinRole } from '../../middleware/rbac.middleware.js';
import * as servicesController from './services.controller.js';
import * as servicesSchema from './services.schema.js';

const router = Router();

// Public routes
router.get('/', validate(servicesSchema.listServiceSchema, 'query'), servicesController.listServices);
router.get('/slug/:slug', validate(servicesSchema.serviceSlugSchema, 'params'), servicesController.getServiceBySlug);

// Admin routes
router.get(
  '/:id',
  authenticate,
  requireMinRole('ADMIN'),
  validate(servicesSchema.serviceIdSchema, 'params'),
  servicesController.getService,
);

router.post(
  '/',
  authenticate,
  requireMinRole('ADMIN'),
  validate(servicesSchema.createServiceSchema),
  servicesController.createService,
);

router.put(
  '/:id',
  authenticate,
  requireMinRole('ADMIN'),
  validate(servicesSchema.serviceIdSchema, 'params'),
  validate(servicesSchema.updateServiceSchema),
  servicesController.updateService,
);

router.delete(
  '/:id',
  authenticate,
  requireMinRole('ADMIN'),
  validate(servicesSchema.serviceIdSchema, 'params'),
  servicesController.deleteService,
);

// Case Studies
router.post(
  '/:id/case-studies',
  authenticate,
  requireMinRole('ADMIN'),
  validate(servicesSchema.serviceIdSchema, 'params'),
  validate(servicesSchema.createCaseStudySchema),
  servicesController.createCaseStudy,
);

router.put(
  '/:id/case-studies/:csId',
  authenticate,
  requireMinRole('ADMIN'),
  validate(servicesSchema.caseStudyParamsSchema, 'params'),
  validate(servicesSchema.updateCaseStudySchema),
  servicesController.updateCaseStudy,
);

router.delete(
  '/:id/case-studies/:csId',
  authenticate,
  requireMinRole('ADMIN'),
  validate(servicesSchema.caseStudyParamsSchema, 'params'),
  servicesController.deleteCaseStudy,
);

export default router;
