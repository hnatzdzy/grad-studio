import { createHmac } from 'node:crypto';
import { AppError } from '../errors.js';
import { vnParts } from '../time.js';

const api = 'https://sb-openapi.zalopay.vn';
const checkoutOrigins = ['https://sbgateway.zalopay.vn', 'https://qcgateway.zalopay.vn'];
export const zaloReference = /^\d{6}_[0-9a-f]{32}$/;
const unavailable = () =>
  new AppError(503, 'INTERNAL', 'Chưa mở được ZaloPay. Vui lòng thử lại hoặc chọn cổng khác.');
export const unchecked = () =>
  new AppError(503, 'INTERNAL', 'Chưa xác minh được giao dịch ZaloPay. Vui lòng thử lại.');

export function configured(config) {
  const settings = config.zalopay;
  if (!settings?.key1 || !/^[1-9]\d{0,9}$/.test(settings.appId ?? '')) return false;
  if (Number(settings.appId) > 2147483647) return false;
  try {
    const url = new URL(settings.returnUrl);
    return ['http:', 'https:'].includes(url.protocol) && !url.username && !url.password;
  } catch {
    return false;
  }
}

function settingsFor(config) {
  if (!configured(config))
    throw new AppError(503, 'INTERNAL', 'Chưa cấu hình cổng thanh toán. Vui lòng liên hệ studio.');
  return config.zalopay;
}

function signed(key, fields) {
  return createHmac('sha256', key).update(fields.join('|')).digest('hex');
}

async function post(path, input, failure) {
  try {
    const response = await fetch(api + path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
      redirect: 'error',
      signal: AbortSignal.timeout(6000),
    });
    if (!response.ok) throw failure();
    if (path !== '/v2/query') return await response.json();
    // Node 22 exposes the original numeric token even when Number rounded it.
    return JSON.parse(await response.text(), (key, value, context) =>
      key === 'zp_trans_id' && typeof value === 'number' ? context.source : value,
    );
  } catch {
    throw failure();
  }
}

function safeCheckout(value) {
  try {
    const url = new URL(value);
    return (
      checkoutOrigins.includes(url.origin) &&
      !url.username &&
      !url.password &&
      ['/openinapp', '/pay'].includes(url.pathname)
    );
  } catch {
    return false;
  }
}

export async function createOrder(config, { bookingCode, amount, userId, reference }) {
  const { appId, key1, returnUrl, paymentTtlSeconds = 900 } = settingsFor(config);
  // Match the contract's second precision while keeping a millisecond Unix timestamp.
  const appTime = Math.floor(Date.now() / 1000) * 1000;
  const date = vnParts(appTime).isoDate.slice(2).replaceAll('-', '');
  const order = {
    app_id: Number(appId),
    app_trans_id: date + '_' + reference,
    app_user: userId,
    amount,
    app_time: appTime,
    expire_duration_seconds: paymentTtlSeconds,
    description: 'GradStudio ' + bookingCode,
    bank_code: '',
    item: '[]',
    embed_data: JSON.stringify({
      redirecturl: returnUrl,
      preferred_payment_method: ['zalopay_wallet'],
    }),
  };
  order.mac = signed(key1, [
    order.app_id,
    order.app_trans_id,
    order.app_user,
    order.amount,
    order.app_time,
    order.embed_data,
    order.item,
  ]);
  const result = await post('/v2/create', order, unavailable);
  if (result?.return_code !== 1 || !safeCheckout(result.order_url)) throw unavailable();
  return {
    reference: order.app_trans_id,
    redirectUrl: result.order_url,
    gatewayCreatedAt: new Date(appTime),
    gatewayExpiresAt: new Date(appTime + paymentTtlSeconds * 1000),
  };
}

export async function queryOrder(config, reference, expectedAmount) {
  const { appId, key1 } = settingsFor(config);
  const result = await post(
    '/v2/query',
    {
      app_id: Number(appId),
      app_trans_id: reference,
      mac: signed(key1, [appId, reference, key1]),
    },
    unchecked,
  );
  if (result?.return_code === 3) return { pending: true };
  if (result?.return_code === 2 && result.is_processing === false) {
    // Merchant/authentication and upstream failures are not final user payment outcomes.
    const code = result.sub_return_code;
    if ([-53, -54, -92, -101, -401, -402, -403, -405, -429, -500].includes(code)) throw unchecked();
    return {
      success: false,
      amount: expectedAmount,
      fields: { returnCode: 2, subReturnCode: code },
    };
  }
  if (
    result?.return_code !== 1 ||
    result.is_processing === true ||
    !Number.isSafeInteger(result.amount) ||
    result.amount !== expectedAmount ||
    typeof result.zp_trans_id !== 'string' ||
    !/^\d{1,30}$/.test(result.zp_trans_id)
  )
    throw unchecked();
  return {
    success: true,
    amount: result.amount,
    fields: { returnCode: 1, amount: result.amount, transactionId: result.zp_trans_id },
  };
}
