// docs/api/conversations-customer.md: customer only. Token and role are checked before any route,
// so a 401 or 403 comes before every 400.
import express from 'express';
import * as controller from '../controllers/conversations-customer.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

export const conversationsCustomerRouter = express.Router();

conversationsCustomerRouter.use(requireAuth, requireRole('customer'));
conversationsCustomerRouter.get('/', controller.list);
conversationsCustomerRouter.post('/messages', controller.send);
conversationsCustomerRouter.get('/:conversationId', controller.detail);
conversationsCustomerRouter.post('/:conversationId/proposal-answers', controller.answer);
conversationsCustomerRouter.use(controller.badPathId);
