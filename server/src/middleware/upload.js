// S5: the preview upload of docs/api/staff-jobs.md, read with Multer (approved, 04fe39b). The file
// is kept in memory (at most 2 MiB) so nothing reaches the disk before its first bytes are checked;
// the service writes it to UPLOAD_DIR under a name it makes up. The client's file name and declared
// type are never read.
import multer from 'multer';
import { AppError, validationFailed } from '../errors.js';

export const MAX_PREVIEW_BYTES = 2 * 1024 * 1024;

const MSG = {
  choose: 'Chọn một ảnh JPEG hoặc PNG.',
  one: 'Mỗi lần chỉ đăng một ảnh.',
  type: 'Ảnh phải là JPEG hoặc PNG.',
  unsupported: 'Trường này không được hỗ trợ.',
};

const JPEG = Buffer.from([0xff, 0xd8, 0xff]);
const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

/** The type found from the first bytes, or null. */
export function sniffImage(bytes) {
  if (bytes.subarray(0, JPEG.length).equals(JPEG)) return 'image/jpeg';
  if (bytes.subarray(0, PNG.length).equals(PNG)) return 'image/png';
  return null;
}

const tooLarge = () =>
  new AppError(413, 'FILE_TOO_LARGE', 'Ảnh tối đa 2 MB.', {
    field: 'photo',
    maxBytes: MAX_PREVIEW_BYTES,
  });

// One file at most: a second one is the "more than one file" error. Small limits on text parts.
const parse = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_PREVIEW_BYTES, files: 1, fields: 10, fieldSize: 1024, parts: 20 },
}).any();

/**
 * Reads the multipart body and checks it (rows 7–8 of the upload table). On success
 * `req.preview = { bytes, contentType }`. Anything else that is not `multipart/form-data` is the
 * missing-photo error. A malformed multipart body is answered as a missing photo too.
 */
export function previewUpload(req, res, next) {
  if (!req.is('multipart/form-data')) return next(validationFailed({ photo: MSG.choose }));
  return parse(req, res, (err) => {
    if (err) {
      if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
        return next(tooLarge());
      }
      if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_COUNT') {
        return next(validationFailed({ photo: MSG.one }));
      }
      return next(validationFailed({ photo: MSG.choose }));
    }
    const fields = {};
    let missing = false;
    for (const key of Object.keys(req.body ?? {})) {
      // A `photo` part without a file name arrives as a text part: the photo is missing.
      if (key === 'photo') missing = true;
      else fields[key] = MSG.unsupported;
    }
    const files = req.files ?? [];
    for (const f of files) {
      if (f.fieldname !== 'photo') fields[f.fieldname] = MSG.unsupported;
    }
    const photo = files.find((f) => f.fieldname === 'photo');
    if (!photo || photo.size === 0 || missing) fields.photo = MSG.choose;
    else if (!sniffImage(photo.buffer)) fields.photo = MSG.type;
    if (Object.keys(fields).length > 0) return next(validationFailed(fields));
    req.preview = { bytes: photo.buffer, contentType: sniffImage(photo.buffer) };
    return next();
  });
}

/**
 * Passes an error on only once the request body has been read to its end, so a client still
 * sending a large file gets the answer instead of a reset connection.
 */
export function afterBody(req, next, err) {
  if (req.complete || req.readableEnded) return next(err);
  req.once('end', () => next(err));
  req.once('error', () => next(err));
  req.resume();
  return undefined;
}
