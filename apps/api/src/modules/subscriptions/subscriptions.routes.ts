import { Router } from 'express';
import { authenticate, optionalAuth } from '../../middleware/auth.middleware.js';
import { requireMinRole } from '../../middleware/rbac.middleware.js';
import { validate } from '../../middleware/validate.middleware.js';
import * as controller from './subscriptions.controller.js';
import {
  subscribePlanSchema,
  cancelSubscriptionSchema,
  listSubscriptionsSchema,
  subscriptionIdSchema,
} from './subscriptions.schema.js';

const router = Router();

/**
 * @openapi
 * /subscriptions/plans:
 *   get:
 *     tags: [Subscriptions]
 *     summary: Get available subscription plans
 *     responses:
 *       200:
 *         description: List of subscription plans
 */
router.get('/plans', controller.getPlans);

/**
 * @openapi
 * /subscriptions:
 *   get:
 *     tags: [Subscriptions]
 *     summary: Get current user's subscription
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       200:
 *         description: User's active subscription
 *       401:
 *         description: Unauthorized
 */
router.get('/', authenticate, controller.getMySubscription);

/**
 * @openapi
 * /subscriptions:
 *   post:
 *     tags: [Subscriptions]
 *     summary: Subscribe to a plan
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [planId]
 *             properties:
 *               planId: { type: string, format: uuid }
 *     responses:
 *       201:
 *         description: Subscription initiated
 *       400:
 *         description: Validation error
 *       401:
 *         description: Unauthorized
 */
router.post('/', authenticate, validate(subscribePlanSchema), controller.subscribe);

/**
 * @openapi
 * /subscriptions:
 *   delete:
 *     tags: [Subscriptions]
 *     summary: Cancel current subscription
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       200:
 *         description: Subscription cancelled
 *       401:
 *         description: Unauthorized
 */
router.delete('/', authenticate, validate(cancelSubscriptionSchema), controller.cancelSubscription);

/**
 * @openapi
 * /subscriptions/admin:
 *   get:
 *     tags: [Subscriptions]
 *     summary: Admin - List all subscriptions
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - name: page
 *         in: query
 *         schema: { type: integer, default: 1 }
 *       - name: limit
 *         in: query
 *         schema: { type: integer, default: 10 }
 *     responses:
 *       200:
 *         description: Paginated subscriptions list
 *       403:
 *         description: Insufficient permissions
 */
router.get('/admin', authenticate, requireMinRole('ADMIN'), validate(listSubscriptionsSchema, 'query'), controller.listSubscriptions);

/**
 * @openapi
 * /subscriptions/admin/{id}:
 *   get:
 *     tags: [Subscriptions]
 *     summary: Admin - Get subscription details
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - name: id
 *         in: path
 *         required: true
 *         schema: { type: string, format: uuid }
 *     responses:
 *       200:
 *         description: Subscription details
 *       404:
 *         description: Subscription not found
 */
router.get('/admin/:id', authenticate, requireMinRole('ADMIN'), validate(subscriptionIdSchema, 'params'), controller.getSubscriptionById);

export default router;
