import express from 'express';
import * as controller from '../controllers/admin.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

export const adminRouter = express.Router();
adminRouter.get(
  '/notifications',
  requireAuth,
  requireRole('admin'),
  controller.validateQuery,
  controller.validateRead,
  controller.notifications,
);
adminRouter.put(
  '/notifications/:id/read',
  requireAuth,
  requireRole('admin'),
  controller.validateQuery,
  controller.validateRead,
  controller.markNotificationRead,
);
adminRouter.patch(
  '/accounts/status',
  requireAuth,
  requireRole('superadmin'),
  controller.validateQuery,
  controller.changeStatus,
);
// Scope guards to F11 routes so future Admin booking routers are not intercepted.
adminRouter
  .route('/accounts')
  .all(requireAuth, requireRole('superadmin'), controller.validateQuery)
  .get(controller.validateRead, controller.accounts)
  .post(controller.createAccount);
adminRouter
  .route('/settings')
  .all(requireAuth, requireRole('superadmin'), controller.validateQuery)
  .get(controller.validateRead, controller.settings)
  .put(controller.saveSettings);
