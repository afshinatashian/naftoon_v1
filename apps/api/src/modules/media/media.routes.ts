import { Router } from 'express';
import { authenticate } from '../../middleware/auth.middleware.js';
import { requireMinRole } from '../../middleware/rbac.middleware.js';
import { uploadSingle as multerSingle, uploadMultiple as multerMultiple } from '../../middleware/upload.middleware.js';
import * as controller from './media.controller.js';

const router = Router();

// All media routes require at least EDITOR role
router.use(authenticate, requireMinRole('EDITOR'));

router.post('/upload', multerSingle, controller.uploadSingle);
router.post('/upload/bulk', multerMultiple, controller.uploadMultiple);
router.get('/', controller.listMedia);

// Admin-only sync/import tools (must come BEFORE /:id to avoid route shadowing)
router.post('/scan', requireMinRole('ADMIN'), controller.scanOrphans);
router.post('/import-static', requireMinRole('ADMIN'), controller.importStatic);
router.post('/bulk-delete', requireMinRole('ADMIN'), controller.bulkDelete);

router.get('/:id', controller.getMedia);
router.get('/:id/usage', controller.getMediaUsage);
router.put('/:id', controller.updateMedia);
router.delete('/:id', requireMinRole('ADMIN'), controller.deleteMedia);

export default router;
