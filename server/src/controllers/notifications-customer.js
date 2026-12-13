import { ctxOf, readFields, bodyFields, checkFields } from './f7-input.js';
import { validationFailed } from '../errors.js';
import * as service from '../services/notifications-customer.js';
const validId = (value) => typeof value === 'string' && /^rem-\d+$/.test(value);
export async function list(req, res) {
  checkFields(readFields(req));
  res.json(await service.list(ctxOf(req)));
}
export async function read(req, res) {
  checkFields(readFields(req));
  if (!validId(req.params.id)) throw validationFailed({ id: 'Mã thông báo chưa hợp lệ.' });
  const { notifications } = await service.mark(ctxOf(req), [req.params.id]);
  res.json({ notification: notifications.find((n) => n.id === req.params.id) });
}
export async function readAll(req, res) {
  const fields = bodyFields(req, ['ids']);
  const ids = req.body.ids;
  if (
    !Array.isArray(ids) ||
    ids.length > 100 ||
    !ids.every(validId) ||
    new Set(ids).size !== ids.length
  )
    fields.ids = 'Chọn tối đa 100 thông báo hợp lệ, không trùng nhau.';
  checkFields(fields);
  res.json(await service.mark(ctxOf(req), ids));
}
