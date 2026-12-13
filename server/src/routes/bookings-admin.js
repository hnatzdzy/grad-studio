// docs/api/bookings-admin.md
import express from 'express';
import * as controller from '../controllers/bookings-admin.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

export const bookingsAdminRouter = express.Router();

bookingsAdminRouter.use(requireAuth, requireRole('admin'), controller.validateQuery);
bookingsAdminRouter
  .route('/')
  .get(controller.list)
  .post(controller.validateCreate, controller.create);
bookingsAdminRouter.get('/:code', controller.validateCode, controller.detail);
bookingsAdminRouter.patch(
  '/:code/schedule',
  controller.validateCode,
  controller.validateSchedule,
  controller.schedule,
);
bookingsAdminRouter.post(
  '/:code/cancel',
  controller.validateCode,
  controller.validateCancel,
  controller.cancel,
);
bookingsAdminRouter.put(
  '/:code/final-link',
  controller.validateCode,
  controller.validateFinalLink,
  controller.finalLink,
);
