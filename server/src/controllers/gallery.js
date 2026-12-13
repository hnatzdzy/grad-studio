// Parses the requests of docs/api/gallery.md and shapes the answers. The token and the role are
// checked by the router before these run.
import { validationFailed } from '../errors.js';
import * as service from '../services/gallery.js';

const UNSUPPORTED = 'Trường này không được hỗ trợ.';
const CODE = /^GS-[0-9]{4,}$/;
const BAD_CODE = 'Mã booking không đúng định dạng.';

const ctxOf = (req) => ({
  db: req.app.locals.db,
  now: req.app.locals.now,
  user: req.user,
  uploadDir: req.app.locals.config.uploadDir,
});

const isPlainObject = (value) =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** `{code}` and the query: only the mock's `mode` is allowed (and ignored). Row 2 of the tables. */
function checkRequest(req) {
  const fields = {};
  for (const key of Object.keys(req.query)) {
    if (key !== 'mode') fields[key] = UNSUPPORTED;
  }
  if (!CODE.test(req.params.code)) fields.code = BAD_CODE;
  if (Object.keys(fields).length > 0) throw validationFailed(fields);
  return req.params.code;
}

/** GET /api/bookings/{code}/gallery */
export async function gallery(req, res) {
  const code = checkRequest(req);
  res.json({ gallery: await service.getGallery(ctxOf(req), code) });
}

/** PUT /api/bookings/{code}/selection. The body is checked after the booking (rows 4–6). */
export async function selection(req, res) {
  const code = checkRequest(req);
  if (req.is('json') === false) throw validationFailed({ photoIds: 'Chọn ảnh cần chỉnh.' });
  res.json({ gallery: await service.saveSelection(ctxOf(req), code, req.body ?? {}) });
}

/** POST /api/bookings/{code}/receive: no body, `{}` or an empty body. */
export async function receive(req, res) {
  const code = checkRequest(req);
  const body = req.body ?? {};
  if (!isPlainObject(body)) throw validationFailed({}, 'Dữ liệu chưa hợp lệ.');
  const fields = {};
  for (const key of Object.keys(body)) fields[key] = UNSUPPORTED;
  if (Object.keys(fields).length > 0) throw validationFailed(fields);
  res.json({ gallery: await service.receive(ctxOf(req), code) });
}

/** GET /api/previews/{photoId}: the bytes, never JSON, never cached, never sniffed. */
export async function preview(req, res) {
  const { bytes, contentType } = await service.readPreview(ctxOf(req), req.params.photoId);
  res.set({
    'Content-Type': contentType,
    'Content-Length': String(bytes.length),
    'Cache-Control': 'private, no-store',
    'X-Content-Type-Options': 'nosniff',
  });
  res.end(bytes);
}
