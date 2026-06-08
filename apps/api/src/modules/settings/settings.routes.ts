import { Router } from 'express';
import { authenticate } from '../../middleware/auth.middleware.js';
import { requireMinRole } from '../../middleware/rbac.middleware.js';
import { validate } from '../../middleware/validate.middleware.js';
import * as controller from './settings.controller.js';
import { updateSettingsSchema } from './settings.schema.js';

const router = Router();

// Public — used by the marketing site for header logo / phone / social links.
router.get('/public', controller.getPublic);

// Admin-only — full settings + update.
router.get('/', authenticate, requireMinRole('ADMIN'), controller.getAll);
router.put('/', authenticate, requireMinRole('ADMIN'), validate(updateSettingsSchema), controller.update);

export default router;
