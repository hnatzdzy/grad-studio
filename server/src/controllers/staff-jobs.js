// Parses the requests of docs/api/staff-jobs.md and shapes the answers. The token and the `staff`
// role are checked by the router before these run; a body is checked (400) before the job is
// looked up (404, 403).
import { validationFailed } from '../errors.js';
import { afterBody } from '../middleware/upload.js';
import * as service from '../services/staff-jobs.js';

const UNSUPPORTED = 'Trường này không được hỗ trợ.';
const STATUS_MESSAGE = 'Chọn một trong ba trạng thái: Chưa bắt đầu, Đang làm, Hoàn thành.';
const MSG = {
  version: 'Gửi phiên bản tiến độ đang hiển thị.',
  nothing: 'Gửi thay đổi ảnh hoặc hạn chỉnh.',
  changes: 'Gửi danh sách thay đổi ảnh.',
  change: 'Thay đổi ảnh không hợp lệ.',
  photoId: 'Ảnh không hợp lệ.',
  twice: 'Mỗi ảnh chỉ thay đổi một lần.',
  editStatus: 'Chọn một trong ba trạng thái: Chưa chỉnh, Đang chỉnh, Đã xong.',
  dueDate: 'Nhập ngày theo dạng YYYY-MM-DD.',
  handoffUrl: 'Hãy nhập link ảnh đã chỉnh bắt đầu bằng https://, tối đa 2048 ký tự.',
};
const DATE = /^(\d{4})-(\d{2})-(\d{2})$/;
const MAX_URL = 2048;

const ctxOf = (req) => ({
  db: req.app.locals.db,
  now: req.app.locals.now,
  user: req.user,
  uploadDir: req.app.locals.config.uploadDir,
});
const isPlainObject = (value) =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

function refuseQuery(req, fields) {
  for (const key of Object.keys(req.query)) {
    if (key !== 'mode') fields[key] = UNSUPPORTED;
  }
}

function throwIfAny(fields) {
  if (Object.keys(fields).length > 0) throw validationFailed(fields);
}

/** A JSON object body; anything else is the endpoint's 400 with no field. */
function jsonBody(req) {
  const body = req.body ?? {};
  if (req.is('json') === false || !isPlainObject(body)) throw validationFailed({});
  return body;
}

/** GET /api/staff/jobs */
export async function list(req, res) {
  const fields = {};
  refuseQuery(req, fields);
  throwIfAny(fields);
  res.json({ jobs: await service.listJobs(ctxOf(req)) });
}

/** GET /api/staff/jobs/{jobId} */
export async function detail(req, res) {
  const fields = {};
  refuseQuery(req, fields);
  throwIfAny(fields);
  res.json({ job: await service.getJob(ctxOf(req), req.params.jobId) });
}

/** PATCH /api/staff/jobs/{jobId}: exactly `{ "status": … }`. */
export async function setStatus(req, res) {
  const body = jsonBody(req);
  const fields = {};
  refuseQuery(req, fields);
  for (const key of Object.keys(body)) {
    if (key !== 'status') fields[key] = UNSUPPORTED;
  }
  if (!service.STATUSES.includes(body.status)) fields.status = STATUS_MESSAGE;
  throwIfAny(fields);
  res.json({ job: await service.setStatus(ctxOf(req), req.params.jobId, body.status) });
}

/** Rows 2–6 of the upload, before the body is read. */
export async function checkUpload(req, _res, next) {
  try {
    await service.checkUpload(ctxOf(req), req.params.jobId);
    return next();
  } catch (err) {
    return afterBody(req, next, err);
  }
}

/** POST /api/staff/jobs/{jobId}/photos, after middleware/upload.js checked the file. */
export async function upload(req, res) {
  const photo = await service.addPreview(ctxOf(req), req.params.jobId, req.preview);
  res.status(201).json({ photo });
}

/** A real calendar date `YYYY-MM-DD`; past dates are allowed. */
function isDate(value) {
  const match = typeof value === 'string' && DATE.exec(value);
  if (!match) return false;
  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
  return date.toISOString().slice(0, 10) === value;
}

const isVersion = (value) => Number.isInteger(value) && value > 0;

/** PATCH /api/staff/jobs/{jobId}/editing: `version` and at least one of `changes`, `dueDate`. */
export async function editing(req, res) {
  const body = jsonBody(req);
  const fields = {};
  refuseQuery(req, fields);
  for (const key of Object.keys(body)) {
    if (!['version', 'changes', 'dueDate'].includes(key)) fields[key] = UNSUPPORTED;
  }
  if (!isVersion(body.version)) fields.version = MSG.version;
  const hasChanges = Object.hasOwn(body, 'changes');
  const hasDue = Object.hasOwn(body, 'dueDate');
  if (!hasChanges && !hasDue) fields.changes = MSG.nothing;
  if (hasChanges) {
    const { changes } = body;
    if (!Array.isArray(changes) || changes.length === 0) fields.changes = MSG.changes;
    else {
      const seen = new Set();
      changes.forEach((c, i) => {
        const at = `changes[${i}]`;
        if (!isPlainObject(c)) {
          fields[at] = MSG.change;
          return;
        }
        for (const key of Object.keys(c)) {
          if (key !== 'photoId' && key !== 'status') fields[`${at}.${key}`] = UNSUPPORTED;
        }
        if (typeof c.photoId !== 'string' || c.photoId === '')
          fields[`${at}.photoId`] = MSG.photoId;
        else if (seen.has(c.photoId)) fields[`${at}.photoId`] = MSG.twice;
        else seen.add(c.photoId);
        if (!service.EDIT_STATUSES.includes(c.status)) fields[`${at}.status`] = MSG.editStatus;
      });
    }
  }
  if (hasDue && body.dueDate !== null && !isDate(body.dueDate)) fields.dueDate = MSG.dueDate;
  throwIfAny(fields);
  res.json({ job: await service.updateEditing(ctxOf(req), req.params.jobId, body) });
}

/**
 * An absolute `https://` URL with a host, trimmed, 1–2048 characters; null when not. `new URL` also
 * takes `HTTPS://` and `https:host`, which the CHECK of `editing_records.handoff_url` refuses (a
 * 500): both slashes are required here and the prefix is lowered; the rest is kept as sent.
 */
function handoffUrlOf(value) {
  if (typeof value !== 'string') return null;
  const url = value.trim();
  if (url.length > MAX_URL || !/^https:\/\//i.test(url) || !URL.canParse(url)) return null;
  return `https://${url.slice('https://'.length)}`;
}

/** POST /api/staff/jobs/{jobId}/editing/report: `version` and an optional `handoffUrl`. */
export async function report(req, res) {
  const body = jsonBody(req);
  const fields = {};
  refuseQuery(req, fields);
  for (const key of Object.keys(body)) {
    if (key !== 'version' && key !== 'handoffUrl') fields[key] = UNSUPPORTED;
  }
  if (!isVersion(body.version)) fields.version = MSG.version;
  let handoffUrl;
  if (Object.hasOwn(body, 'handoffUrl')) {
    handoffUrl = handoffUrlOf(body.handoffUrl);
    if (handoffUrl === null) fields.handoffUrl = MSG.handoffUrl;
  }
  throwIfAny(fields);
  const job = await service.report(ctxOf(req), req.params.jobId, {
    version: body.version,
    handoffUrl,
  });
  res.json({ job });
}
