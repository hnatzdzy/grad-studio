import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createOrder } from '../src/services/zalopay.js';
import { sandboxUrl } from '../../client/src/api/payments.js';

const config = {
  zalopay: {
    appId: '1234',
    key1: 'test-only-key',
    returnUrl: 'http://localhost:4176/ket-qua-thanh-toan',
  },
};
const request = {
  bookingCode: 'GS-1024',
  amount: 540000,
  userId: 'u-linh',
  reference: 'a'.repeat(32),
};

for (const url of [
  'https://sbgateway.zalopay.vn/openinapp?order=fixture',
  'https://qcgateway.zalopay.vn/openinapp?order=fixture',
  'https://qcgateway.zalopay.vn/pay?order=fixture',
]) {
  test('R8 client and server accept official sandbox checkout ' + url, async (t) => {
    t.mock.method(globalThis, 'fetch', async () =>
      Response.json({ return_code: 1, order_url: url }),
    );
    assert.equal((await createOrder(config, request)).redirectUrl, url);
    assert.equal(sandboxUrl(url, 'zalopay'), true);
  });
}

for (const url of [
  'http://qcgateway.zalopay.vn/openinapp',
  'https://qcgateway.zalopay.vn.attacker.test/openinapp',
  'https://attacker.test/openinapp',
  'https://u:p@qcgateway.zalopay.vn/openinapp',
  'https://qcgateway.zalopay.vn/untrusted',
]) {
  test('R8 client and server reject unsafe checkout ' + url, async (t) => {
    t.mock.method(globalThis, 'fetch', async () =>
      Response.json({ return_code: 1, order_url: url }),
    );
    await assert.rejects(createOrder(config, request));
    assert.equal(sandboxUrl(url, 'zalopay'), false);
  });
}
