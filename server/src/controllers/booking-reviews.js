import { validationFailed } from '../errors.js';
import * as service from '../services/booking-reviews.js';

const unsupported = 'Trường này không được hỗ trợ.';
const ctx = (req) => ({ db: req.app.locals.db, user: req.user, now: req.app.locals.now });
const check = (fields) => {
  if (Object.keys(fields).length) throw validationFailed(fields);
};
const hasBody = (req) =>
  req.body !== undefined ||
  Number(req.headers['content-length']) > 0 ||
  Boolean(req.headers['transfer-encoding']);

function privateFields(req) {
  const fields = Object.create(null);
  for (const key of Object.keys(req.query)) fields[key] = unsupported;
  if (!/^GS-[0-9]{4,}$/.test(req.params.code)) fields.code = 'Mã booking không đúng định dạng.';
  return fields;
}

export async function read(req, res) {
  const fields = privateFields(req);
  if (hasBody(req)) fields.body = 'Không gửi nội dung cho thao tác này.';
  check(fields);
  res.set('Cache-Control', 'private, no-store').json(await service.read(ctx(req), req.params.code));
}

export async function submit(req, res) {
  const fields = privateFields(req);
  const body = req.body;
  if (!req.is('application/json') || !body || typeof body !== 'object' || Array.isArray(body)) {
    fields.body = 'Nội dung phải là một đối tượng JSON.';
  } else {
    for (const key of Object.keys(body))
      if (!['rating', 'text'].includes(key)) fields[key] = unsupported;
    if (!Number.isInteger(body.rating) || body.rating < 1 || body.rating > 5)
      fields.rating = 'Chọn số sao từ 1 đến 5.';
    if (
      typeof body.text !== 'string' ||
      [...body.text.trim()].length < 1 ||
      [...body.text.trim()].length > 1000
    )
      fields.text = 'Nhập nhận xét từ 1 đến 1000 ký tự.';
  }
  check(fields);
  const result = await service.submit(ctx(req), req.params.code, {
    rating: body.rating,
    text: body.text.trim(),
  });
  res.status(201).set('Cache-Control', 'private, no-store').json(result);
}

export async function list(req, res) {
  const fields = Object.create(null);
  for (const key of Object.keys(req.query)) if (key !== 'serviceId') fields[key] = unsupported;
  const { serviceId } = req.query;
  if (
    serviceId !== undefined &&
    (typeof serviceId !== 'string' || !serviceId || [...serviceId].length > 100)
  )
    fields.serviceId = 'Mã dịch vụ chưa hợp lệ.';
  if (hasBody(req)) fields.body = 'Không gửi nội dung cho thao tác này.';
  check(fields);
  res.set('Cache-Control', 'no-store').json(await service.list(ctx(req), serviceId));
}
