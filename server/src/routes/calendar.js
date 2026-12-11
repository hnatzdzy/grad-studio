import express from 'express';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { download } from '../controllers/calendar.js';
export const calendarRouter = express.Router();
calendarRouter.get('/:code/calendar', requireAuth, requireRole('customer'), download);
