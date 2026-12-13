import { after, before, beforeEach, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { seed } from '../db/seed/index.js';
import { migrate } from '../src/db.js';
import { paymentExpired } from '../src/gateway-deadline.js';
import { liveAttempt } from '../src/repositories/payments.js';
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

// Regressions for the open item *One clock for gateway deadlines* of BACKEND.md (Hằng, audit of
// 10 December 2026). Contracts: gallery.md and staff-jobs.md *Live, expired and paid*: a real
// gateway attempt is expired once the actual time reaches its gateway deadline, at every gallery
// read and staff check, without a payments request first; payments.md: expiry receives the actual
// gateway clock explicitly and a legacy VNPay URL may still supply a read-only fallback deadline.
//
// Two gaps, kept apart:
// 1. Capture point of the actual clock. The gallery and staff jobs compare the stored deadline with
//    PostgreSQL's CURRENT_TIMESTAMP, the start of the transaction. A staff PATCH begins its
//    transaction, then waits for the booking row lock; the comparison is made after the wait, at a
//    time the transaction start no longer represents. The payment side (liveAttempt, paymentExpired)
//    compares with the actual time it is given. Shown over HTTP with a lock held by the test and the
//    deadline placed between the PATCH's transaction start (pg_stat_activity.xact_start) and the
//    moment it reads; the lock is released only once the database clock (clock_timestamp()) is
//    observed past the deadline. Polling, never a fixed sleep; no clock is changed.
//    Not covered: a difference between the database server's clock and Node's clock (needs a
//    machine clock change or a source seam), and the same transaction-start capture in the
//    selection save and `Nhận ảnh`, which have the same structure but are not exercised here. A
//    repository comparison that passed an explicit later time to paymentExpired only was removed
//    on 10 December 2026: it compared a chosen policy, not two reads at one observed time; the
//    audit report keeps it as a diagnostic.
// 2. Legacy VNPay attempt not backfilled. Before Vy's `3344ebe` a VNPay attempt was stored with
//    gateway_expires_at NULL and a business expires_at; migration 010 backfills it from the stored
//    checkout URL. Until then the payment endpoints still read that URL's deadline; the gallery and
//    staff jobs do not. The attempt is created through POST /api/payments (test signing, no
//    sandbox call) and then given that historical shape by a fixture: constructed data, not a
//    transaction known to a gateway. Gallery and staff are read before any payments endpoint,
//    because GET /api/payments/{id} stores the expiry and would erase the difference.
//
// Expected failures (the invariant, not today's behaviour, is asserted): the lock-wait PATCH and
// the unbackfilled legacy attempt, both over HTTP. The controls must pass.

const START = vn('2026-10-23T14:00');
const LINK = 'https://example.com/anh-cuoi/GS-1020';
const CHOICE = [12, 4, 7].map((n) => photoIdOf('GS-1020', n));
const SHOOT = { id: 'job-GS-1020-shoot', user: 'tuan' };
const OPEN = ['Chưa bắt đầu', 'Đang làm'];
// A VNPay deadline already behind the actual time of this audit (1 December 2026, 09:00 +07:00),
// the stamp Vy's R8 tests use.
const PAST_STAMP = '20261201090000';
const PAST_DEADLINE = new Date('2026-12-01T09:00:00+07:00');

describe('gallery and staff expiry against the payment clock', () => {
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
  const galleryStatus = async (id) => {
    const res = await server.request('GET', '/api/bookings/GS-1020/gallery', as('linh'));
    assert.equal(res.status, 200, res.text);
    const g = res.body.gallery;
    return {
      status: g.remainingPayments.find((p) => p.id === id).status,
      canPay: g.canPayRemaining,
    };
  };
  const shootDetail = async () => {
    const res = await server.request('GET', `/api/staff/jobs/${SHOOT.id}`, as(SHOOT.user));
    assert.equal(res.status, 200, res.text);
    return { notice: res.body.job.notice, allowed: res.body.job.allowedStatuses };
  };
  const patchShoot = (status) =>
    server.request('PATCH', `/api/staff/jobs/${SHOOT.id}`, { ...as(SHOOT.user), body: { status } });
  const paymentRead = async (id) => {
    const res = await server.request('GET', `/api/payments/${id}`, as('linh'));
    assert.equal(res.status, 200, res.text);
    return res.body.payment.status;
  };
  const row = async (id) => (await db.query('SELECT * FROM payments WHERE id = $1', [id])).rows[0];
  const dbNow = async () => (await db.query('SELECT clock_timestamp() AS t')).rows[0].t;
  const isAfter = async (a, b) =>
    (await db.query('SELECT $1::timestamptz > $2::timestamptz AS after', [a, b])).rows[0].after;

  // A staff PATCH of the shoot job from Hoàn thành to Đang làm, started while the test holds the
  // booking lock. Once the PATCH is blocked, the attempt's deadline is set to its transaction start
  // plus `offsetMs`; the lock (with that change) is released only after the database clock is seen
  // past the deadline. `withBookingLockHeld` owns and releases the holder's client exactly once;
  // the PATCH is always awaited after the lock is gone, also when the setup fails, so no request
  // outlives the test. Its promise never rejects: a network error is returned and rethrown here.
  async function patchAfterLockWait(paymentId, offsetMs) {
    let settled = null;
    let setup;
    try {
      setup = await withBookingLockHeld(db, 'GS-1020', async (holder) => {
        settled = patchShoot('Đang làm').then(
          (res) => ({ res }),
          (error) => ({ error }),
        );
        const blocked = await waitForBlockedLock(holder);
        const deadline = await setGatewayDeadline(
          holder,
          'GS-1020',
          paymentId,
          blocked.xactStart,
          offsetMs,
        );
        const observed = await waitUntilActualTimePasses(holder, deadline);
        return { blocked, deadline, observed };
      });
    } finally {
      await settled;
    }
    const outcome = await settled;
    if (outcome.error) throw outcome.error;
    return { res: outcome.res, ...setup };
  }

  describe('1. capture point: a staff PATCH that waited for the booking lock', () => {
    test('a deadline passed after the PATCH began but before it read is expired (expected red)', async () => {
      const payment = await createRealAttempt();
      const { res, blocked, deadline, observed } = await patchAfterLockWait(payment.id, 1);
      // Preconditions, compared by PostgreSQL at microsecond precision: the deadline is after the
      // PATCH's transaction start, and the actual time was past it before the lock was released,
      // so before the PATCH read the payment.
      assert.ok(await isAfter(deadline, blocked.xactStart), 'deadline after the PATCH began');
      assert.ok(await isAfter(observed, deadline), 'actual time past the deadline before release');
      // The same stored row, unchanged since the lock was released, on the payment side with a
      // database observation made after the PATCH as its actual time, and in a gallery read made
      // afterwards.
      const stored = await row(payment.id);
      assert.equal(stored.status, 'Chờ thanh toán');
      const later = await dbNow();
      const observedAll = {
        patchStatus: res.status,
        patchJob: res.body.job?.status ?? res.body.error?.message,
        paymentsLive: Boolean(
          await liveAttempt(db, 'GS-1020', 'remaining', new Date(START), later),
        ),
        paymentsExpired: paymentExpired(stored, new Date(START), later),
        gallery: (await galleryStatus(payment.id)).status,
      };
      assert.deepEqual(observedAll, {
        patchStatus: 200,
        patchJob: 'Đang làm',
        paymentsLive: false,
        paymentsExpired: true,
        gallery: 'Thất bại',
      });
    });

    test('control: a deadline before the PATCH began is expired after the same lock wait', async () => {
      const payment = await createRealAttempt();
      const { res, blocked, deadline } = await patchAfterLockWait(payment.id, -1);
      assert.ok(await isAfter(blocked.xactStart, deadline), 'deadline before the PATCH began');
      assert.equal(res.status, 200, res.text);
      assert.equal(res.body.job.status, 'Đang làm');
      assert.equal((await row(payment.id)).status, 'Chờ thanh toán', 'the PATCH wrote no payment');
    });
  });

  describe('2. legacy VNPay attempt with only its checkout URL deadline', () => {
    const LEGACY = { createdAt: START, expiresAt: vn('2026-10-23T14:15') };

    test('before migration 010 gallery and staff agree with the payment read (expected red)', async () => {
      const payment = await createRealAttempt();
      await shapeLegacyVnpayAttempt(db, 'GS-1020', payment.id, {
        ...LEGACY,
        expireDate: PAST_STAMP,
      });
      assert.ok((await dbNow()) > PAST_DEADLINE && new Date() > PAST_DEADLINE);
      assert.equal((await row(payment.id)).gateway_expires_at, null);
      // Read-only first: gallery, staff detail; then the staff PATCH (writes only its job).
      const gallery = await galleryStatus(payment.id);
      const detail = await shootDetail();
      const patch = await patchShoot('Đang làm');
      const stillPending = (await row(payment.id)).status;
      // Last, Vy's payment read of the same snapshot; it stores the expiry.
      const payments = await paymentRead(payment.id);
      assert.equal(
        stillPending,
        'Chờ thanh toán',
        'nothing expired the row before the payment read',
      );
      assert.deepEqual(
        {
          gallery: gallery.status,
          canPay: gallery.canPay,
          notice: detail.notice,
          allowed: detail.allowed,
          patch: patch.status,
          payments,
        },
        {
          gallery: 'Thất bại',
          canPay: true,
          notice: null,
          allowed: OPEN,
          patch: 200,
          payments: 'Thất bại',
        },
      );
    });

    test('control: after migration 010 backfills the stored deadline, gallery and staff see it expired', async () => {
      const payment = await createRealAttempt();
      await shapeLegacyVnpayAttempt(db, 'GS-1020', payment.id, {
        ...LEGACY,
        expireDate: PAST_STAMP,
      });
      await db.query('DELETE FROM schema_migrations WHERE name = $1', [
        '010-backfill-gateway-deadlines.sql',
      ]);
      assert.ok((await migrate(db)).includes('010-backfill-gateway-deadlines.sql'));
      const backfilled = await row(payment.id);
      assert.equal(backfilled.gateway_expires_at.getTime(), PAST_DEADLINE.getTime());
      assert.equal(backfilled.status, 'Chờ thanh toán');
      assert.deepEqual(await galleryStatus(payment.id), { status: 'Thất bại', canPay: true });
      assert.deepEqual(await shootDetail(), { notice: null, allowed: OPEN });
      const patch = await patchShoot('Đang làm');
      assert.equal(patch.status, 200, patch.text);
      assert.equal(await paymentRead(payment.id), 'Thất bại');
    });

    for (const [name, mutate] of [
      ['a malformed vnp_ExpireDate', { expireDate: '20261399090000' }],
      [
        'an untrusted host',
        {
          redirectUrl: 'https://evil.example/paymentv2/vpcpay.html?vnp_ExpireDate=' + PAST_STAMP,
        },
      ],
    ]) {
      test(`control: ${name} is not trusted; both sides follow the business clock`, async () => {
        const payment = await createRealAttempt();
        await shapeLegacyVnpayAttempt(db, 'GS-1020', payment.id, { ...LEGACY, ...mutate });
        const gallery = await galleryStatus(payment.id);
        const detail = await shootDetail();
        const payments = await paymentRead(payment.id);
        assert.equal(gallery.status, 'Chờ thanh toán');
        assert.deepEqual(detail.allowed, []);
        assert.match(detail.notice, /sau 14:15 ngày 23\/10\/2026\.$/);
        assert.equal(payments, 'Chờ thanh toán');
        assert.equal((await row(payment.id)).gateway_expires_at, null);
      });
    }
  });
});
