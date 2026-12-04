import { after, before, beforeEach, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { seed } from '../db/seed/index.js';
import { bookingFacts } from '../src/services/transitions.js';
import { seededTestDb, setBookingState, setConversationState } from './helpers/index.js';

describe('state setters for tests', () => {
  let db;
  before(async () => {
    db = await seededTestDb();
  });
  beforeEach(() => seed(db));
  after(() => db.end());

  test('state setters: setBookingState to Đã đặt lịch records a paid deposit and creates the jobs', async () => {
    await setBookingState(db, 'GS-1024', 'Đã đặt lịch');
    const facts = await bookingFacts({ db }, 'GS-1024');
    assert.equal(facts.status, 'Đã đặt lịch');
    assert.equal(facts.depositPaid, true);
    const deposit = await db.query(
      "SELECT amount, status FROM payments WHERE booking_code = 'GS-1024' AND type = 'deposit'",
    );
    assert.deepEqual(deposit.rows, [{ amount: 540000, status: 'Đã thanh toán' }]);
    const jobs = await db.query("SELECT id FROM jobs WHERE booking_code = 'GS-1024' ORDER BY id");
    assert.deepEqual(
      jobs.rows.map((j) => j.id),
      ['job-GS-1024-edit', 'job-GS-1024-makeup', 'job-GS-1024-shoot'],
    );
  });

  test('state setters: setBookingState dates what it adds at the story time, or at the given now', async () => {
    const storyNow = new Date(
      `${process.env.APP_NOW || '2026-10-23T14:00'}:00+07:00`,
    ).toISOString();
    await setBookingState(db, 'GS-1024', { status: 'Đã đặt lịch', photosChosen: true });
    const booked = await db.query(
      `SELECT b.booked_at, p.settled_at, s.saved_at FROM bookings b
       JOIN payments p ON p.booking_code = b.code AND p.type = 'deposit'
       JOIN photo_selections s ON s.booking_code = b.code WHERE b.code = 'GS-1024'`,
    );
    assert.deepEqual(
      Object.values(booked.rows[0]).map((d) => d.toISOString()),
      [storyNow, storyNow, storyNow],
    );

    const given = new Date('2026-10-20T09:00:00+07:00');
    await setBookingState(db, 'GS-1023', 'Đã đặt lịch', { now: () => given });
    const other = await db.query("SELECT booked_at FROM bookings WHERE code = 'GS-1023'");
    assert.equal(other.rows[0].booked_at.toISOString(), given.toISOString());
  });

  test('state setters: setBookingState takes the steps of R6 as flags', async () => {
    await setBookingState(db, 'GS-1024', {
      status: 'Đã đặt lịch',
      shootDone: true,
      photosChosen: true,
    });
    assert.deepEqual(await bookingFacts({ db }, 'GS-1024'), {
      code: 'GS-1024',
      status: 'Đã đặt lịch',
      depositPaid: true,
      shootDone: true,
      photosChosen: true,
      remainingPaid: false,
      finalLink: null,
    });
    await setBookingState(db, 'GS-1024', {
      status: 'Đã đặt lịch',
      remainingPaid: true,
      finalLink: 'https://example.com/anh-cuoi/GS-1024',
    });
    const facts = await bookingFacts({ db }, 'GS-1024');
    assert.equal(facts.remainingPaid, true);
    assert.equal(facts.finalLink, 'https://example.com/anh-cuoi/GS-1024');
  });

  test('state setters: setBookingState to Hoàn thành, Đã hủy and back to Chờ cọc 30%', async () => {
    await setBookingState(db, 'GS-1022', 'Hoàn thành');
    assert.equal((await bookingFacts({ db }, 'GS-1022')).status, 'Hoàn thành');
    await setBookingState(db, 'GS-1024', 'Đã hủy');
    assert.equal((await bookingFacts({ db }, 'GS-1024')).status, 'Đã hủy');
    await setBookingState(db, 'GS-1020', 'Chờ cọc 30%');
    const back = await bookingFacts({ db }, 'GS-1020');
    assert.equal(back.status, 'Chờ cọc 30%');
    assert.equal(back.depositPaid, false);
    assert.equal((await db.query("SELECT 1 FROM jobs WHERE booking_code = 'GS-1020'")).rowCount, 0);
  });

  test('state setters: setBookingState refuses an unknown booking or status', async () => {
    await assert.rejects(setBookingState(db, 'GS-9999', 'Đã đặt lịch'), /GS-9999/);
    await assert.rejects(setBookingState(db, 'GS-1024', 'Đã cọc'), /Đã cọc/);
  });

  test('state setters: setConversationState to Đã chốt lịch accepts the current proposal', async () => {
    await setConversationState(db, 'conv-linh-pending', 'Đã chốt lịch');
    const { rows } = await db.query(
      `SELECT c.status, p.status AS proposal FROM conversations c
       JOIN proposals p ON p.id = c.current_proposal_id WHERE c.id = 'conv-linh-pending'`,
    );
    assert.deepEqual(rows, [{ status: 'Đã chốt lịch', proposal: 'accepted' }]);

    await setConversationState(db, 'conv-linh-pending', 'Đang tư vấn');
    const again = await db.query(
      `SELECT c.status, p.status AS proposal FROM conversations c
       JOIN proposals p ON p.id = c.current_proposal_id WHERE c.id = 'conv-linh-pending'`,
    );
    assert.deepEqual(again.rows, [{ status: 'Đang tư vấn', proposal: 'pending' }]);
  });

  test('state setters: setConversationState refuses Đã chốt lịch without a proposal, and an unknown id', async () => {
    await assert.rejects(setConversationState(db, 'conv-first-reply', 'Đã chốt lịch'), /proposal/);
    await assert.rejects(setConversationState(db, 'conv-nope', 'Đang tư vấn'), /conv-nope/);
  });
});
