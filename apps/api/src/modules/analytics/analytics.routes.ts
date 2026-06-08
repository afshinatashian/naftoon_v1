import { Router } from 'express';
import { authenticate } from '../../middleware/auth.middleware.js';
import { requireMinRole } from '../../middleware/rbac.middleware.js';
import * as controller from './analytics.controller.js';

const router = Router();

// All analytics endpoints require admin authentication
router.get('/overview', authenticate, requireMinRole('ADMIN'), controller.getOverview);
router.get('/revenue', authenticate, requireMinRole('ADMIN'), controller.getRevenue);
router.get('/subscriptions', authenticate, requireMinRole('ADMIN'), controller.getSubscriptionBreakdown);
router.get('/inquiries', authenticate, requireMinRole('ADMIN'), controller.getInquiryBreakdown);

export default router;
