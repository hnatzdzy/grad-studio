import * as service from '../services/bookings-customer.js';
import { ctxOf, readFields, checkFields } from './f7-input.js';
export async function list(req, res) {
  checkFields(readFields(req));
  res.json(await service.list(ctxOf(req)));
}
export async function detail(req, res) {
  const fields = readFields(req);
  if (!/^GS-[0-9]{4,}$/.test(req.params.code)) fields.code = 'Mã booking không đúng định dạng.';
  checkFields(fields);
  res.json(await service.detail(ctxOf(req), req.params.code));
}
