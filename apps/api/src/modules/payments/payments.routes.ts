import { Router } from 'express';
import { authenticate } from '../../middleware/auth.middleware.js';
import { requireMinRole } from '../../middleware/rbac.middleware.js';
import * as controller from './payments.controller.js';

const router = Router();

// User endpoints
router.post('/initiate', authenticate, controller.initiatePayment);
router.post('/verify', authenticate, controller.verifyPayment);
router.get('/history', authenticate, controller.getMyPaymentHistory);

// Admin endpoints
router.get('/admin', authenticate, requireMinRole('ADMIN'), controller.listPayments);

export default router;
