import { test } from 'node:test';
import assert from 'node:assert/strict';
import { useF7, signedReturn } from './helpers/f7.js';

const f = useF7();
test('F7 reopening a pending payment returns the original signed URL without extending the deadline', async () => {
  const p = await f.create();
  f.instant = '2026-10-23T14:05:00+07:00';
  const read = await f.read('/api/payments/' + p.payment.id);
  assert.equal(read.body.redirectUrl, p.redirectUrl);
  assert.equal(read.body.payment.expiresAt, p.payment.expiresAt);
});

test('F7 a replay identifies the owned payment so the browser can recover by reading it', async () => {
  const p = await f.create();
  const result = signedReturn(p.redirectUrl);
  assert.equal((await f.confirm(result)).status, 200);
  const replay = await f.confirm(result);
  assert.equal(replay.status, 409);
  assert.equal(replay.body.error.details.paymentId, p.payment.id);
  assert.equal((await f.read('/api/payments/' + p.payment.id)).body.redirectUrl, null);
});
