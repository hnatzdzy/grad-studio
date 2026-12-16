// Every router of the server is registered here, one line per resource of docs/api/. The owner
// of a resource adds only their own line, for example:
//   app.use('/api/catalogue', catalogueRouter);
import { calendarSyncRouter } from './calendar-sync.js';
import { receiptsRouter } from './payment-receipts.js';
import { authRouter } from './auth.js';
import { availabilityRouter } from './availability.js';
import { catalogueRouter } from './catalogue.js';
import { adminRouter } from './admin.js';
import { bookingsAdminRouter } from './bookings-admin.js';
import { conversationsAdminRouter } from './conversations-admin.js';
import { conversationsCustomerRouter } from './conversations-customer.js';
import { galleryRouter, previewsRouter } from './gallery.js';
import { staffJobsBodyErrors, staffJobsRouter } from './staff-jobs.js';
import { bookingsCustomerRouter } from './bookings-customer.js';
import { paymentsRouter } from './payments.js';
import { remindersRouter } from './reminders.js';
import { bookingReviewsRouter, publicReviewsRouter } from './booking-reviews.js';
import { customerNotificationsRouter } from './notifications-customer.js';

/** @param {import('express').Express} app */
export function registerRoutes(app) {
  app.use('/api', calendarSyncRouter);
  app.use('/api/admin/bookings', bookingsAdminRouter);
  app.use('/api/admin/conversations', conversationsAdminRouter);
  app.use('/api/admin', adminRouter);
  app.use('/api/auth', authRouter);
  app.use('/api/availability', availabilityRouter);
  app.use('/api/catalogue', catalogueRouter);
  app.use('/api/conversations', conversationsCustomerRouter);
  // Two routers share /api/bookings. The gallery router checks the token and role on each of its
  // three routes only, so it goes first and passes every other path on to the bookings router.
  app.use('/api/bookings', galleryRouter);
  app.use('/api/bookings', bookingReviewsRouter);
  app.use('/api/bookings', receiptsRouter);
  app.use('/api/bookings', bookingsCustomerRouter);
  app.use('/api/reviews', publicReviewsRouter);
  app.use('/api/payments', paymentsRouter);
  app.use('/api/reminders', remindersRouter);
  app.use('/api/customer/notifications', customerNotificationsRouter);
  app.use('/api/previews', previewsRouter);
  app.use('/api/staff/jobs', staffJobsBodyErrors, staffJobsRouter);
}
