import { after, before, beforeEach, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { seed } from '../db/seed/index.js';
import { vnIso, vnParts } from '../src/time.js';
import { seededTestDb, setBookingState, startTestServer, tokenFor } from './helpers/index.js';
import { gatewayEnv } from './helpers/f7.js';
import { photoIdOf, saveSelectionRows, vn } from './fixtures/staff-gallery.js';
import {
  setGatewayDeadline,
  shapeLegacyVnpayAttempt,
  waitForBlockedLock,
  waitUntilActualTimePasses,
  withBookingLockHeld,
} from './fixtures/gallery-expiry-clock-regression.js';

// Controls added with the source fix of 10 December 2026 (Hằng), beside the committed regressions
// of gallery-expiry-clock-regression.test.js. Policy confirmed by Vy: gallery and staff decide a
// remaining payment with Vy's paymentExpired/gatewayDeadline, the business deadline on APP_NOW and
// the gateway deadline on the actual time captured after the booking lock (locking paths) or at the
// check (read-only paths); a VNPay attempt without a stored gateway deadline falls back to its
// trusted stored checkout URL. These cases must stay green on both sides of the change that they
// do not depend on:
// 1. a live attempt still holds after a lock wait (the fix must not expire too early);
// 2. the selection save, a locking gallery path, answers with a payment that expired while it
//    waited for the lock;
// 3. a legacy URL-only VNPay attempt whose URL deadline is still ahead is live everywhere, and the
//    deadline named by the staff hold is the one the payment side names (PO 37).
// Every attempt is created through POST /api/payments with test signing; no gateway is contacted.
// Case 3's row is then given the pre-`3344ebe` shape by a fixture: constructed data.

const START = vn('2026-10-23T14:00');
const LINK = 'https://example.com/anh-cuoi/GS-1020';
const CHOICE = [12, 4, 7].map((n) => photoIdOf('GS-1020', n));
const SHOOT = { id: 'job-GS-1020-shoot', user: 'tuan' };

// A VNPay `vnp_ExpireDate` (Vietnam time) one day after the actual time of the run.
const stampOneDayAhead = () => {
  const deadline = new Date(Math.floor(Date.now() / 1000) * 1000 + 24 * 60 * 60 * 1000);
  const { isoDate, iso } = vnParts(deadline);
  return { deadline, stamp: isoDate.replaceAll('-', '') + iso.slice(11, 19).replaceAll(':', '') };
};

describe('gallery and staff expiry controls for the shared payment clock', () => {
  let db;
  let server;
  before(async () => {
    db = await seededTestDb();
    server = await startTestServer({ db, now: () => new Date(START), env: gatewayEnv });
  });
  after(async () => {
    await server?.close();
    await db?.end();
  });
  beforeEach(async () => {
    await seed(db);
    await saveSelectionRows(db, 'GS-1020', CHOICE);
    await setBookingState(db, 'GS-1020', { status: 'Đã đặt lịch', finalLink: LINK });
  });

  const as = (user) => ({ token: tokenFor(user) });
  const createRealAttempt = async () => {
    const res = await server.request('POST', '/api/payments', {
      ...as('linh'),
      body: { bookingCode: 'GS-1020', type: 'remaining' },
    });
    assert.equal(res.status, 201, res.text);
    return res.body.payment;
  };
  const galleryOf = async () => {
    const res = await server.request('GET', '/api/bookings/GS-1020/gallery', as('linh'));
    assert.equal(res.status, 200, res.text);
    return res.body.gallery;
  };
  const shootDetail = async () => {
    const res = await server.request('GET', `/api/staff/jobs/${SHOOT.id}`, as(SHOOT.user));
    assert.equal(res.status, 200, res.text);
    return res.body.job;
  };
  const patchShoot = (status) =>
    server.request('PATCH', `/api/staff/jobs/${SHOOT.id}`, { ...as(SHOOT.user), body: { status } });
  const row = async (id) => (await db.query('SELECT * FROM payments WHERE id = $1', [id])).rows[0];

  // Sends `send()` while the test holds GS-1020's booking lock, waits until it is blocked on the
  // lock (pg_stat_activity), runs `whileBlocked(holder, blocked)` and releases the lock. The request
  // is always awaited after the lock is gone; its promise never rejects.
  async function afterLockWait(send, whileBlocked = async () => {}) {
    let settled = null;
    try {
      await withBookingLockHeld(db, 'GS-1020', async (holder) => {
        settled = send().then(
          (res) => ({ res }),
          (error) => ({ error }),
        );
        await whileBlocked(holder, await waitForBlockedLock(holder));
      });
    } finally {
      await settled;
    }
    const outcome = await settled;
    if (outcome.error) throw outcome.error;
    return outcome.res;
  }

  test('1. a live attempt still holds the shoot job after the PATCH waited for the lock', async () => {
    const payment = await createRealAttempt();
    const stored = await row(payment.id);
    assert.ok(stored.gateway_expires_at > new Date(), 'the real deadline is ahead');
    const res = await afterLockWait(() => patchShoot('Đang làm'));
    assert.equal(res.status, 409, res.text);
    assert.equal(res.body.error.code, 'INVALID_STATUS');
    assert.deepEqual(res.body.error.details, { expiresAt: vnIso(stored.gateway_expires_at) });
    const { time, date } = vnParts(stored.gateway_expires_at);
    assert.equal(
      res.body.error.message,
      `Khách đang thanh toán 70%. Bạn có thể cập nhật việc chụp sau ${time} ngày ${date}.`,
    );
    const g = await galleryOf();
    assert.equal(g.remainingPayments.find((p) => p.id === payment.id).status, 'Chờ thanh toán');
    assert.equal((await row(payment.id)).status, 'Chờ thanh toán');
  });

  test('2. the selection save answers with an attempt that expired while it waited for the lock', async () => {
    const payment = await createRealAttempt();
    const res = await afterLockWait(
      () =>
        server.request('PUT', '/api/bookings/GS-1020/selection', {
          ...as('linh'),
          body: { photoIds: CHOICE },
        }),
      async (holder, blocked) => {
        const deadline = await setGatewayDeadline(
          holder,
          'GS-1020',
          payment.id,
          blocked.xactStart,
          1,
        );
        await waitUntilActualTimePasses(holder, deadline);
      },
    );
    assert.equal(res.status, 200, res.text);
    const answered = res.body.gallery.remainingPayments.find((p) => p.id === payment.id);
    assert.equal(answered.status, 'Thất bại');
    assert.equal(answered.settledAt, answered.expiresAt);
    assert.equal((await row(payment.id)).status, 'Chờ thanh toán', 'the save wrote no payment');
  });

  test('3. a legacy URL-only VNPay attempt still ahead is live, held to its URL deadline', async () => {
    const payment = await createRealAttempt();
    const { deadline, stamp } = stampOneDayAhead();
    await shapeLegacyVnpayAttempt(db, 'GS-1020', payment.id, {
      createdAt: START,
      expiresAt: vn('2026-10-23T14:15'),
      expireDate: stamp,
    });
    assert.equal((await row(payment.id)).gateway_expires_at, null);
    const { time, date } = vnParts(deadline);
    const hold = `Khách đang thanh toán 70%. Bạn có thể cập nhật việc chụp sau ${time} ngày ${date}.`;

    // Read-only first, then the staff PATCH and PO 37, and Vy's payment read last.
    const g = await galleryOf();
    const listed = g.remainingPayments.find((p) => p.id === payment.id);
    assert.equal(listed.status, 'Chờ thanh toán');
    assert.equal(listed.expiresAt, '2026-10-23T14:15:00+07:00', 'the served expiresAt is the row');
    const detail = await shootDetail();
    assert.deepEqual(detail.allowedStatuses, []);
    assert.equal(detail.notice, hold);
    const patch = await patchShoot('Đang làm');
    assert.equal(patch.status, 409, patch.text);
    assert.deepEqual(patch.body.error.details, { expiresAt: vnIso(deadline) });
    const again = await server.request('POST', '/api/payments', {
      ...as('linh'),
      body: { bookingCode: 'GS-1020', type: 'remaining' },
    });
    assert.equal(again.status, 409, again.text);
    assert.deepEqual(again.body.error.details, {
      paymentId: payment.id,
      expiresAt: vnIso(deadline),
    });
    const read = await server.request('GET', `/api/payments/${payment.id}`, as('linh'));
    assert.equal(read.status, 200, read.text);
    assert.equal(read.body.payment.status, 'Chờ thanh toán');
    const after = await row(payment.id);
    assert.equal(after.status, 'Chờ thanh toán');
    assert.equal(after.gateway_expires_at, null, 'no read backfilled the stored deadline');
  });
});
