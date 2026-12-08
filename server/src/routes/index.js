// Every router of the server is registered here, one line per resource of docs/api/. The owner
// of a resource adds only their own line, for example:
//   app.use('/api/catalogue', catalogueRouter);
import { authRouter } from './auth.js';
import { availabilityRouter } from './availability.js';
import { catalogueRouter } from './catalogue.js';
import { adminRouter } from './admin.js';
import { conversationsCustomerRouter } from './conversations-customer.js';
import { galleryRouter, previewsRouter } from './gallery.js';
import { staffJobsBodyErrors, staffJobsRouter } from './staff-jobs.js';

/** @param {import('express').Express} app */
export function registerRoutes(app) {
  app.use('/api/admin', adminRouter);
  app.use('/api/auth', authRouter);
  app.use('/api/availability', availabilityRouter);
  app.use('/api/catalogue', catalogueRouter);
  app.use('/api/conversations', conversationsCustomerRouter);
  app.use('/api/bookings', galleryRouter);
  app.use('/api/previews', previewsRouter);
  app.use('/api/staff/jobs', staffJobsBodyErrors, staffJobsRouter);
}
