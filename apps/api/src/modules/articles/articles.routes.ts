import { Router } from 'express';
import { validate } from '../../middleware/validate.middleware.js';
import { authenticate, optionalAuth } from '../../middleware/auth.middleware.js';
import { requireMinRole } from '../../middleware/rbac.middleware.js';
import * as controller from './articles.controller.js';
import {
  createArticleSchema,
  updateArticleSchema,
  changeStatusSchema,
  listArticlesSchema,
  articleIdSchema,
  articleSlugSchema,
} from './articles.schema.js';

const router = Router();

// ── Public ────────────────────────────────────────────────────────────────
router.get('/rss', controller.getRSSFeed);

router.get(
  '/',
  optionalAuth,
  validate(listArticlesSchema, 'query'),
  controller.listArticles,
);

router.get(
  '/slug/:slug',
  optionalAuth,
  validate(articleSlugSchema, 'params'),
  controller.getArticleBySlug,
);

// ── Admin/Editor (EDITOR+) ────────────────────────────────────────────────
router.get(
  '/:id',
  authenticate,
  requireMinRole('EDITOR'),
  validate(articleIdSchema, 'params'),
  controller.getArticleById,
);

router.post(
  '/',
  authenticate,
  requireMinRole('EDITOR'),
  validate(createArticleSchema),
  controller.createArticle,
);

router.put(
  '/:id',
  authenticate,
  requireMinRole('EDITOR'),
  validate(articleIdSchema, 'params'),
  validate(updateArticleSchema),
  controller.updateArticle,
);

router.patch(
  '/:id/status',
  authenticate,
  requireMinRole('EDITOR'),
  validate(articleIdSchema, 'params'),
  validate(changeStatusSchema),
  controller.changeArticleStatus,
);

// ── Admin only ────────────────────────────────────────────────────────────
router.delete(
  '/:id',
  authenticate,
  requireMinRole('ADMIN'),
  validate(articleIdSchema, 'params'),
  controller.deleteArticle,
);

export default router;
