// docs/api/auth.md
import express from 'express';
import * as controller from '../controllers/auth.js';
import { requireAuth } from '../middleware/auth.js';

export const authRouter = express.Router();

authRouter.post('/register', controller.register);
authRouter.post('/login', controller.login);
authRouter.get('/me', requireAuth, controller.me);
