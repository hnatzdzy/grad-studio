import test from 'node:test';
import assert from 'node:assert/strict';
import {
  EVER_FAILED,
  bookingListState,
  currentPayment,
} from '../src/pages/admin/bookingFilters.js';

// GS-1024 after the V6 walk: a cancelled deposit, the retried deposit, then the 70 %.
const attempt = (id, type, status) => ({ id, type, status, amount: 1 });
const completed = {
  code: 'GS-1024',
  customerName: 'Nguyễn Thùy Linh',
  status: 'Hoàn thành',
  items: [{ resources: ['room:phong-b'], start: '2026-10-24T14:00:00+07:00' }],
  payments: [
    attempt('pay-1', 'deposit', 'Thất bại'),
    attempt('pay-2', 'deposit', 'Đã thanh toán'),
    attempt('pay-3', 'remaining', 'Đã thanh toán'),
  ],
};
const failedNow = {
  ...completed,
  code: 'GS-1025',
  status: 'Chờ cọc 30%',
  payments: [attempt('pay-4', 'deposit', 'Thất bại')],
};
const codes = (payment) =>
  bookingListState([completed, failedNow], { payment }).rows.map((b) => b.code);

test('a part stands at its paid attempt and keeps earlier failures as history', () => {
  assert.deepEqual(currentPayment(completed, 'deposit'), {
    current: completed.payments[1],
    earlierFailures: 1,
  });
  assert.deepEqual(currentPayment(failedNow, 'remaining'), { current: null, earlierFailures: 0 });
});

test('Thất bại lists only bookings whose payment failed now; the history has its own filter', () => {
  assert.deepEqual(codes('Thất bại'), ['GS-1025']);
  assert.deepEqual(codes('Đã thanh toán'), ['GS-1024']);
  assert.deepEqual(codes(EVER_FAILED), ['GS-1024', 'GS-1025']);
});
