import express from 'express';
import { requireAuth, requireRole } from '../middleware/auth.js';
import * as controller from '../controllers/notifications-customer.js';
export const customerNotificationsRouter = express.Router();
customerNotificationsRouter.use(requireAuth, requireRole('customer'), (_req, res, next) => {
  res.set('Cache-Control', 'private, no-store');
  next();
});
customerNotificationsRouter.get('/', controller.list);
customerNotificationsRouter.put('/read', controller.readAll);
customerNotificationsRouter.put('/:id/read', controller.read);
