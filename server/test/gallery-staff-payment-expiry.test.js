import { after, before, beforeEach, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { seed } from '../db/seed/index.js';
import { seededTestDb, setBookingState, startTestServer, tokenFor } from './helpers/index.js';
import { gatewayEnv, signedReturn } from './helpers/f7.js';
import { addRemainingPayment, photoIdOf, saveSelectionRows, vn } from './fixtures/staff-gallery.js';
import { moveGatewayDeadlineToPast } from './fixtures/gallery-staff-payment-expiry.js';

// Gallery and staff holds against an expired real gateway deadline (Hằng). Contracts:
// gallery.md and staff-jobs.md *Live, expired and paid* (`e8f3d68`, `0f0b341`). A seed or legacy
// attempt is checked against its business deadline on the business clock; a real gateway attempt
// against its stored gateway deadline on the actual time, at every gallery read and staff check,
// with no payments or bookings request first.
//
// The business clock stays at 23/10/2026 (before every real deadline, which is in the actual
// present). A real VNPay attempt is created through POST /api/payments (test signing only, no
// sandbox), then its stored gateway deadline is moved into the past by a fixture. After that no
// payments or bookings endpoint is called before the assertions, because those reads expire the
// row and would hide the defect.
//
// Not covered: the exact equality of the actual time with a gateway deadline. The server reads
// the actual time from the database (`CURRENT_TIMESTAMP`) and from `new Date()`, neither of which a
// test can set without a seam in the source; past-by-one-minute is covered instead. Equality on
// the business clock (seed attempts) is covered.

const START = vn('2026-10-23T14:00');
const LINK = 'https://example.com/anh-cuoi/GS-1020';
const CHOICE = [12, 4, 7].map((n) => photoIdOf('GS-1020', n));
const PAY_FIRST = 'Bạn cần thanh toán 70% trước khi nhận ảnh.';
const PAID_LOCK = 'Khách đã trả đủ 70%, việc này đã khóa.';
const OPEN = ['Chưa bắt đầu', 'Đang làm'];
const JOBS = {
  shoot: { id: 'job-GS-1020-shoot', user: 'tuan', word: 'chụp' },
  makeup: { id: 'job-GS-1020-makeup', user: 'mai', word: 'trang điểm' },
};

// The rule 7 sentence for a deadline served as `YYYY-MM-DDTHH:MM:SS+07:00`, written here from the
// string itself so the expected value does not come from the production formatter.
const holdSentence = (word, expiresAt) =>
  `Khách đang thanh toán 70%. Bạn có thể cập nhật việc ${word} sau ${expiresAt.slice(11, 16)} ` +
  `ngày ${expiresAt.slice(8, 10)}/${expiresAt.slice(5, 7)}/${expiresAt.slice(0, 4)}.`;

describe('gallery and staff holds with a real gateway deadline', () => {
  let db;
  let server;
  let now;
  before(async () => {
    db = await seededTestDb();
    server = await startTestServer({ db, now: () => new Date(now), env: gatewayEnv });
  });
  after(async () => {
    await server?.close();
    await db?.end();
  });
  beforeEach(async () => {
    now = START;
    await seed(db);
    await saveSelectionRows(db, 'GS-1020', CHOICE);
    await setBookingState(db, 'GS-1020', { status: 'Đã đặt lịch', finalLink: LINK });
  });

  const as = (user) => ({ token: tokenFor(user) });
  // Creates the attempt; the only payments request of a test before its assertions, and made
  // before the deadline is moved.
  const createRealAttempt = async () => {
    const res = await server.request('POST', '/api/payments', {
      ...as('linh'),
      body: { bookingCode: 'GS-1020', type: 'remaining' },
    });
    assert.equal(res.status, 201, res.text);
    return res.body;
  };
  const gallery = async () => {
    const res = await server.request('GET', '/api/bookings/GS-1020/gallery', as('linh'));
    assert.equal(res.status, 200, res.text);
    return res.body.gallery;
  };
  const jobDetail = async (job) => {
    const res = await server.request('GET', `/api/staff/jobs/${job.id}`, as(job.user));
    assert.equal(res.status, 200, res.text);
    return res.body.job;
  };
  const patch = (job, status) =>
    server.request('PATCH', `/api/staff/jobs/${job.id}`, { ...as(job.user), body: { status } });
  // Business data a read must leave alone, and a PATCH may change only in its own job.
  const business = async () => ({
    booking: (
      await db.query('SELECT status, completed_at, final_link FROM bookings WHERE code = $1', [
        'GS-1020',
      ])
    ).rows,
    conversation: (
      await db.query('SELECT status FROM conversations WHERE id = $1', ['conv-linh-1020'])
    ).rows,
    selection: (
      await db.query(
        'SELECT photo_id, position, note FROM selection_photos WHERE booking_code = $1 ORDER BY position',
        ['GS-1020'],
      )
    ).rows,
    jobs: (
      await db.query('SELECT id, status FROM jobs WHERE booking_code = $1 ORDER BY id', ['GS-1020'])
    ).rows,
  });
  const paymentRows = async () =>
    (
      await db.query(
        `SELECT id, status, expires_at, settled_at, gateway_response->'lateReceipt' AS late
         FROM payments WHERE booking_code = $1 AND type = 'remaining' ORDER BY id`,
        ['GS-1020'],
      )
    ).rows;
  // A read or a status change may store the expiry (payments.md: reads expire attempts), but it
  // never pays, never records a late receipt and never adds a row.
  const assertNoPaymentOutcome = async (before) => {
    const after = await paymentRows();
    assert.deepEqual(
      after.map((r) => r.id),
      before.map((r) => r.id),
    );
    for (const [i, row] of after.entries()) {
      assert.equal(row.late, null, `${row.id} has no late receipt`);
      if (before[i].status === 'Chờ thanh toán') {
        assert.ok(['Chờ thanh toán', 'Thất bại'].includes(row.status), row.status);
        if (row.status === 'Thất bại') {
          assert.equal(row.settled_at.getTime(), row.expires_at.getTime());
        }
      } else {
        assert.equal(row.status, before[i].status);
      }
    }
  };
  const withoutJob = (state, jobId) => ({
    ...state,
    jobs: state.jobs.filter((j) => j.id !== jobId),
  });

  describe('gateway deadline past, business clock before it', () => {
    let payment;
    beforeEach(async () => {
      ({ payment } = await createRealAttempt());
      await moveGatewayDeadlineToPast(db, 'GS-1020', payment.id);
    });

    test('direct gallery read: the attempt is Thất bại, nothing is locked or received', async () => {
      const rowsBefore = await paymentRows();
      const before = await business();
      const g = await gallery();
      assert.deepEqual(
        g.remainingPayments.map((p) => [p.id, p.status]),
        [[payment.id, 'Thất bại']],
      );
      assert.equal(g.remainingPayments[0].settledAt, g.remainingPayments[0].expiresAt);
      assert.equal(g.selection.locked, false);
      assert.equal(g.canPayRemaining, true);
      assert.equal(g.canReceive, false);
      assert.equal(g.receiveNotice, PAY_FIRST);
      assert.deepEqual(await business(), before);
      await assertNoPaymentOutcome(rowsBefore);
    });

    for (const [name, job] of Object.entries(JOBS)) {
      test(`staff read of the ${name} job: no hold`, async () => {
        const rowsBefore = await paymentRows();
        const before = await business();
        const detail = await jobDetail(job);
        assert.equal(detail.status, 'Hoàn thành');
        assert.equal(detail.readOnly, false);
        assert.equal(detail.notice, null);
        assert.deepEqual(detail.allowedStatuses, OPEN);
        assert.deepEqual(await business(), before);
        await assertNoPaymentOutcome(rowsBefore);
      });

      test(`staff PATCH of the ${name} job from Hoàn thành to Đang làm is accepted`, async () => {
        const rowsBefore = await paymentRows();
        const before = await business();
        const res = await patch(job, 'Đang làm');
        assert.equal(res.status, 200, res.text);
        assert.equal(res.body.job.status, 'Đang làm');
        const after = await business();
        assert.deepEqual(withoutJob(after, job.id), withoutJob(before, job.id));
        assert.equal(after.jobs.find((j) => j.id === job.id).status, 'Đang làm');
        await assertNoPaymentOutcome(rowsBefore);
      });
    }
  });

  describe('controls', () => {
    test('a real attempt before its gateway deadline is live: pending in the gallery, both jobs held', async () => {
      const { payment } = await createRealAttempt();
      const g = await gallery();
      assert.deepEqual(
        g.remainingPayments.map((p) => [p.id, p.status]),
        [[payment.id, 'Chờ thanh toán']],
      );
      assert.equal(g.selection.locked, false);
      assert.equal(g.canReceive, false);
      for (const job of Object.values(JOBS)) {
        const sentence = holdSentence(job.word, payment.expiresAt);
        const detail = await jobDetail(job);
        assert.equal(detail.notice, sentence);
        assert.deepEqual(detail.allowedStatuses, []);
        const before = await business();
        const back = await patch(job, 'Đang làm');
        assert.equal(back.status, 409, back.text);
        assert.deepEqual(back.body, {
          error: {
            code: 'INVALID_STATUS',
            message: sentence,
            details: { expiresAt: payment.expiresAt },
          },
        });
        assert.deepEqual(await business(), before);
        const same = await patch(job, 'Hoàn thành');
        assert.equal(same.status, 200, same.text);
        assert.equal(same.body.job.status, 'Hoàn thành');
      }
    });

    test('paid before its deadline, then the gateway deadline passes: still paid, locked, rule 6', async () => {
      const { payment, redirectUrl } = await createRealAttempt();
      const paid = await server.request('POST', '/api/payments/vnpay/confirm', {
        ...as('linh'),
        body: { parameters: signedReturn(redirectUrl) },
      });
      assert.equal(paid.status, 200, paid.text);
      await moveGatewayDeadlineToPast(db, 'GS-1020', payment.id);
      const rowsBefore = await paymentRows();
      const g = await gallery();
      assert.deepEqual(
        g.remainingPayments.map((p) => [p.id, p.status]),
        [[payment.id, 'Đã thanh toán']],
      );
      assert.equal(g.selection.locked, true);
      assert.equal(g.canPayRemaining, false);
      for (const job of Object.values(JOBS)) {
        const detail = await jobDetail(job);
        assert.equal(detail.readOnly, true);
        assert.equal(detail.notice, PAID_LOCK);
        const res = await patch(job, 'Đang làm');
        assert.equal(res.status, 409, res.text);
        assert.deepEqual(res.body, { error: { code: 'INVALID_STATUS', message: PAID_LOCK } });
      }
      assert.deepEqual(await paymentRows(), rowsBefore);
    });

    test('a seed attempt with no gateway link follows the business clock, expired at its deadline exactly', async () => {
      const id = await addRemainingPayment(db, 'GS-1020', {
        status: 'Chờ thanh toán',
        createdAt: vn('2026-10-23T13:55'),
        expiresAt: vn('2026-10-23T14:10'),
      });
      const deadline = '2026-10-23T14:10:00+07:00';
      now = vn('2026-10-23T14:09');
      assert.equal((await gallery()).remainingPayments[0].status, 'Chờ thanh toán');
      assert.equal((await jobDetail(JOBS.shoot)).notice, holdSentence('chụp', deadline));
      assert.equal((await patch(JOBS.shoot, 'Đang làm')).status, 409);

      now = deadline;
      const g = await gallery();
      assert.deepEqual(
        g.remainingPayments.map((p) => [p.id, p.status]),
        [[id, 'Thất bại']],
      );
      assert.equal((await jobDetail(JOBS.makeup)).notice, null);
      const res = await patch(JOBS.shoot, 'Đang làm');
      assert.equal(res.status, 200, res.text);
    });
  });

  describe('several remaining payments', () => {
    test('an expired gateway attempt neither holds nor sets the deadline; the latest truly live one does', async () => {
      // The real attempt first: a live payment would refuse it under PO 37.
      const { payment } = await createRealAttempt();
      await moveGatewayDeadlineToPast(db, 'GS-1020', payment.id);
      await addRemainingPayment(db, 'GS-1020', {
        status: 'Thất bại',
        createdAt: vn('2026-10-23T13:30'),
        expiresAt: vn('2026-10-23T13:45'),
        settledAt: vn('2026-10-23T13:45'),
      });
      await addRemainingPayment(db, 'GS-1020', {
        status: 'Chờ thanh toán',
        createdAt: vn('2026-10-23T13:55'),
        expiresAt: vn('2026-10-23T14:10'),
      });
      const deadline = '2026-10-23T14:10:00+07:00';
      const rowsBefore = await paymentRows();

      const g = await gallery();
      assert.deepEqual(
        g.remainingPayments.filter((p) => p.status === 'Chờ thanh toán').map((p) => p.expiresAt),
        [deadline],
      );
      for (const job of Object.values(JOBS)) {
        assert.equal((await jobDetail(job)).notice, holdSentence(job.word, deadline));
        const held = await patch(job, 'Đang làm');
        assert.equal(held.status, 409, held.text);
        assert.deepEqual(held.body.error.details, { expiresAt: deadline });
      }

      now = deadline; // the legacy one runs out on the business clock: nothing is live any more
      assert.equal((await jobDetail(JOBS.shoot)).notice, null);
      const res = await patch(JOBS.shoot, 'Đang làm');
      assert.equal(res.status, 200, res.text);
      await assertNoPaymentOutcome(rowsBefore);
    });
  });
});
