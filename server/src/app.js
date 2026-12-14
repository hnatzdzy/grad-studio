import express from 'express';
import { loadConfig } from './config.js';
import { makeNow } from './clock.js';
import { cors } from './middleware/cors.js';
import { createErrorHandler, notFoundHandler } from './middleware/error.js';
import { registerRoutes } from './routes/index.js';
import { bookingReviewBodyError } from './routes/booking-reviews.js';

/**
 * Builds the Express app. It does not listen: src/index.js does, and the tests open it on a random
 * port. What the routes need is on `app.locals`: `config`, `db` and `now`.
 *
 * @param {object} [options]
 * @param {import('pg').Pool} options.db the PostgreSQL pool
 * @param {() => Date} [options.now] "now" for every comparison with a date; defaults to the
 *   clock fixed by APP_NOW, or the real time
 * @param {ReturnType<typeof loadConfig>} [options.config] defaults to the environment
 * @param {{ error: (err: unknown) => void }} [options.logger] where unexpected errors are logged
 * @param {(app: import('express').Express) => void} [options.mount] extra routes, mounted before
 *   the 404 handler; the tests use it for routes that exist only in a test
 * @returns {import('express').Express}
 */
export function createApp({ db, now, config = loadConfig(), logger = console, mount } = {}) {
  const app = express();
  app.disable('x-powered-by');
  app.locals.config = config;
  app.locals.db = db;
  app.locals.now = now ?? makeNow(config.appNow);

  app.use(cors);
  app.use(express.json({ limit: '100kb' }));
  app.use(bookingReviewBodyError);
  registerRoutes(app);
  if (mount) mount(app);

  app.use(notFoundHandler);
  app.use(createErrorHandler(logger));
  return app;
}
