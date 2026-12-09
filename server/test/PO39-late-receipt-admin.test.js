// R8 as clarified by PO 35, PO 38 and PO 39 (bookings-admin.md, "Late receipts"): a verified gateway
// success that arrives after the deadline is shown on the Admin booking detail with its amount, label
// and the refund note, and is never counted as paid. A deposit kept after a clash is a real payment.
// Every receipt here comes from the real F7 VNPay flow, signed with the test key after the deadline.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { setBookingState, tokenFor } from './helpers/index.js';
import { useF7, signedReturn } from './helpers/f7.js';

const f = useF7();
const initial = '2026-10-23T14:00:00+07:00';
const NOTE =
  'Studio hoàn tiền khoản này cho khách ngoài hệ thống. Khoản này không được tính vào cọc hay phần 70% đã thanh toán.';
const PAYMENT_KEYS = [
  'amount',
  'bookingCode',
  'createdAt',
  'expiresAt',
  'id',
  'lateReceipt',
  'settledAt',
  'status',
  'type',
];
const RECEIPT_KEYS = ['amount', 'label', 'note', 'provider', 'receivedAt', 'transactionId'];

const adminDetail = (code = 'GS-1024', name = 'thao') =>
  f.server.request('GET', '/api/admin/bookings/' + code, { token: tokenFor(name) });

async function detail(code = 'GS-1024') {
  const res = await adminDetail(code);
  assert.equal(res.status, 200, res.text);
  return res.body.booking;
}

const paid = (booking, type) =>
  booking.payments
    .filter((p) => p.type === type && p.status === 'Đã thanh toán')
    .reduce((sum, p) => sum + p.amount, 0);

async function stored(id) {
  return (await f.db.query('SELECT status, gateway_response FROM payments WHERE id = $1', [id]))
    .rows[0];
}

// Confirms an attempt once its deadline has passed; Payments answers 409 and keeps the receipt.
async function confirmLate(p, overrides = {}) {
  f.instant = p.payment.expiresAt;
  const res = await f.confirm(signedReturn(p.redirectUrl, overrides));
  assert.equal(res.status, 409, res.text);
  assert.ok((await stored(p.payment.id)).gateway_response.lateReceipt, 'receipt recorded');
  return res;
}

test('R8 PO39 a late deposit shows its verified receipt on the Admin detail and is not counted', async () => {
  const p = await f.create();
  await confirmLate(p, { vnp_TransactionNo: '14822011' });
  const booking = await detail();
  assert.equal(booking.status, 'Chờ cọc 30%');
  assert.equal(paid(booking, 'deposit'), 0);
  const payment = booking.payments.find((x) => x.id === p.payment.id);
  assert.equal(payment.status, 'Thất bại');
  const { receivedAt, ...receipt } = payment.lateReceipt;
  assert.deepEqual(receipt, {
    amount: 540000,
    provider: 'vnpay',
    transactionId: '14822011',
    label: 'nhận sau hạn',
    note: NOTE,
  });
  assert.match(receivedAt, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\+07:00$/);
  const saved = (await stored(p.payment.id)).gateway_response.lateReceipt;
  assert.equal(Math.floor(Date.parse(saved.receivedAt) / 1000), Date.parse(receivedAt) / 1000);
});

test('R8 PO39 an old late deposit keeps its receipt while only the new paid deposit counts', async () => {
  const old = await f.create();
  f.instant = old.payment.expiresAt;
  assert.equal((await f.read('/api/payments/' + old.payment.id)).body.payment.status, 'Thất bại');
  f.instant = initial;
  const fresh = await f.create();
  assert.equal((await f.confirm(signedReturn(fresh.redirectUrl))).status, 200);
  await confirmLate(old, { vnp_TransactionNo: '87654321' });
  const booking = await detail();
  assert.equal(booking.status, 'Đã đặt lịch');
  assert.equal(paid(booking, 'deposit'), 540000);
  const oldOut = booking.payments.find((x) => x.id === old.payment.id);
  const freshOut = booking.payments.find((x) => x.id === fresh.payment.id);
  assert.equal(oldOut.status, 'Thất bại');
  assert.equal(oldOut.lateReceipt.amount, 540000);
  assert.equal(oldOut.lateReceipt.transactionId, '87654321');
  assert.equal(oldOut.lateReceipt.label, 'nhận sau hạn');
  assert.equal(oldOut.lateReceipt.note, NOTE);
  assert.equal(freshOut.status, 'Đã thanh toán');
  assert.equal(freshOut.lateReceipt, null);
});

test('R8 PO39 a late remaining payment never makes the booking fully paid', async () => {
  await setBookingState(f.db, 'GS-1024', {
    status: 'Đã đặt lịch',
    shootDone: true,
    photosChosen: true,
  });
  const before = await detail();
  const p = await f.create('GS-1024', 'remaining');
  await confirmLate(p);
  const booking = await detail();
  assert.equal(booking.status, before.status);
  assert.equal(paid(booking, 'remaining'), 0);
  assert.equal(paid(booking, 'deposit'), paid(before, 'deposit'));
  const payment = booking.payments.find((x) => x.id === p.payment.id);
  assert.equal(payment.status, 'Thất bại');
  assert.equal(payment.lateReceipt.amount, 1260000);
  assert.equal(payment.lateReceipt.label, 'nhận sau hạn');
  assert.equal(payment.lateReceipt.note, NOTE);
});

test('R8 PO38 a deposit kept after a clash is paid, counted and has no late receipt', async () => {
  const p = await f.create();
  // Admin books GS-1023 (its deposit is paid) into GS-1024's agreed slot, so the slot is taken.
  const on24 = (hour) => `2026-10-24T${hour}:00+07:00`;
  const move = await f.server.request('PATCH', '/api/admin/bookings/GS-1023/schedule', {
    token: tokenFor('thao'),
    body: {
      items: [
        { resources: ['staff:mai'], start: on24('13:00'), end: on24('14:00') },
        { resources: ['staff:tuan', 'room:phong-b'], start: on24('14:00'), end: on24('16:00') },
      ],
    },
  });
  assert.equal(move.status, 200, move.text);
  assert.equal(move.body.booking.status, 'Đã đặt lịch');
  const res = await f.confirm(signedReturn(p.redirectUrl));
  assert.equal(res.status, 409, res.text);
  assert.equal(res.body.error.code, 'SLOT_CLASH');
  const booking = await detail();
  assert.equal(booking.status, 'Chờ cọc 30%');
  assert.equal(paid(booking, 'deposit'), 540000);
  const payment = booking.payments.find((x) => x.id === p.payment.id);
  assert.equal(payment.status, 'Đã thanh toán');
  assert.equal(payment.lateReceipt, null);
});

test('R8 PO39 the Admin payment exposes no other field of the stored gateway record', async () => {
  const p = await f.create();
  await confirmLate(p);
  // Sentinels in the stored record, at the top level and inside the receipt, so this test does not
  // depend on which raw gateway fields F7 happens to keep there.
  await f.db.query(
    `UPDATE payments SET gateway_response = jsonb_set(
       gateway_response || jsonb_build_object($2::text, $3::text),
       ARRAY['lateReceipt', $4::text], to_jsonb($5::text))
     WHERE id = $1`,
    [p.payment.id, 'reviewTopSecret', 'TOP-SENTINEL', 'reviewRawSecret', 'RAW-SENTINEL'],
  );
  const record = (await stored(p.payment.id)).gateway_response;
  assert.equal(record.reviewTopSecret, 'TOP-SENTINEL');
  assert.equal(record.lateReceipt.reviewRawSecret, 'RAW-SENTINEL');
  const extra = Object.keys(record.lateReceipt).filter((k) => !RECEIPT_KEYS.includes(k));
  const res = await adminDetail();
  assert.equal(res.status, 200, res.text);
  for (const payment of res.body.booking.payments) {
    assert.deepEqual(Object.keys(payment).sort(), PAYMENT_KEYS);
    if (payment.lateReceipt !== null)
      assert.deepEqual(Object.keys(payment.lateReceipt).sort(), RECEIPT_KEYS);
  }
  const hidden = [
    ...Object.keys(record).filter((k) => k !== 'lateReceipt'),
    ...extra,
    'redirectUrl',
    'gateway',
  ];
  for (const key of new Set(hidden)) assert.ok(!res.text.includes(`"${key}"`), key);
  for (const value of ['TOP-SENTINEL', 'RAW-SENTINEL']) assert.ok(!res.text.includes(value), value);
  assert.ok(!res.text.includes(record.lateReceipt.vnp_SecureHash ?? '\u0000'), 'signature');
});

test('R8 PO39 the Admin list carries the same late receipt as the detail', async () => {
  const p = await f.create();
  await confirmLate(p, { vnp_TransactionNo: '14822013' });
  const res = await f.server.request('GET', '/api/admin/bookings', { token: tokenFor('thao') });
  assert.equal(res.status, 200, res.text);
  for (const booking of res.body.bookings)
    for (const payment of booking.payments)
      assert.deepEqual(Object.keys(payment).sort(), PAYMENT_KEYS, payment.id);
  const own = res.body.bookings.find((b) => b.code === 'GS-1024');
  const listed = own.payments.find((x) => x.id === p.payment.id);
  assert.equal(listed.lateReceipt?.transactionId, '14822013');
  assert.equal(listed.lateReceipt.note, NOTE);
  assert.deepEqual(own, await detail());
});

test('R8 PO39 cancelling keeps the late receipt in the Admin answer and counts nothing', async () => {
  const p = await f.create();
  await confirmLate(p, { vnp_TransactionNo: '14822012' });
  const res = await f.server.request('POST', '/api/admin/bookings/GS-1024/cancel', {
    token: tokenFor('thao'),
  });
  assert.equal(res.status, 200, res.text);
  const { booking } = res.body;
  assert.equal(booking.status, 'Đã hủy');
  assert.equal(paid(booking, 'deposit'), 0);
  const payment = booking.payments.find((x) => x.id === p.payment.id);
  assert.equal(payment.status, 'Thất bại');
  const { receivedAt, ...receipt } = payment.lateReceipt ?? {};
  assert.deepEqual(receipt, {
    amount: 540000,
    provider: 'vnpay',
    transactionId: '14822012',
    label: 'nhận sau hạn',
    note: NOTE,
  });
  assert.match(receivedAt, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\+07:00$/);
});

test('R8 PO39 only Admin reads a booking with a late receipt', async () => {
  const p = await f.create();
  await confirmLate(p);
  const admin = await adminDetail();
  assert.equal(admin.status, 200, admin.text);
  assert.ok(admin.body.booking.payments.some((x) => x.lateReceipt));
  for (const name of ['linh', 'mai', 'superadmin']) {
    const res = await adminDetail('GS-1024', name);
    assert.equal(res.status, 403, name + ' ' + res.text);
    assert.equal(res.body.error.code, 'FORBIDDEN');
    assert.ok(!res.text.includes('lateReceipt'), name);
  }
});
