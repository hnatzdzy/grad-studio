import test from 'node:test';
import assert from 'node:assert/strict';
import { amountInWords, receiptSummary } from '../src/components/receiptSummary.js';

const booking = { code: 'GS-1234', price: 1802000, deposit: 541000, remaining: 1261000 };
const deposit = { bookingCode: booking.code, type: 'deposit', amount: 541000 };
const balance = { bookingCode: booking.code, type: 'remaining', amount: 1261000 };

test('A rounded deposit keeps the historical balance even after final payment', () => {
  const expected = { total: 1802000, received: 541000, left: 1261000, stamp: 'Đã nhận cọc' };
  assert.deepEqual(receiptSummary(booking, deposit), expected);
  assert.deepEqual(receiptSummary({ ...booking, payments: [deposit, balance] }, deposit), expected);
  assert.deepEqual(receiptSummary(booking, { ...deposit, notice: 'retained' }), expected);
});

test('The final receipt separates this transfer from the cumulative total', () => {
  assert.deepEqual(receiptSummary(booking, balance), {
    total: 1802000,
    received: 1802000,
    left: 0,
    stamp: 'Đã thanh toán',
  });
  assert.deepEqual(
    receiptSummary(booking, { ...deposit, notice: 'cancelled' }),
    receiptSummary(booking, deposit),
  );
});

test('Mismatched bookings, amounts or incomplete price splits do not get invented totals', () => {
  for (const change of [
    { code: 'GS-9999' },
    { price: 1800000 },
    { remaining: null },
    { deposit: 540000, remaining: 1262000 },
  ]) {
    assert.equal(receiptSummary({ ...booking, ...change }, deposit), null);
  }
});

test('Vietnamese dong in words preserves units, zeros and irregular endings', () => {
  for (const [amount, words] of [
    [0, 'Không'],
    [540000, 'Năm trăm bốn mươi nghìn'],
    [1260000, 'Một triệu hai trăm sáu mươi nghìn'],
    [1005000, 'Một triệu không trăm lẻ năm nghìn'],
    [21015, 'Hai mươi mốt nghìn không trăm mười lăm'],
    [1000000000, 'Một tỷ'],
  ]) {
    assert.equal(amountInWords(amount), words + ' đồng.');
  }
});
