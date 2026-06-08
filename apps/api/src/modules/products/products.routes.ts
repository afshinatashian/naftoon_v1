import { Router } from 'express';
import { validate } from '../../middleware/validate.middleware.js';
import { authenticate } from '../../middleware/auth.middleware.js';
import { requireMinRole } from '../../middleware/rbac.middleware.js';
import * as productsController from './products.controller.js';
import * as productsSchema from './products.schema.js';

const router = Router();

// ⚠️ CRITICAL: Static routes MUST come before dynamic /:id and :slug routes
// Otherwise "compare" would match as a slug value

// Public - static routes
router.get('/compare', productsController.compareProducts);
router.get('/', validate(productsSchema.listProductSchema, 'query'), productsController.listProducts);
router.get('/slug/:slug', validate(productsSchema.productSlugSchema, 'params'), productsController.getProductBySlug);

// Public - individual product detail & datasheet
router.get('/:id/datasheet', validate(productsSchema.productIdSchema, 'params'), productsController.getDatasheet);

// Admin - individual product
router.get(
  '/:id',
  authenticate,
  requireMinRole('ADMIN'),
  validate(productsSchema.productIdSchema, 'params'),
  productsController.getProduct,
);

router.post(
  '/',
  authenticate,
  requireMinRole('ADMIN'),
  validate(productsSchema.createProductSchema),
  productsController.createProduct,
);

router.put(
  '/:id',
  authenticate,
  requireMinRole('ADMIN'),
  validate(productsSchema.productIdSchema, 'params'),
  validate(productsSchema.updateProductSchema),
  productsController.updateProduct,
);

router.delete(
  '/:id',
  authenticate,
  requireMinRole('ADMIN'),
  validate(productsSchema.productIdSchema, 'params'),
  productsController.deleteProduct,
);

export default router;
