import express from 'express';
import { requireAuth, requireRole } from '../middleware/auth.js';
import * as controller from '../controllers/reminders.js';
export const remindersRouter = express.Router();
remindersRouter.use(requireAuth, requireRole('customer'));
remindersRouter.get('/', controller.list);
