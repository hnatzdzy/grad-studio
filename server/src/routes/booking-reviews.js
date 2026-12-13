import express from 'express';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validationFailed } from '../errors.js';
import * as controller from '../controllers/booking-reviews.js';

export const bookingReviewsRouter = express.Router();
bookingReviewsRouter.get('/:code/review', requireAuth, requireRole('customer'), controller.read);
bookingReviewsRouter.post('/:code/review', requireAuth, requireRole('customer'), controller.submit);
// Express decodes path parameters before route middleware. Keep this mapping local to the new
// resource; do not change the shared handler or teammates' route behaviour in this task.
bookingReviewsRouter.use((error, _req, _res, next) => {
  next(
    error instanceof URIError
      ? validationFailed({ code: 'Mã booking không đúng định dạng.' })
      : error,
  );
});

export const publicReviewsRouter = express.Router();
publicReviewsRouter.get('/', controller.list);

// The global strict JSON parser rejects valid JSON scalars before a controller runs. Map those
// new-review requests to the contract's body field error, without changing another resource.
export function bookingReviewBodyError(error, req, _res, next) {
  if (
    error.type === 'entity.parse.failed' &&
    req.method === 'POST' &&
    /^\/api\/bookings\/[^/]+\/review\/?$/.test(req.path)
  ) {
    try {
      const value = JSON.parse(error.body);
      if (value === null || typeof value !== 'object') {
        return next(validationFailed({ body: 'Nội dung phải là một đối tượng JSON.' }));
      }
    } catch {
      // Malformed JSON keeps the existing shared transport error.
    }
  }
  return next(error);
}
