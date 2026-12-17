import assert from 'node:assert/strict';
import test from 'node:test';
import { bookingListState } from '../../client/src/pages/admin/bookingFilters.js';

const booking = (code, customerName, status, shootStatus, day, payments = []) => ({
  code,
  customerName,
  status,
  progress: { shootStatus },
  items: [{ start: day + 'T14:00:00+07:00', resources: ['staff:tuan', 'room:phong-b'] }],
  // Every attempt here is a deposit; the API always sends the type (docs/api/bookings-admin.md).
  payments: payments.map((status) => ({ type: 'deposit', status })),
});
const samples = [
  booking('GS-1020', 'Nguyễn Thùy Linh', 'Đã đặt lịch', 'Hoàn thành', '2026-10-17', [
    'Đã thanh toán',
  ]),
  booking('GS-1021', 'Đặng An', 'Chờ cọc 30%', null, '2026-10-21', ['Chờ thanh toán']),
  booking('GS-1022', 'An', 'Đã đặt lịch', 'Hoàn thành', '2026-10-22', ['Đã thanh toán']),
  booking('GS-1023', 'An', 'Chờ cọc 30%', null, '2026-10-24', ['Đã thanh toán']),
  booking('GS-1024', 'Nguyễn Thùy Linh', 'Đã đặt lịch', 'Chưa bắt đầu', '2026-10-24', [
    'Thất bại',
    'Đã thanh toán',
  ]),
];
const codes = (rows) => rows.map((booking) => booking.code);
const statuses = ['', 'Chờ cọc 30%', 'Đã đặt lịch', 'Hoàn thành', 'Đã hủy'];

test('leaving the processing tile predicts two waiting bookings and all five bookings', () => {
  const state = bookingListState(samples, { tile: 'processing' });
  assert.deepEqual(codes(state.rows), ['GS-1020', 'GS-1022']);
  assert.equal(state.statusCounts['Chờ cọc 30%'], 2);
  assert.equal(state.statusCounts[''], 5);
});

test('every status count predicts the rows after leaving any summary tile', () => {
  for (const tile of ['upcoming', 'waiting', 'processing']) {
    const before = bookingListState(samples, { tile });
    for (const status of statuses) {
      const after = bookingListState(samples, { tile: '', status });
      assert.equal(before.statusCounts[status] ?? 0, after.rows.length, `${tile} -> ${status}`);
    }
  }
});

test('status choices retain search, payment and shoot dates while leaving a tile', () => {
  const filters = {
    q: 'LINH',
    payment: 'Đã thanh toán',
    from: '2026-10-20',
    to: '2026-10-24',
    tile: 'processing',
  };
  const before = bookingListState(samples, filters);
  assert.deepEqual(before.rows, []);
  assert.equal(before.statusCounts['Đã đặt lịch'], 1);
  assert.equal(before.statusCounts[''], 1);
  assert.deepEqual(
    codes(bookingListState(samples, { ...filters, tile: '', status: 'Đã đặt lịch' }).rows),
    ['GS-1024'],
  );
  assert.deepEqual(codes(bookingListState(samples, { q: 'DANG AN' }).rows), ['GS-1021']);
});

test('clearing filters restores all bookings and counts without changing API data', () => {
  const before = structuredClone(samples);
  assert.deepEqual(bookingListState(samples, { q: 'missing', status: 'Đã hủy' }).rows, []);
  const cleared = bookingListState(samples);
  assert.deepEqual(
    codes(cleared.rows),
    samples.map((booking) => booking.code),
  );
  assert.equal(cleared.statusCounts[''], 5);
  assert.equal(cleared.statusCounts['Đã đặt lịch'], 3);
  assert.equal(cleared.statusCounts['Chờ cọc 30%'], 2);
  assert.deepEqual(samples, before);
});
