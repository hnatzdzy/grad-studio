// docs/api/staff-jobs.md: `staff` only. Mounted on /api/staff/jobs, so it answers no other path
// under /api/staff.
import express from 'express';
import * as controller from '../controllers/staff-jobs.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { previewUpload } from '../middleware/upload.js';
import { validationFailed } from '../errors.js';

const staffOnly = requireRole('staff');

export const staffJobsRouter = express.Router();
staffJobsRouter.use(requireAuth, staffOnly);
staffJobsRouter.get('/', controller.list);
staffJobsRouter.get('/:jobId', controller.detail);
staffJobsRouter.patch('/:jobId', controller.setStatus);
staffJobsRouter.post('/:jobId/photos', controller.checkUpload, previewUpload, controller.upload);
staffJobsRouter.patch('/:jobId/editing', controller.editing);
staffJobsRouter.post('/:jobId/editing/report', controller.report);

/**
 * Mounted on the same path before the router, as an error handler: the app's shared JSON parser
 * runs before any route and answers broken JSON with its own sentence, while this contract answers
 * `Dữ liệu chưa hợp lệ.` (row 2). The token and the role are still checked first (row 1). Every
 * other error goes on to the shared handler unchanged.
 */
export function staffJobsBodyErrors(err, req, res, next) {
  if (err?.type !== 'entity.parse.failed') return next(err);
  return requireAuth(req, res, (authErr) => {
    if (authErr) return next(authErr);
    return staffOnly(req, res, (roleErr) => next(roleErr ?? validationFailed({})));
  });
}
