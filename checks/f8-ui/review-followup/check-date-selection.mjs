import assert from 'node:assert/strict';
import process from 'node:process';
import { initialWorkDay } from '../../../client/src/components/staff/staffSchedule.js';

const now = new Date('2026-12-01T03:00:00Z');
const job = (date, status = 'Chưa bắt đầu', bookingStatus = 'Đã đặt lịch') => ({
  start: date ? `${date}T09:00:00+07:00` : null,
  status,
  bookingStatus,
});
const cases = [
  [
    'unfinished upcoming beats completed history',
    [job('2026-10-17', 'Hoàn thành'), job('2026-12-04')],
    '2026-12-04',
  ],
  [
    'nearest upcoming wins regardless of input order',
    [job('2026-12-09'), job('2026-12-02'), job('2026-12-05')],
    '2026-12-02',
  ],
  ['today stays reachable', [job('2026-12-02'), job('2026-12-01')], '2026-12-01'],
  [
    'cancelled and completed bookings are not upcoming work',
    [
      job('2026-12-02', 'Chưa bắt đầu', 'Đã hủy'),
      job('2026-12-03', 'Chưa bắt đầu', 'Hoàn thành'),
      job('2026-12-05'),
    ],
    '2026-12-05',
  ],
  [
    'completed future job does not hide pending historical demo work',
    [job('2026-12-02', 'Hoàn thành'), job('2026-10-24')],
    '2026-10-24',
  ],
  [
    'past demo opens latest unfinished day rather than an old completed shoot',
    [job('2026-10-17', 'Hoàn thành'), job('2026-10-24'), job('2026-10-20')],
    '2026-10-24',
  ],
  [
    'history fallback excludes cancelled bookings when possible',
    [
      job('2026-10-17', 'Hoàn thành'),
      job('2026-10-25', 'Chưa bắt đầu', 'Đã hủy'),
      job('2026-10-22', 'Hoàn thành'),
    ],
    '2026-10-22',
  ],
  [
    'cancelled-only history is still reachable',
    [job('2026-10-23', 'Chưa bắt đầu', 'Đã hủy')],
    '2026-10-23',
  ],
  ['undated editing defaults calendar to today', [job(null)], '2026-12-01'],
  ['empty list defaults calendar to today', [], '2026-12-01'],
];
const results = cases.map(([name, jobs, expected]) => {
  const before = JSON.stringify(jobs);
  assert.equal(initialWorkDay(jobs, now), expected, name);
  assert.equal(JSON.stringify(jobs), before, `${name}: input order and data must stay intact`);
  return { name, ok: true };
});
assert.equal(initialWorkDay([], new Date('2026-12-01T17:30:00Z')), '2026-12-02');
results.push({ name: 'calendar today uses Vietnam date across the UTC boundary', ok: true });
process.stdout.write(
  JSON.stringify({ passed: results.length, total: results.length, results }, null, 2) + '\n',
);
