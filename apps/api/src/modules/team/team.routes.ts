import { Router } from 'express';
import { validate } from '../../middleware/validate.middleware.js';
import { authenticate } from '../../middleware/auth.middleware.js';
import { requireMinRole } from '../../middleware/rbac.middleware.js';
import * as teamController from './team.controller.js';
import * as teamSchema from './team.schema.js';

const router = Router();

// Public routes
router.get('/', validate(teamSchema.listTeamSchema, 'query'), teamController.listTeam);
router.get('/:id', validate(teamSchema.teamMemberIdSchema, 'params'), teamController.getTeam);

// Admin routes
router.post(
  '/',
  authenticate,
  requireMinRole('ADMIN'),
  validate(teamSchema.createTeamMemberSchema),
  teamController.createTeam,
);

router.put(
  '/:id',
  authenticate,
  requireMinRole('ADMIN'),
  validate(teamSchema.teamMemberIdSchema, 'params'),
  validate(teamSchema.updateTeamMemberSchema),
  teamController.updateTeam,
);

router.delete(
  '/:id',
  authenticate,
  requireMinRole('ADMIN'),
  validate(teamSchema.teamMemberIdSchema, 'params'),
  teamController.deleteTeam,
);

export default router;
