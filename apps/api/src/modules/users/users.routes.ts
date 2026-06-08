import { Router } from 'express';
import { validate, validateMulti } from '../../middleware/validate.middleware.js';
import { authenticate } from '../../middleware/auth.middleware.js';
import { requireMinRole } from '../../middleware/rbac.middleware.js';
import { adminLimiter } from '../../middleware/rateLimit.middleware.js';
import * as controller from './users.controller.js';
import { listUsersSchema, updateUserSchema, userIdSchema } from './users.schema.js';

const router = Router();

// All users routes require auth + ADMIN role minimum
router.use(authenticate, requireMinRole('ADMIN'), adminLimiter);

router.get('/', validate(listUsersSchema, 'query'), controller.list);
router.get('/:id', validateMulti({ params: userIdSchema }), controller.getById);
router.put('/:id', validateMulti({ params: userIdSchema, body: updateUserSchema }), controller.update);
router.delete('/:id', validateMulti({ params: userIdSchema }), controller.deactivate);

export default router;
