import { test } from 'node:test';
import assert from 'node:assert/strict';
import { useF7, signedReturn } from './helpers/f7.js';
import { setBookingState } from './helpers/index.js';

const f = useF7();
const counts = async () =>
  (
    await f.db.query(
      "SELECT (SELECT count(*)::int FROM jobs WHERE booking_code = 'GS-1024') jobs, (SELECT count(*)::int FROM reminders WHERE booking_code = 'GS-1024' AND replaced_at IS NULL) reminders",
    )
  ).rows[0];

test('R4 creating an attempt holds nothing; verified deposit creates jobs and earliest reminder once', async () => {
  const p = await f.create();
  assert.deepEqual(await counts(), { jobs: 0, reminders: 0 });
  const answer = await f.confirm(signedReturn(p.redirectUrl));
  assert.equal(answer.status, 200);
  assert.equal(answer.body.booking.status, 'Đã đặt lịch');
  assert.deepEqual(await counts(), { jobs: 3, reminders: 1 });
  const reminders = (await f.read('/api/reminders')).body.reminders;
  const reminder = reminders.find((r) => r.bookingCode === 'GS-1024');
  assert.equal(reminder.sendAt, '2026-10-23T13:00:00+07:00');
  assert.deepEqual(reminder.channels, ['email', 'account']);
  assert.equal((await f.confirm(signedReturn(p.redirectUrl))).status, 409);
  assert.deepEqual(await counts(), { jobs: 3, reminders: 1 });
});

test('R4 clash after starting payment retains the paid deposit without booking, jobs or reminder', async () => {
  const p = await f.create();
  await f.db.query(
    'INSERT INTO busy_blocks (resource, start_at, end_at, note) VALUES ($1, $2, $3, $4)',
    [
      'staff:mai',
      '2026-10-24T13:00:00+07:00',
      '2026-10-24T14:00:00+07:00',
      'Another confirmed booking',
    ],
  );
  const res = await f.confirm(signedReturn(p.redirectUrl));
  assert.equal(res.status, 409);
  assert.equal(res.body.error.code, 'SLOT_CLASH');
  assert.equal(res.body.error.details.resource, 'staff:mai');
  assert.equal(res.body.error.details.paymentStatus, 'Đã thanh toán');
  assert.deepEqual(await counts(), { jobs: 0, reminders: 0 });
  const booking = (await f.read('/api/bookings/GS-1024')).body.booking;
  assert.equal(booking.status, 'Chờ cọc 30%');
  assert.equal(booking.payments[0].status, 'Đã thanh toán');
  const second = await f.server.request('POST', '/api/payments', {
    token: (await import('./helpers/index.js')).tokenFor('linh'),
    body: { bookingCode: 'GS-1024', type: 'deposit' },
  });
  assert.equal(second.status, 409);
});

test('R4 gateway failure leaves booking unreserved and allows a retry', async () => {
  const p = await f.create();
  const res = await f.confirm(
    signedReturn(p.redirectUrl, { vnp_ResponseCode: '24', vnp_TransactionStatus: '02' }),
  );
  assert.equal(res.status, 402);
  assert.deepEqual(await counts(), { jobs: 0, reminders: 0 });
  assert.equal((await f.read('/api/bookings/GS-1024')).body.booking.status, 'Chờ cọc 30%');
  assert.notEqual((await f.create()).payment.id, p.payment.id);
});

test('R4 half-open resource ranges and changed opening hours do not block a paid free slot', async () => {
  const p = await f.create();
  await f.db.query(
    'INSERT INTO busy_blocks (resource, start_at, end_at, note) VALUES ($1, $2, $3, $4)',
    ['staff:mai', '2026-10-24T12:00:00+07:00', '2026-10-24T13:00:00+07:00', 'Adjacent'],
  );
  await f.db.query('UPDATE settings SET opening_hours = $1 WHERE id = 1', [
    {
      weekday: { open: '08:00', close: '12:00' },
      weekend: { open: '08:00', close: '12:00' },
    },
  ]);
  assert.equal((await f.confirm(signedReturn(p.redirectUrl))).status, 200);
});

test('R4 concurrent deposits on different overlapping bookings reserve only one slot', async () => {
  await setBookingState(f.db, 'GS-1023', 'Chờ cọc 30%');
  await f.db.query("UPDATE bookings SET customer_id = 'u-customer2' WHERE code = 'GS-1023'");
  await f.db.query(
    "UPDATE booking_items target SET start_at = source.start_at, end_at = source.end_at FROM booking_items source WHERE target.booking_code = 'GS-1023' AND source.booking_code = 'GS-1024' AND target.position = source.position",
  );
  const a = await f.create();
  const b = await f.create('GS-1023', 'deposit', 'customer2');
  const results = await Promise.all([
    f.confirm(signedReturn(a.redirectUrl)),
    f.confirm(signedReturn(b.redirectUrl), 'customer2'),
  ]);
  assert.deepEqual(results.map((r) => r.status).sort(), [200, 409]);
  const bookings = (
    await f.db.query("SELECT status FROM bookings WHERE code IN ('GS-1023', 'GS-1024')")
  ).rows;
  assert.equal(bookings.filter((b) => b.status === 'Đã đặt lịch').length, 1);
  assert.equal(
    (
      await f.db.query(
        "SELECT count(*)::int n FROM payments WHERE booking_code IN ('GS-1023', 'GS-1024') AND status = 'Đã thanh toán'",
      )
    ).rows[0].n,
    2,
  );
});
