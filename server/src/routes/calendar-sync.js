import express from 'express';
import { requireAuth, requireRole } from '../middleware/auth.js';
import * as api from '../controllers/calendar-sync.js';

export const calendarSyncRouter = express.Router();
const customer = [requireAuth, requireRole('customer'), api.validate];
calendarSyncRouter.get('/calendar/connection', customer, api.connection);
calendarSyncRouter.post('/calendar/connection', customer, api.connect);
calendarSyncRouter.post('/calendar/connection/confirm', customer, api.confirmConnection);
calendarSyncRouter.delete('/calendar/connection', customer, api.disconnectCalendar);
calendarSyncRouter.get('/calendar/callback', api.validate, api.callback);
calendarSyncRouter.get('/bookings/:code/calendar-sync', customer, api.bookingSync);
calendarSyncRouter.post('/bookings/:code/calendar-sync/retry', customer, api.bookingSync);
