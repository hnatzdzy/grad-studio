import express from 'express';
import { requireAuth, requireRole } from '../middleware/auth.js';
import * as controller from '../controllers/conversations-admin.js';

export const conversationsAdminRouter = express.Router();
conversationsAdminRouter.use(requireAuth, requireRole('admin'));
conversationsAdminRouter.get('/', controller.validate, controller.list);
conversationsAdminRouter.get('/:conversationId', controller.validate, controller.detail);
conversationsAdminRouter.post('/:conversationId/messages', controller.validate, controller.reply);
conversationsAdminRouter.post(
  '/:conversationId/proposals',
  controller.validate,
  controller.propose,
);
