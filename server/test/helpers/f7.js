import { before, beforeEach, after } from 'node:test';
import { randomBytes, createHmac } from 'node:crypto';
import assert from 'node:assert/strict';
import { seededTestDb, startTestServer, tokenFor } from './index.js';
import { seed } from '../../db/seed/index.js';

export const gatewayEnv = {
  VNP_TMN_CODE: 'F7TEST',
  VNP_HASH_SECRET: randomBytes(32).toString('hex'),
  VNP_URL: 'https://sandbox.vnpayment.vn/paymentv2/vpcpay.html',
  VNP_RETURN_URL: 'http://localhost:4173/ket-qua-thanh-toan',
};
const encode = (value) => encodeURIComponent(value).replace(/%20/g, '+');

// Independent test-side signature, never a call to the production verifier.
export function signedReturn(url, overrides = {}, secret = gatewayEnv.VNP_HASH_SECRET) {
  const request = new URL(url).searchParams;
  const fields = {
    vnp_TmnCode: request.get('vnp_TmnCode'),
    vnp_TxnRef: request.get('vnp_TxnRef'),
    vnp_Amount: request.get('vnp_Amount'),
    vnp_ResponseCode: '00',
    vnp_TransactionStatus: '00',
    vnp_TransactionNo: '12345678',
    vnp_PayDate: request.get('vnp_CreateDate'),
    vnp_OrderInfo: request.get('vnp_OrderInfo'),
    vnp_BankCode: 'NCB',
    vnp_CardType: 'ATM',
    ...overrides,
  };
  const data = Object.keys(fields)
    .sort()
    .map((key) => encode(key) + '=' + encode(fields[key]))
    .join('&');
  fields.vnp_SecureHash = createHmac('sha512', secret).update(data).digest('hex');
  return new URLSearchParams(fields).toString();
}

export function useF7() {
  const state = { db: null, server: null, instant: null };
  before(async () => {
    state.db = await seededTestDb();
    state.server = await startTestServer({
      db: state.db,
      now: () => new Date(state.instant),
      env: gatewayEnv,
    });
  });
  beforeEach(async () => {
    state.instant = '2026-10-23T14:00:00+07:00';
    await seed(state.db);
  });
  after(async () => {
    await state.server?.close();
    await state.db?.end();
  });
  state.create = async (code = 'GS-1024', type = 'deposit', name = 'linh') => {
    const res = await state.server.request('POST', '/api/payments', {
      token: tokenFor(name),
      body: { bookingCode: code, type },
    });
    assert.equal(res.status, 201, JSON.stringify(res.body));
    return res.body;
  };
  state.confirm = (parameters, name = 'linh') =>
    state.server.request('POST', '/api/payments/vnpay/confirm', {
      token: tokenFor(name),
      body: { parameters },
    });
  state.read = (path, name = 'linh') =>
    state.server.request('GET', path, { token: tokenFor(name) });
  return state;
}
