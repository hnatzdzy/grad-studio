import express from 'express';
import { requireAuth, requireRole } from '../middleware/auth.js';
import * as controller from '../controllers/payments.js';
export const paymentsRouter = express.Router();
paymentsRouter.use(requireAuth, requireRole('customer'));
paymentsRouter.post('/', controller.create);
paymentsRouter.post('/vnpay/confirm', controller.confirm);
paymentsRouter.get('/:id', controller.read);
