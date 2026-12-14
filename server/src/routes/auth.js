// docs/api/auth.md
import express from 'express';
import * as controller from '../controllers/auth.js';
import { requireAuth } from '../middleware/auth.js';

import * as google from '../controllers/google-login.js';
export const authRouter = express.Router();

authRouter.get('/google', google.challenge);
authRouter.post('/google', google.login);
authRouter.post('/register', controller.register);
authRouter.post('/login', controller.login);
authRouter.get('/me', requireAuth, controller.me);
