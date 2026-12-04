// Every router of the server is registered here, one line per resource of docs/api/. The owner
// of a resource adds only their own line, for example:
//   app.use('/api/catalogue', catalogueRouter);
import { authRouter } from './auth.js';

/** @param {import('express').Express} app */
export function registerRoutes(app) {
  app.use('/api/auth', authRouter);
}
