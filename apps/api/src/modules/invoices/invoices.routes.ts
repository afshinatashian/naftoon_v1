import { Router } from 'express';
import { authenticate } from '../../middleware/auth.middleware.js';
import { requireMinRole } from '../../middleware/rbac.middleware.js';
import * as controller from './invoices.controller.js';

const router = Router();

// CRITICAL: /admin must be registered BEFORE /:id
// Otherwise Express will match "admin" as the :id parameter

// Admin list — all invoices
router.get('/admin', authenticate, requireMinRole('ADMIN'), controller.listAllInvoices);

// User list — their invoices
router.get('/', authenticate, controller.getMyInvoices);

// User detail — owner or admin can view
router.get('/:id', authenticate, controller.getInvoice);

export default router;
