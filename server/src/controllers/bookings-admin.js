// Parses the requests of docs/api/bookings-admin.md and shapes the answers. Every rule lives in
// services/bookings-admin.js.
import { validationFailed } from '../errors.js';
import { validateBody } from '../middleware/validate.js';
import * as service from '../services/bookings-admin.js';
import { vnParts } from '../time.js';

const UNSUPPORTED = 'Trường này không được hỗ trợ.';
const CODE = /^GS-[0-9]{4,}$/;
const RESOURCE = /^(staff|room):[a-z0-9-]+$/;
// ISO 8601 with the +07:00 offset, as availability.md writes every time.
const VN_TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?\+07:00$/;
const MAX_ITEMS = 10;
const MAX_RESOURCES = 5;

const ctx = (req) => ({ db: req.app.locals.db, now: req.app.locals.now, user: req.user });
const isPlainObject = (value) =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
const reject = (fields) => {
  if (Object.keys(fields).length > 0) throw validationFailed(fields);
};

/** Only the mock's `mode` switch may be in the query; it is accepted and ignored. */
export function validateQuery(req, _res, next) {
  const fields = {};
  for (const [key, value] of Object.entries(req.query)) {
    if (key !== 'mode' || typeof value !== 'string') fields[key] = UNSUPPORTED;
  }
  reject(fields);
  next();
}

/** The booking code of the path, `GS-` and at least four digits. */
export function validateCode(req, _res, next) {
  if (!CODE.test(req.params.code)) throw validationFailed({ code: 'Mã booking không hợp lệ.' });
  next();
}

export const validateCreate = validateBody({
  conversationId: {
    type: 'string',
    required: true,
    minLength: 1,
    maxLength: 100,
    message: 'Mã hội thoại không hợp lệ.',
  },
  assignments: {
    type: 'object',
    required: true,
    message: 'Chọn người cho từng việc cần thực hiện.',
    fields: {
      makeup: { type: 'string', minLength: 1, maxLength: 100, message: 'Chọn người trang điểm.' },
      shoot: {
        type: 'string',
        required: true,
        minLength: 1,
        maxLength: 100,
        message: 'Chọn người chụp ảnh.',
      },
      edit: {
        type: 'string',
        required: true,
        minLength: 1,
        maxLength: 100,
        message: 'Chọn người chỉnh ảnh.',
      },
    },
  },
});

const emptyObject = validateBody({});

/**
 * A cancellation carries no body. A bodyless POST (fetch sends `Content-Length: 0` and no type)
 * is accepted, as is an empty JSON object; any field, or a body that is not JSON, is refused.
 */
export function validateCancel(req, res, next) {
  const length = Number(req.get('content-length') ?? 0);
  const streamed = req.get('transfer-encoding') !== undefined;
  if (req.body === undefined && length === 0 && !streamed) return next();
  return emptyObject(req, res, next);
}

export const validateFinalLink = validateBody({
  finalFileUrl: {
    type: 'string',
    required: true,
    minLength: 1,
    maxLength: 2048,
    message: 'Nhập đường dẫn HTTPS hợp lệ.',
  },
});

const timeOf = (value) => {
  if (typeof value !== 'string' || !VN_TIME.test(value)) return null;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return null;
  // Date normalizes impossible dates and 24:00; require the original Vietnam calendar time.
  const canonical = value.length === 22 ? `${value.slice(0, 16)}:00+07:00` : value;
  return vnParts(parsed).iso === canonical ? parsed : null;
};

function validateItem(raw, index, fields) {
  const at = (field) => `items[${index}].${field}`;
  if (!isPlainObject(raw)) {
    fields[`items[${index}]`] = 'Khung giờ không hợp lệ.';
    return;
  }
  for (const key of Object.keys(raw)) {
    if (!['resources', 'start', 'end'].includes(key)) fields[at(key)] = UNSUPPORTED;
  }
  const { resources } = raw;
  if (
    !Array.isArray(resources) ||
    resources.length === 0 ||
    resources.length > MAX_RESOURCES ||
    new Set(resources).size !== resources.length ||
    !resources.every((r) => typeof r === 'string' && RESOURCE.test(r))
  ) {
    fields[at('resources')] = 'Danh sách người và phòng không hợp lệ.';
  }
  const start = timeOf(raw.start);
  const end = timeOf(raw.end);
  if (!start) fields[at('start')] = 'Giờ không đúng định dạng.';
  if (!end) fields[at('end')] = 'Giờ không đúng định dạng.';
  else if (start && end <= start) fields[at('end')] = 'Giờ kết thúc phải sau giờ bắt đầu.';
}

/** The body of a schedule change: exactly `items`, each exactly `resources`, `start`, `end`. */
export function validateSchedule(req, _res, next) {
  if (req.is('json') === false) {
    throw validationFailed({}, 'Nội dung gửi lên phải là JSON (Content-Type: application/json).');
  }
  const body = req.body ?? {};
  if (!isPlainObject(body))
    throw validationFailed({}, 'Nội dung gửi lên phải là một đối tượng JSON.');
  const fields = {};
  for (const key of Object.keys(body)) if (key !== 'items') fields[key] = UNSUPPORTED;
  const { items } = body;
  if (!Array.isArray(items) || items.length === 0) fields.items = 'Nhập ít nhất một khung giờ.';
  else if (items.length > MAX_ITEMS) fields.items = 'Tối đa 10 khung giờ.';
  else items.forEach((raw, index) => validateItem(raw, index, fields));
  reject(fields);
  next();
}

// Lower case only, as the contract and the CHECK of bookings.final_link ask.
const isHttpsUrl = (value) => {
  if (!/^https:\/\//.test(value) || !URL.canParse(value)) return false;
  const url = new URL(value);
  return url.protocol === 'https:' && url.hostname !== '';
};

/** POST /api/admin/bookings */
export async function create(req, res) {
  const { conversationId, assignments } = req.body;
  res
    .status(201)
    .json({ booking: await service.create(ctx(req), { conversationId, assignments }) });
}

/** GET /api/admin/bookings */
export async function list(req, res) {
  res.json({ bookings: await service.list(ctx(req)) });
}

/** GET /api/admin/bookings/{code} */
export async function detail(req, res) {
  res.json({ booking: await service.detail(ctx(req), req.params.code) });
}

/** PATCH /api/admin/bookings/{code}/schedule */
export async function schedule(req, res) {
  const items = req.body.items.map(({ resources, start, end }) => ({ resources, start, end }));
  res.json({ booking: await service.reschedule(ctx(req), req.params.code, items) });
}

/** POST /api/admin/bookings/{code}/cancel */
export async function cancel(req, res) {
  res.json({ booking: await service.cancel(ctx(req), req.params.code) });
}

/** PUT /api/admin/bookings/{code}/final-link */
export async function finalLink(req, res) {
  const url = req.body.finalFileUrl;
  if (!isHttpsUrl(url)) throw validationFailed({ finalFileUrl: 'Nhập đường dẫn HTTPS hợp lệ.' });
  res.json({ booking: await service.saveFinalLink(ctx(req), req.params.code, url) });
}
