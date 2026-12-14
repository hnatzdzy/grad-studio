import express from 'express';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { list } from '../controllers/payment-receipts.js';
export const receiptsRouter = express.Router();
receiptsRouter.get('/:code/receipts', requireAuth, requireRole('customer', 'admin'), list);
