import express from 'express';
import { requireAuth, requireRole } from '../middleware/auth.js';
import * as controller from '../controllers/bookings-customer.js';
export const bookingsCustomerRouter = express.Router();
bookingsCustomerRouter.use(requireAuth, requireRole('customer'));
bookingsCustomerRouter.get('/', controller.list);
bookingsCustomerRouter.get('/:code', controller.detail);
