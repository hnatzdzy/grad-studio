import * as service from '../services/payments.js';
import { zaloReference } from '../services/zalopay.js';
import { ctxOf, readFields, bodyFields, checkFields } from './f7-input.js';
export async function create(req, res) {
  const fields = bodyFields(req, ['bookingCode', 'type', 'provider']);
  const { bookingCode, type, provider = 'vnpay' } = req.body;
  if (bookingCode === undefined || bookingCode === '')
    fields.bookingCode = 'Chọn booking cần thanh toán.';
  else if (typeof bookingCode !== 'string' || !/^GS-[0-9]{4,}$/.test(bookingCode))
    fields.bookingCode = 'Mã booking không đúng định dạng.';
  if (!['deposit', 'remaining'].includes(type))
    fields.type = 'Chọn loại thanh toán: cọc hoặc phần còn lại.';
  if (!['vnpay', 'zalopay'].includes(provider)) fields.provider = 'Chọn VNPay hoặc ZaloPay.';
  checkFields(fields);
  res.status(201).json(await service.create(ctxOf(req), { bookingCode, type, provider }, req.ip));
}
export function providers(req, res) {
  checkFields(readFields(req));
  res.json(service.providers(req.app.locals.config));
}
export async function read(req, res) {
  const fields = readFields(req);
  if (!/^pay-[0-9]+$/.test(req.params.id)) fields.id = 'Mã khoản thanh toán không đúng định dạng.';
  checkFields(fields);
  res.json(await service.read(ctxOf(req), req.params.id));
}
export async function confirm(req, res) {
  const fields = bodyFields(req, ['parameters']);
  if (
    typeof req.body.parameters !== 'string' ||
    !req.body.parameters ||
    req.body.parameters.length > 8192
  ) {
    fields.parameters = 'Không xác minh được kết quả thanh toán.';
  }
  checkFields(fields);
  res.json(await service.confirm(ctxOf(req), req.body.parameters));
}
export async function confirmZaloPay(req, res) {
  const fields = bodyFields(req, ['reference']);
  if (typeof req.body.reference !== 'string' || !zaloReference.test(req.body.reference))
    fields.reference = 'Mã giao dịch ZaloPay không hợp lệ.';
  checkFields(fields);
  res.json(await service.confirmZaloPay(ctxOf(req), req.body.reference));
}
