// docs/api/gallery.md. The bookings router is mounted on the shared prefix /api/bookings, so its
// token and role checks are on each of its three routes only: any other path under the prefix
// (the bookings of Vy and Yến) passes through untouched.
import express from 'express';
import * as controller from '../controllers/gallery.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const customer = [requireAuth, requireRole('customer')];

export const galleryRouter = express.Router();
galleryRouter.get('/:code/gallery', ...customer, controller.gallery);
galleryRouter.put('/:code/selection', ...customer, controller.selection);
galleryRouter.post('/:code/receive', ...customer, controller.receive);

// GET /api/previews/{photoId}: customers and staff, decided per photo by the service; Admin and
// superadmin get 403 there. The token is read from the header only, never from the URL.
export const previewsRouter = express.Router();
previewsRouter.get('/:photoId', requireAuth, controller.preview);
