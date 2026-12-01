import assert from 'node:assert/strict';
import test from 'node:test';
import { tileRules } from '../../client/src/pages/admin/bookingTiles.js';

const booking = (status, shootStatus, day = '2026-10-24') => ({
  status,
  items: [{ start: day + 'T14:00:00+07:00' }],
  progress: { shootStatus },
});
const tilesOf = (b) => Object.keys(tileRules).filter((key) => tileRules[key](b));

test('a booked booking whose shoot is not finished is upcoming, even long after its date', () => {
  for (const shootStatus of ['Chưa bắt đầu', 'Đang làm', null])
    assert.deepEqual(tilesOf(booking('Đã đặt lịch', shootStatus, '2020-01-01')), ['upcoming']);
});

test('only a finished shoot puts a booked booking in the processing tile, whatever the date', () => {
  for (const day of ['2020-01-01', '2026-10-24', '2099-01-01'])
    assert.deepEqual(tilesOf(booking('Đã đặt lịch', 'Hoàn thành', day)), ['processing']);
});

test('waiting for the deposit, cancelled and completed bookings are in no shoot tile', () => {
  assert.deepEqual(tilesOf(booking('Chờ cọc 30%', 'Chưa bắt đầu', '2020-01-01')), ['waiting']);
  assert.deepEqual(tilesOf(booking('Đã hủy', 'Hoàn thành')), []);
  assert.deepEqual(tilesOf(booking('Hoàn thành', 'Hoàn thành')), []);
});

test('a booking without progress is never counted as shot', () => {
  assert.deepEqual(tilesOf({ status: 'Đã đặt lịch', items: [] }), ['upcoming']);
});
