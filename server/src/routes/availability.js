// docs/api/availability.md
import express from 'express';
import * as controller from '../controllers/availability.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

export const availabilityRouter = express.Router();

availabilityRouter.use(requireAuth, requireRole('admin'));
availabilityRouter.get('/resources', controller.listResources);
availabilityRouter.post('/check', controller.check);
