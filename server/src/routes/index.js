// Every router of the server is registered here, one line per resource of docs/api/. The owner
// of a resource adds only their own line, for example:
//   app.use('/api/catalogue', catalogueRouter);
import { authRouter } from './auth.js';
import { availabilityRouter } from './availability.js';
import { adminRouter } from './admin.js';
import { bookingsAdminRouter } from './bookings-admin.js';
import { conversationsAdminRouter } from './conversations-admin.js';
import { bookingsCustomerRouter } from './bookings-customer.js';
import { paymentsRouter } from './payments.js';
import { remindersRouter } from './reminders.js';

/** @param {import('express').Express} app */
export function registerRoutes(app) {
  app.use('/api/admin/bookings', bookingsAdminRouter);
  app.use('/api/admin/conversations', conversationsAdminRouter);
  app.use('/api/admin', adminRouter);
  app.use('/api/auth', authRouter);
  app.use('/api/availability', availabilityRouter);
  app.use('/api/bookings', bookingsCustomerRouter);
  app.use('/api/payments', paymentsRouter);
  app.use('/api/reminders', remindersRouter);
}
