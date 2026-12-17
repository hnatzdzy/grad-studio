import test from 'node:test';
import assert from 'node:assert/strict';
import { openingHoursLines } from '../src/components/public/openingHours.js';

test('the seeded weekday and weekend ranges give two lines, weekends from 07:30', () => {
  assert.deepEqual(
    openingHoursLines({
      weekday: { open: '08:00', close: '20:00' },
      weekend: { open: '07:30', close: '20:00' },
    }),
    ['Thứ Hai–Thứ Sáu: 08:00–20:00', 'Thứ Bảy, Chủ nhật: 07:30–20:00'],
  );
});

test('seven daily ranges group equal neighbours and name a closed day', () => {
  const day = { open: '08:00', close: '20:00', closed: false };
  assert.deepEqual(
    openingHoursLines({
      monday: { ...day, open: '08:30' },
      tuesday: day,
      wednesday: day,
      thursday: day,
      friday: day,
      saturday: { ...day, open: '07:30' },
      sunday: { ...day, closed: true },
    }),
    [
      'Thứ Hai: 08:30–20:00',
      'Thứ Ba–Thứ Sáu: 08:00–20:00',
      'Thứ Bảy: 07:30–20:00',
      'Chủ nhật: Nghỉ',
    ],
  );
});

test('no hours (the PA#3 mock) or an incomplete week shows nothing', () => {
  assert.deepEqual(openingHoursLines(undefined), []);
  assert.deepEqual(openingHoursLines({ monday: { open: '08:00', close: '20:00' } }), []);
});
