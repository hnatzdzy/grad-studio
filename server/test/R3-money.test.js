import { test } from 'node:test';
import assert from 'node:assert/strict';
import { useF7 } from './helpers/f7.js';
import { tokenFor, setBookingState } from './helpers/index.js';

const f = useF7();
test('R3 deposit uses the agreed price and signs the gateway amount in hundredths', async () => {
  const result = await f.create();
  assert.equal(result.payment.amount, 540000);
  assert.equal(new URL(result.redirectUrl).searchParams.get('vnp_Amount'), '54000000');
  const booking = (await f.read('/api/bookings/GS-1024')).body.booking;
  assert.deepEqual([booking.price, booking.deposit, booking.remaining], [1800000, 540000, 1260000]);
  assert.equal(booking.status, 'Chờ cọc 30%');
});

test('R3 refuses client amounts, prices, roles and malformed creation fields', async () => {
  for (const extra of [{ amount: 1 }, { price: 1 }, { role: 'admin' }]) {
    const res = await f.server.request('POST', '/api/payments', {
      token: tokenFor('linh'),
      body: { bookingCode: 'GS-1024', type: 'deposit', ...extra },
    });
    assert.equal(res.status, 400);
    assert.equal(
      res.body.error.details.fields[Object.keys(extra)[0]],
      'Trường này không được hỗ trợ.',
    );
  }
  for (const body of [
    {},
    { bookingCode: 'wrong', type: 'other' },
    { bookingCode: { $ne: null }, type: 'deposit' },
  ]) {
    const res = await f.server.request('POST', '/api/payments', { token: tokenFor('linh'), body });
    assert.equal(res.status, 400);
  }
  assert.equal(
    (await f.db.query("SELECT count(*)::int n FROM payments WHERE booking_code = 'GS-1024'"))
      .rows[0].n,
    0,
  );
  await f.create();
});

test('R3 remaining uses the snapshot, not a changed catalogue price', async () => {
  await setBookingState(f.db, 'GS-1024', {
    status: 'Đã đặt lịch',
    shootDone: true,
    photosChosen: true,
  });
  await f.db.query('UPDATE packages SET price = $1 WHERE id = $2', [
    9999999,
    'pkg-tot-nghiep-premium',
  ]);
  const result = await f.create('GS-1024', 'remaining');
  assert.equal(result.payment.amount, 1260000);
});
