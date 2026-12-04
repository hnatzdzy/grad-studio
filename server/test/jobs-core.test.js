import { after, before, beforeEach, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { seed } from '../db/seed/index.js';
import { AppError } from '../src/errors.js';
import { assignStaff, createJobsForBooking } from '../src/services/jobs-core.js';
import { seededTestDb } from './helpers/index.js';

async function jobs(db, code) {
  const { rows } = await db.query(
    'SELECT id, type, user_id, status FROM jobs WHERE booking_code = $1 ORDER BY type',
    [code],
  );
  return rows;
}

async function assignments(db, code) {
  const { rows } = await db.query(
    'SELECT job_type, user_id FROM booking_assignments WHERE booking_code = $1 ORDER BY job_type',
    [code],
  );
  return rows;
}

describe('jobs core', () => {
  let db;
  before(async () => {
    db = await seededTestDb();
  });
  beforeEach(() => seed(db));
  after(() => db.end());

  test('jobs core: createJobsForBooking stores the chosen staff of a booking waiting for its deposit, with no job yet', async () => {
    await db.query("DELETE FROM booking_assignments WHERE booking_code = 'GS-1024'");
    await createJobsForBooking(
      { db },
      { code: 'GS-1024' },
      { makeup: 'u-mai', shoot: 'u-tuan', edit: 'u-tuan' },
    );
    assert.deepEqual(await assignments(db, 'GS-1024'), [
      { job_type: 'edit', user_id: 'u-tuan' },
      { job_type: 'makeup', user_id: 'u-mai' },
      { job_type: 'shoot', user_id: 'u-tuan' },
    ]);
    assert.deepEqual(await jobs(db, 'GS-1024'), []);
  });

  test('jobs core: assignStaff gives each chosen person their job once the booking is Đã đặt lịch', async () => {
    await db.query(
      "UPDATE bookings SET status = 'Đã đặt lịch', booked_at = now() WHERE code = 'GS-1024'",
    );
    const created = await assignStaff({ db }, { code: 'GS-1024' });
    const expected = [
      { id: 'job-GS-1024-edit', type: 'edit', user_id: 'u-tuan', status: 'Chưa bắt đầu' },
      { id: 'job-GS-1024-makeup', type: 'makeup', user_id: 'u-mai', status: 'Chưa bắt đầu' },
      { id: 'job-GS-1024-shoot', type: 'shoot', user_id: 'u-tuan', status: 'Chưa bắt đầu' },
    ];
    assert.deepEqual(await jobs(db, 'GS-1024'), expected);
    assert.equal(created.length, 3);

    await assignStaff({ db }, { code: 'GS-1024' });
    assert.deepEqual(await jobs(db, 'GS-1024'), expected, 'a second call creates nothing more');
  });

  test('jobs core: assignStaff is refused while the booking waits for its deposit', async () => {
    await assert.rejects(
      assignStaff({ db }, { code: 'GS-1024' }),
      (err) => err instanceof AppError && err.status === 409 && err.code === 'INVALID_STATUS',
    );
    assert.deepEqual(await jobs(db, 'GS-1024'), []);
  });

  test('jobs core: a booking without make-up gets only the shoot and edit jobs (PO 32)', async () => {
    await db.query("DELETE FROM booking_assignments WHERE booking_code = 'GS-1024'");
    await createJobsForBooking({ db }, { code: 'GS-1024' }, { shoot: 'u-tuan', edit: 'u-tuan' });
    await db.query(
      "UPDATE bookings SET status = 'Đã đặt lịch', booked_at = now() WHERE code = 'GS-1024'",
    );
    await assignStaff({ db }, { code: 'GS-1024' });
    assert.deepEqual(
      (await jobs(db, 'GS-1024')).map((j) => j.type),
      ['edit', 'shoot'],
    );
  });

  test('jobs core: createJobsForBooking is refused once the booking no longer waits for its deposit', async () => {
    // GS-1020 is booked: changing its staff here would leave its jobs with the old people.
    const before = await jobs(db, 'GS-1020');
    await assert.rejects(
      createJobsForBooking({ db }, { code: 'GS-1020' }, { shoot: 'u-tuan', edit: 'u-staff3' }),
      (err) => err instanceof AppError && err.status === 409 && err.code === 'INVALID_STATUS',
    );
    assert.deepEqual(await jobs(db, 'GS-1020'), before);
    assert.equal((await assignments(db, 'GS-1020')).length, 3);
  });
});
