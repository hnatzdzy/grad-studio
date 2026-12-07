import { createHmac, timingSafeEqual } from 'node:crypto';
import { AppError, validationFailed } from '../errors.js';
import { vnParts } from '../time.js';

const INVALID = 'Không xác minh được kết quả thanh toán.';
const invalid = () => validationFailed({ parameters: INVALID });
const encode = (value) => encodeURIComponent(value).replace(/%20/g, '+');
const canonical = (fields) =>
  Object.keys(fields)
    .sort()
    .filter((key) => key !== 'vnp_SecureHash' && key !== 'vnp_SecureHashType')
    .map((key) => encode(key) + '=' + encode(fields[key]))
    .join('&');
const signature = (fields, secret) =>
  createHmac('sha512', secret).update(canonical(fields)).digest('hex');

export function gatewayConfig(config) {
  const gateway = config.gateway;
  if (!gateway?.tmnCode || !gateway?.hashSecret) {
    throw new AppError(503, 'INTERNAL', 'Chưa cấu hình cổng thanh toán. Vui lòng liên hệ studio.');
  }
  try {
    const url = new URL(gateway.url);
    const returnUrl = new URL(gateway.returnUrl);
    if (
      url.origin !== 'https://sandbox.vnpayment.vn' ||
      url.pathname !== '/paymentv2/vpcpay.html' ||
      url.username ||
      url.password ||
      url.search ||
      url.hash ||
      !['http:', 'https:'].includes(returnUrl.protocol) ||
      returnUrl.username ||
      returnUrl.password
    )
      throw new Error();
  } catch {
    throw new AppError(503, 'INTERNAL', 'Chưa cấu hình cổng thanh toán. Vui lòng liên hệ studio.');
  }
  return gateway;
}

const stamp = (date) => vnParts(date).iso.replace(/[-:T]/g, '').slice(0, 14);

/** Signed sandbox URL; the payment and gateway share the actual order timestamps. */
export function paymentUrl(config, payment, merchantRef, ip, now = new Date()) {
  const gateway = gatewayConfig(config);
  const fields = {
    vnp_Version: '2.1.0',
    vnp_Command: 'pay',
    vnp_TmnCode: gateway.tmnCode,
    vnp_Amount: String(payment.amount * 100),
    vnp_CurrCode: 'VND',
    vnp_TxnRef: merchantRef,
    vnp_OrderInfo: 'GradStudio ' + payment.bookingCode + ' ' + payment.type,
    vnp_OrderType: 'other',
    vnp_Locale: 'vn',
    vnp_ReturnUrl: gateway.returnUrl,
    vnp_IpAddr:
      ip?.replace(/^::ffff:/, '') === '::1'
        ? '127.0.0.1'
        : ip?.replace(/^::ffff:/, '') || '127.0.0.1',
    vnp_CreateDate: stamp(now),
    vnp_ExpireDate: stamp(new Date(now.getTime() + (gateway.paymentTtlSeconds ?? 900) * 1000)),
  };
  return (
    gateway.url +
    '?' +
    canonical(fields) +
    '&vnp_SecureHash=' +
    signature(fields, gateway.hashSecret)
  );
}

const REQUIRED = [
  'vnp_TmnCode',
  'vnp_TxnRef',
  'vnp_Amount',
  'vnp_ResponseCode',
  'vnp_TransactionStatus',
  'vnp_TransactionNo',
  'vnp_PayDate',
  'vnp_OrderInfo',
  'vnp_BankCode',
  'vnp_CardType',
  'vnp_SecureHash',
];
const OPTIONAL = ['vnp_BankTranNo', 'vnp_SecureHashType', 'vnp_CurrCode'];

/** Verify before looking up or mutating any payment. Never trust a browser success flag. */
export function verifyReturn(config, parameters) {
  if (typeof parameters !== 'string' || !parameters || parameters.length > 8192) throw invalid();
  const params = new URLSearchParams(parameters.replace(/^\?/, ''));
  const fields = {};
  for (const [key, value] of params) {
    if (
      Object.hasOwn(fields, key) ||
      ![...REQUIRED, ...OPTIONAL].includes(key) ||
      value.length > 512
    )
      throw invalid();
    fields[key] = value;
  }
  if (REQUIRED.some((key) => !fields[key])) throw invalid();
  if (
    !/^[a-fA-F0-9]{128}$/.test(fields.vnp_SecureHash) ||
    !/^[0-9]{1,14}$/.test(fields.vnp_Amount) ||
    !/^[A-Za-z0-9]{1,100}$/.test(fields.vnp_TxnRef) ||
    !/^\d{2}$/.test(fields.vnp_ResponseCode) ||
    !/^\d{2}$/.test(fields.vnp_TransactionStatus) ||
    !/^\d{1,30}$/.test(fields.vnp_TransactionNo) ||
    !/^\d{14}$/.test(fields.vnp_PayDate) ||
    (fields.vnp_CurrCode && fields.vnp_CurrCode !== 'VND') ||
    (fields.vnp_SecureHashType && fields.vnp_SecureHashType !== 'HmacSHA512')
  )
    throw invalid();
  const gateway = gatewayConfig(config);
  const expected = Buffer.from(signature(fields, gateway.hashSecret), 'hex');
  if (
    fields.vnp_TmnCode !== gateway.tmnCode ||
    !timingSafeEqual(expected, Buffer.from(fields.vnp_SecureHash, 'hex'))
  )
    throw invalid();
  return {
    fields,
    reference: fields.vnp_TxnRef,
    amount: Number(fields.vnp_Amount),
    success: fields.vnp_ResponseCode === '00' && fields.vnp_TransactionStatus === '00',
  };
}
export const invalidReturn = invalid;
