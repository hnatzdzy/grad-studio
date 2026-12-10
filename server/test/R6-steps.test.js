import { after, before, beforeEach, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { seed } from '../db/seed/index.js';
import { seededTestDb, setBookingState, startTestServer, tokenFor } from './helpers/index.js';
import { gatewayEnv } from './helpers/f7.js';
import {
  addRemainingPayment,
  photoIdOf,
  saveSelectionRows,
  setJobStatus,
  vn,
} from './fixtures/staff-gallery.js';

// R6, the steps in order (docs/api/gallery.md): what the gallery says can be done next, and
// `Nhận ảnh`, which moves the booking and its conversation to `Hoàn thành` together, only once the
// remaining is paid and the final link is set. The server decides through Vy's assertTransition and
// bookingFacts; this file only calls the endpoints.
//
// Two groups:
// - "R6 gallery": the gallery endpoints of Hằng. Payments are fixtures.
// - "R6 with POST /api/payments": the remaining 70% refused before the shoot and the choice, and
//   accepted once both are done (payments.md). It calls Vy's endpoint, so it stays red until that
//   endpoint exists; it is not skipped.

const START = new Date(vn('2026-10-23T14:00'));

const UNAUTHENTICATED = { error: { code: 'UNAUTHENTICATED', message: 'Bạn cần đăng nhập.' } };
const FORBIDDEN = {
  error: { code: 'FORBIDDEN', message: 'Bạn không có quyền thực hiện thao tác này.' },
};
const NO_BOOKING = { error: { code: 'NOT_FOUND', message: 'Không tìm thấy booking này.' } };
const conflict = (message) => ({ error: { code: 'INVALID_STATUS', message } });
const PAY_FIRST = 'Bạn cần thanh toán 70% trước khi nhận ảnh.';
const NO_LINK = 'Studio chưa gửi link ảnh cuối.';
const RECEIVED = 'Bạn đã nhận ảnh cho booking này.';
const CANNOT_RECEIVE = 'Booking này không thể nhận ảnh.';
const NOT_READY = 'Chưa thể thanh toán phần còn lại ở bước này.';
const LINK = 'https://example.com/anh-cuoi/GS-1020';
const CHOICE = [12, 4, 7].map((n) => photoIdOf('GS-1020', n));

const linh = () => tokenFor('linh');
const paid = (db, code = 'GS-1020') =>
  addRemainingPayment(db, code, {
    status: 'Đã thanh toán',
    createdAt: vn('2026-10-23T13:40'),
    expiresAt: vn('2026-10-23T13:55'),
    settledAt: vn('2026-10-23T13:45'),
  });

describe('R6 steps', () => {
  let db;
  let server;
  before(async () => {
    db = await seededTestDb();
    server = await startTestServer({ db, now: () => new Date(START.getTime()), env: gatewayEnv });
  });
  after(async () => {
    await server.close();
    await db.end();
  });
  beforeEach(() => seed(db));

  const gallery = async (code = 'GS-1020') => {
    const res = await server.request('GET', `/api/bookings/${code}/gallery`, { token: linh() });
    assert.equal(res.status, 200, res.text);
    return res.body.gallery;
  };
  const receive = (code = 'GS-1020', token = linh(), options = {}) =>
    server.request('POST', `/api/bookings/${encodeURIComponent(code)}/receive`, {
      token,
      ...options,
    });
  const state = async () => ({
    bookings: (
      await db.query('SELECT code, status, completed_at, final_link FROM bookings ORDER BY code')
    ).rows,
    conversations: (await db.query('SELECT id, status FROM conversations ORDER BY id')).rows,
    payments: (await db.query('SELECT id, status FROM payments ORDER BY id')).rows,
    jobs: (await db.query('SELECT id, status FROM jobs ORDER BY id')).rows,
    photos: (await db.query('SELECT * FROM selection_photos ORDER BY booking_code, position')).rows,
  });

  describe('R6 gallery', () => {
    describe('what the gallery says comes next', () => {
      test('R6 the 70% can be paid only when booked, deposit paid, shoot done and a choice saved', async () => {
        let g = await gallery('GS-1024');
        assert.equal(g.canPayRemaining, false);
        assert.equal(g.payRemainingNotice, 'Booking chưa được xác nhận.');

        await setJobStatus(db, 'job-GS-1020-shoot', 'Đang làm');
        g = await gallery();
        assert.equal(g.shootStatus, 'Đang làm');
        assert.equal(g.canPayRemaining, false);
        assert.equal(g.payRemainingNotice, 'Studio chưa cập nhật buổi chụp đã xong.');

        await setJobStatus(db, 'job-GS-1020-shoot', 'Hoàn thành');
        g = await gallery();
        assert.equal(g.payRemainingNotice, 'Hãy lưu danh sách ảnh chọn trước khi thanh toán 70%.');

        await saveSelectionRows(db, 'GS-1020', CHOICE);
        g = await gallery();
        assert.equal(g.canPayRemaining, true);
        assert.equal(g.payRemainingNotice, null);
      });

      test('R6 a live, failed or late-and-failed payment changes nothing; a paid one ends it', async () => {
        await saveSelectionRows(db, 'GS-1020', CHOICE);
        await addRemainingPayment(db, 'GS-1020', {
          status: 'Chờ thanh toán',
          createdAt: vn('2026-10-23T13:55'),
          expiresAt: vn('2026-10-23T14:10'),
        });
        await addRemainingPayment(db, 'GS-1020', {
          status: 'Thất bại',
          createdAt: vn('2026-10-23T13:30'),
          expiresAt: vn('2026-10-23T13:45'),
          settledAt: vn('2026-10-23T13:45'),
        });
        let g = await gallery();
        assert.equal(g.canPayRemaining, true);
        assert.equal(g.canReceive, false);
        assert.equal(g.receiveNotice, PAY_FIRST);
        assert.deepEqual(
          g.remainingPayments.map((p) => p.type),
          ['remaining', 'remaining'],
        );

        await paid(db);
        g = await gallery();
        assert.equal(g.canPayRemaining, false);
        assert.equal(g.payRemainingNotice, 'Bạn đã thanh toán 70%.');
        assert.equal(g.receiveNotice, NO_LINK);
      });

      test('R6 a cancelled booking says so', async () => {
        await setBookingState(db, 'GS-1020', 'Đã hủy');
        const g = await gallery();
        assert.equal(g.bookingStatus, 'Đã hủy');
        assert.equal(g.canPayRemaining, false);
        assert.equal(g.payRemainingNotice, 'Booking đã hủy.');
        assert.equal(g.canReceive, false);
        assert.equal(g.receiveNotice, CANNOT_RECEIVE);
      });
    });

    describe('POST /api/bookings/{code}/receive', () => {
      test('R6 paid and linked: the booking and its conversation become Hoàn thành together', async () => {
        await saveSelectionRows(db, 'GS-1020', CHOICE);
        await paid(db);
        await setBookingState(db, 'GS-1020', { status: 'Đã đặt lịch', finalLink: LINK });
        const before = await state();
        const res = await receive();
        assert.equal(res.status, 200, res.text);
        const g = res.body.gallery;
        assert.equal(g.bookingStatus, 'Hoàn thành');
        assert.equal(g.canReceive, false);
        assert.equal(g.receiveNotice, RECEIVED);
        assert.equal(g.finalFileUrl, LINK);
        assert.deepEqual(g.selection.photoIds, CHOICE);
        assert.equal(g.selection.locked, true);

        const after = await state();
        const booking = after.bookings.find((b) => b.code === 'GS-1020');
        assert.equal(booking.status, 'Hoàn thành');
        assert.notEqual(booking.completed_at, null);
        const conv = after.conversations.find((c) => c.id === 'conv-linh-1020');
        assert.equal(conv.status, 'Hoàn thành');
        // Payments, jobs and the locked choice do not change.
        assert.deepEqual(after.payments, before.payments);
        assert.deepEqual(after.jobs, before.jobs);
        assert.deepEqual(after.photos, before.photos);
        assert.deepEqual(
          after.conversations.filter((c) => c.id !== 'conv-linh-1020'),
          before.conversations.filter((c) => c.id !== 'conv-linh-1020'),
        );

        // A second press is refused and changes nothing.
        const second = await receive();
        assert.equal(second.status, 409, second.text);
        assert.deepEqual(second.body, conflict(RECEIVED));
        assert.deepEqual(await state(), after);
      });

      test('R6 refused before the 70% is paid, also with the link, a live payment or a late result', async () => {
        await saveSelectionRows(db, 'GS-1020', CHOICE);
        await setBookingState(db, 'GS-1020', { status: 'Đã đặt lịch', finalLink: LINK });
        const tries = async () => {
          const before = await state();
          const res = await receive();
          assert.equal(res.status, 409, res.text);
          assert.deepEqual(res.body, conflict(PAY_FIRST));
          assert.deepEqual(await state(), before);
        };
        await tries();
        await addRemainingPayment(db, 'GS-1020', {
          status: 'Chờ thanh toán',
          createdAt: vn('2026-10-23T13:55'),
          expiresAt: vn('2026-10-23T14:10'),
        });
        await tries();
        // A verified success received after the deadline is stored `Thất bại` (PO 35).
        await addRemainingPayment(db, 'GS-1020', {
          status: 'Thất bại',
          createdAt: vn('2026-10-23T13:30'),
          expiresAt: vn('2026-10-23T13:45'),
          settledAt: vn('2026-10-23T13:45'),
        });
        await tries();
        // The control: paid, the same request succeeds.
        await paid(db);
        assert.equal((await receive()).status, 200);
      });

      test('R6 refused without the final link, even when paid', async () => {
        await saveSelectionRows(db, 'GS-1020', CHOICE);
        await paid(db);
        const before = await state();
        const res = await receive();
        assert.equal(res.status, 409, res.text);
        assert.deepEqual(res.body, conflict(NO_LINK));
        assert.deepEqual(await state(), before);
      });

      test('R6 refused for a booking waiting for its deposit or cancelled', async () => {
        let res = await receive('GS-1024');
        assert.deepEqual(res.body, conflict(CANNOT_RECEIVE));
        await saveSelectionRows(db, 'GS-1020', CHOICE);
        await paid(db);
        await setBookingState(db, 'GS-1020', { status: 'Đã hủy', finalLink: LINK });
        const before = await state();
        res = await receive();
        assert.equal(res.status, 409, res.text);
        assert.deepEqual(res.body, conflict(CANNOT_RECEIVE));
        assert.deepEqual(await state(), before);
      });

      test('R6 who may press it: 401, 403 role and owner, 404, 400 for a code or a body field', async () => {
        await saveSelectionRows(db, 'GS-1020', CHOICE);
        await paid(db);
        await setBookingState(db, 'GS-1020', { status: 'Đã đặt lịch', finalLink: LINK });
        const before = await state();
        assert.deepEqual((await receive('GS-1020', null)).body, UNAUTHENTICATED);
        for (const name of ['tuan', 'thao', 'customer2']) {
          assert.deepEqual((await receive('GS-1020', tokenFor(name))).body, FORBIDDEN, name);
        }
        assert.deepEqual((await receive('GS-9999')).body, NO_BOOKING);
        assert.equal((await receive('GS-12')).status, 400);
        const field = await receive('GS-1020', linh(), { body: { confirm: true } });
        assert.equal(field.status, 400, field.text);
        assert.deepEqual(field.body.error.details.fields, {
          confirm: 'Trường này không được hỗ trợ.',
        });
        assert.deepEqual(await state(), before);
        // `{}` is an accepted empty body.
        assert.equal((await receive('GS-1020', linh(), { body: {} })).status, 200);
      });

      test('R6 atomic: when the conversation cannot be completed, the booking does not move either', async () => {
        await saveSelectionRows(db, 'GS-1020', CHOICE);
        await paid(db);
        await setBookingState(db, 'GS-1020', { status: 'Đã đặt lịch', finalLink: LINK });
        // A fault only this test injects: the conversation refuses to become `Hoàn thành`.
        await db.query(`
          CREATE OR REPLACE FUNCTION r6_refuse_conversation_done() RETURNS trigger AS $$
          BEGIN
            IF NEW.status = 'Hoàn thành' THEN RAISE EXCEPTION 'r6 injected failure'; END IF;
            RETURN NEW;
          END $$ LANGUAGE plpgsql`);
        await db.query(`
          CREATE OR REPLACE TRIGGER r6_refuse_conversation_done BEFORE UPDATE ON conversations
          FOR EACH ROW EXECUTE FUNCTION r6_refuse_conversation_done()`);
        try {
          const before = await state();
          const res = await receive();
          assert.equal(res.status, 500, res.text);
          assert.equal(res.body.error.code, 'INTERNAL');
          assert.deepEqual(await state(), before);
        } finally {
          await db.query('DROP TRIGGER IF EXISTS r6_refuse_conversation_done ON conversations');
          await db.query('DROP FUNCTION IF EXISTS r6_refuse_conversation_done()');
        }
        assert.equal((await receive()).status, 200);
      });
    });

    test('R6 the edit job starts only after the 70% is paid (PO 29, 34)', async () => {
      await saveSelectionRows(db, 'GS-1020', CHOICE);
      const start = () =>
        server.request('PATCH', '/api/staff/jobs/job-GS-1020-edit', {
          token: tokenFor('tuan'),
          body: { status: 'Đang làm' },
        });
      const refused = await start();
      assert.equal(refused.status, 409, refused.text);
      await paid(db);
      const ok = await start();
      assert.equal(ok.status, 200, ok.text);
    });
  });

  // Waits for Vy's POST /api/payments (payments.md). Red until it exists; not skipped.
  describe('R6 with POST /api/payments', () => {
    const payRemaining = (code = 'GS-1020') =>
      server.request('POST', '/api/payments', {
        token: linh(),
        body: { bookingCode: code, type: 'remaining' },
      });
    const remainingRows = async () =>
      (
        await db.query(
          "SELECT id FROM payments WHERE type = 'remaining' AND booking_code = $1 ORDER BY id",
          ['GS-1020'],
        )
      ).rows;

    test('R6 the 70% is refused before the photo choice is saved', async () => {
      const res = await payRemaining();
      assert.equal(res.status, 409, res.text);
      assert.deepEqual(res.body, conflict(NOT_READY));
      assert.deepEqual(await remainingRows(), []);
    });

    test('R6 the 70% is refused while the shoot job is not Hoàn thành', async () => {
      await saveSelectionRows(db, 'GS-1020', CHOICE);
      await setJobStatus(db, 'job-GS-1020-shoot', 'Đang làm');
      const res = await payRemaining();
      assert.equal(res.status, 409, res.text);
      assert.deepEqual(res.body, conflict(NOT_READY));
      assert.deepEqual(await remainingRows(), []);
    });

    test('R6 the control: shoot done and a choice saved, the 70% is created for the remaining amount', async () => {
      await saveSelectionRows(db, 'GS-1020', CHOICE);
      assert.equal((await gallery()).canPayRemaining, true);
      const res = await payRemaining();
      assert.equal(res.status, 201, res.text);
      assert.equal(res.body.payment.type, 'remaining');
      assert.equal(res.body.payment.bookingCode, 'GS-1020');
      assert.equal(res.body.payment.amount, 483000);
      assert.equal(res.body.payment.status, 'Chờ thanh toán');
      assert.equal((await remainingRows()).length, 1);
    });
  });
});
