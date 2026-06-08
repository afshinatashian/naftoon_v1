import { Router } from 'express';
import { validate } from '../../middleware/validate.middleware.js';
import { authenticate } from '../../middleware/auth.middleware.js';
import { requireMinRole } from '../../middleware/rbac.middleware.js';
import * as locationsController from './locations.controller.js';
import * as locationsSchema from './locations.schema.js';

const router = Router();

// Public routes
router.get('/', validate(locationsSchema.listLocationSchema, 'query'), locationsController.listLocations);
router.get('/:id', validate(locationsSchema.locationIdSchema, 'params'), locationsController.getLocation);

// Admin routes
router.post(
  '/',
  authenticate,
  requireMinRole('ADMIN'),
  validate(locationsSchema.createLocationSchema),
  locationsController.createLocation,
);

router.put(
  '/:id',
  authenticate,
  requireMinRole('ADMIN'),
  validate(locationsSchema.locationIdSchema, 'params'),
  validate(locationsSchema.updateLocationSchema),
  locationsController.updateLocation,
);

router.delete(
  '/:id',
  authenticate,
  requireMinRole('ADMIN'),
  validate(locationsSchema.locationIdSchema, 'params'),
  locationsController.deleteLocation,
);

export default router;
