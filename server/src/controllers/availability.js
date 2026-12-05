// Parses the requests of docs/api/availability.md, with the field messages of its tables, and
// shapes the answers. The clash check is the shared checkClash; it is never rewritten here.
import { validationFailed } from '../errors.js';
import * as repository from '../repositories/availability.js';
import { checkClash } from '../services/availability.js';
import { vnParts } from '../time.js';

const UNSUPPORTED = 'Trường này không được hỗ trợ.';
const RESOURCE = /^(staff|room):[a-z0-9-]+$/;
// ISO 8601 with the +07:00 offset, as the contract writes every time.
const VN_TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?\+07:00$/;
const MAX_ITEMS = 10;
const MAX_RESOURCES = 5;

const isPlainObject = (value) =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

// Only `mode` (the mock's mode switch) may be in the query; it is accepted and ignored.
function refuseQuery(req) {
  const fields = {};
  for (const key of Object.keys(req.query)) {
    if (key !== 'mode') fields[key] = UNSUPPORTED;
  }
  return fields;
}

const timeOf = (value) => {
  if (typeof value !== 'string' || !VN_TIME.test(value)) return null;
  const time = new Date(value);
  if (Number.isNaN(time.getTime())) return null;
  // Date normalizes impossible dates and 24:00; require the original Vietnam calendar time.
  const canonical = value.length === 22 ? `${value.slice(0, 16)}:00+07:00` : value;
  return vnParts(time).iso === canonical ? time : null;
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
  if (!Array.isArray(resources) || resources.length === 0) {
    fields[at('resources')] = 'Chọn ít nhất một người hoặc phòng.';
  } else if (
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

/** GET /api/availability/resources */
export async function listResources(req, res) {
  const fields = refuseQuery(req);
  if (Object.keys(fields).length > 0) throw validationFailed(fields);
  const rows = await repository.listResources(req.app.locals.db);
  res.json({
    staff: rows
      .filter((r) => r.key.startsWith('staff:'))
      .map((r) => ({ resource: r.key, name: r.name, userId: r.user_id, jobs: r.jobs })),
    rooms: rows
      .filter((r) => r.key.startsWith('room:'))
      .map((r) => ({ resource: r.key, name: r.name })),
  });
}

/** POST /api/availability/check */
export async function check(req, res) {
  if (req.is('json') === false) {
    throw validationFailed({}, 'Nội dung gửi lên không phải JSON hợp lệ.');
  }
  const body = req.body ?? {};
  if (!isPlainObject(body)) throw validationFailed({});
  const fields = refuseQuery(req);
  for (const key of Object.keys(body)) {
    if (key !== 'items') fields[key] = UNSUPPORTED;
  }
  const { items } = body;
  if (!Array.isArray(items) || items.length === 0) {
    fields.items = 'Nhập ít nhất một khung giờ.';
  } else if (items.length > MAX_ITEMS) {
    fields.items = 'Tối đa 10 khung giờ.';
  } else {
    items.forEach((raw, index) => validateItem(raw, index, fields));
  }
  if (Object.keys(fields).length > 0) throw validationFailed(fields);

  res.json(await checkClash({ db: req.app.locals.db }, { items }));
}
