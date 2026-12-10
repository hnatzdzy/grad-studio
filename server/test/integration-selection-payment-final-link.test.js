import { after, before, beforeEach, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { setTimeout as pause } from 'node:timers/promises';
import { seed } from '../db/seed/index.js';
import { gatewayEnv, signedReturn } from './helpers/f7.js';
import { seededTestDb, setBookingState, startTestServer, tokenFor } from './helpers/index.js';
import { photoIdOf, saveSelectionRows } from './fixtures/staff-gallery.js';

// F9 after #77 was merged, through production endpoints only:
// - the customer's PUT /api/bookings/GS-1020/selection racing the signed confirmation of her 70 %
//   (POST /api/payments, then POST /api/payments/vnpay/confirm with a test-signed return, as the
//   existing F7 tests do; no gateway is called), in both orders;
// - Thảo's PUT /api/admin/bookings/GS-1020/final-link, then the customer's gallery, Nhận ảnh and a
//   second read.
// Setup that is not an endpoint is named where used: GS-1020's saved choice and status come from
// the existing test helpers, the edit job's `Hoàn thành` from one SQL update (the staff flow has
// its own tests). A test-only trigger holds one transaction on an advisory lock, so the order of
// the two writes is proven by the database locks; it is dropped in `finally`.

const NOW = new Date('2026-10-23T14:00:00+07:00');
const CODE = 'GS-1020';
const SAVED = [1, 2, 3].map((n) => photoIdOf(CODE, n));
const NEXT = [1, 2, 3, 4].map((n) => photoIdOf(CODE, n));
const LOCKED = 'Bạn đã thanh toán 70%, danh sách ảnh đã khóa.';
const LINK = 'https://files.example.org/GS-1020';

describe('F9 integration: selection, 70 % confirmation and the Admin final link', () => {
  let db;
  let server;
  before(async () => {
    db = await seededTestDb();
    server = await startTestServer({ db, now: () => NOW, env: gatewayEnv });
  });
  after(async () => {
    await server.close();
    await db.end();
  });
  beforeEach(async () => {
    await seed(db);
    // Helper setup: a saved choice of three photos, GS-1020 `Đã đặt lịch` with its jobs.
    await saveSelectionRows(db, CODE, SAVED);
    await setBookingState(db, CODE, 'Đã đặt lịch');
  });

  const call = (method, path, name, body) =>
    server.request(method, path, { token: tokenFor(name), body });
  const save = (photoIds) => call('PUT', `/api/bookings/${CODE}/selection`, 'linh', { photoIds });
  const gallery = async () => {
    const res = await call('GET', `/api/bookings/${CODE}/gallery`, 'linh');
    assert.equal(res.status, 200, res.text);
    return res.body.gallery;
  };
  // A pending remaining attempt through the production endpoint.
  async function attempt() {
    const res = await call('POST', '/api/payments', 'linh', {
      bookingCode: CODE,
      type: 'remaining',
    });
    assert.equal(res.status, 201, res.text);
    assert.equal(res.body.payment.status, 'Chờ thanh toán');
    return res.body;
  }
  const confirm = (redirectUrl) =>
    call('POST', '/api/payments/vnpay/confirm', 'linh', { parameters: signedReturn(redirectUrl) });
  const selectionRows = async () =>
    (
      await db.query(
        'SELECT photo_id FROM selection_photos WHERE booking_code = $1 ORDER BY position',
        [CODE],
      )
    ).rows.map((r) => r.photo_id);
  const remaining = async () =>
    (
      await db.query(
        "SELECT status FROM payments WHERE booking_code = $1 AND type = 'remaining' ORDER BY id",
        [CODE],
      )
    ).rows.map((r) => r.status);

  async function waitForLockWait(advisory) {
    const deadline = Date.now() + 5000;
    while (Date.now() < deadline) {
      const { rows } = await db.query(
        `SELECT 1 FROM pg_stat_activity WHERE datname = current_database()
           AND wait_event_type = 'Lock' AND (wait_event = 'advisory') = $1`,
        [advisory],
      );
      if (rows.length) return;
      await pause(10);
    }
    assert.fail(`no backend waited for ${advisory ? 'the advisory' : 'a row'} lock`);
  }

  // Test control only: holds the transaction that fires the trigger on advisory lock `key`.
  async function withHold({ table, event, when }, key, run) {
    const fn = `f9_integration_hold_${table}`;
    const holder = await db.connect();
    let held = false;
    try {
      await db.query(`DROP TRIGGER IF EXISTS ${fn} ON ${table}`);
      await db.query(`CREATE OR REPLACE FUNCTION ${fn}() RETURNS trigger LANGUAGE plpgsql AS $$
        BEGIN IF ${when} THEN PERFORM pg_advisory_xact_lock(${key}); END IF; RETURN NEW; END $$`);
      await db.query(`CREATE TRIGGER ${fn} AFTER ${event} ON ${table}
        FOR EACH ROW EXECUTE FUNCTION ${fn}()`);
      await holder.query('SELECT pg_advisory_lock($1)', [key]);
      held = true;
      return await run(async () => {
        await holder.query('SELECT pg_advisory_unlock($1)', [key]);
        held = false;
      });
    } finally {
      if (held) await holder.query('SELECT pg_advisory_unlock($1)', [key]);
      holder.release();
      await db.query(`DROP TRIGGER IF EXISTS ${fn} ON ${table}`);
      await db.query(`DROP FUNCTION IF EXISTS ${fn}()`);
    }
  }

  test('a pending attempt alone does not lock the choice; a confirmed one does', async () => {
    const { redirectUrl } = await attempt();
    const saved = await save(NEXT);
    assert.equal(saved.status, 200, saved.text);
    assert.deepEqual(saved.body.gallery.selection.photoIds, NEXT);
    assert.equal(saved.body.gallery.selection.locked, false);
    const ok = await confirm(redirectUrl);
    assert.equal(ok.status, 200, ok.text);
    assert.equal(ok.body.payment.status, 'Đã thanh toán');
    const refused = await save(SAVED);
    assert.equal(refused.status, 409, refused.text);
    assert.deepEqual(refused.body, { error: { code: 'INVALID_STATUS', message: LOCKED } });
    assert.deepEqual(await selectionRows(), NEXT);
    assert.equal((await gallery()).selection.locked, true);
  });

  test('race, the save commits first: the confirmation then locks the saved four photos', async () => {
    const { redirectUrl } = await attempt();
    await withHold(
      { table: 'selection_photos', event: 'INSERT', when: 'TRUE' },
      36201,
      async (release) => {
        const saving = save(NEXT);
        await waitForLockWait(true); // the save holds the booking row
        const confirming = confirm(redirectUrl);
        await waitForLockWait(false); // the confirmation waits for that row
        await release();
        const saved = await saving;
        assert.equal(saved.status, 200, saved.text);
        assert.deepEqual(saved.body.gallery.selection.photoIds, NEXT);
        const ok = await confirming;
        assert.equal(ok.status, 200, ok.text);
        assert.equal(ok.body.payment.status, 'Đã thanh toán');
      },
    );
    assert.deepEqual(await selectionRows(), NEXT);
    assert.deepEqual(await remaining(), ['Đã thanh toán']);
    const g = await gallery();
    assert.deepEqual(g.selection.photoIds, NEXT);
    assert.equal(g.selection.locked, true);
    const refused = await save(SAVED);
    assert.equal(refused.status, 409, refused.text);
    assert.deepEqual(await selectionRows(), NEXT);
  });

  test('race, the confirmation commits first: the save is refused and the paid choice stays', async () => {
    const { redirectUrl } = await attempt();
    await withHold(
      { table: 'payments', event: 'UPDATE', when: "NEW.status = 'Đã thanh toán'" },
      36202,
      async (release) => {
        const confirming = confirm(redirectUrl);
        await waitForLockWait(true); // the confirmation holds the booking row
        const saving = save(NEXT);
        await waitForLockWait(false); // the save waits for that row
        await release();
        const ok = await confirming;
        assert.equal(ok.status, 200, ok.text);
        assert.equal(ok.body.payment.status, 'Đã thanh toán');
        const refused = await saving;
        assert.equal(refused.status, 409, refused.text);
        assert.deepEqual(refused.body, { error: { code: 'INVALID_STATUS', message: LOCKED } });
      },
    );
    assert.deepEqual(await selectionRows(), SAVED);
    assert.deepEqual(await remaining(), ['Đã thanh toán']);
    const g = await gallery();
    assert.deepEqual(g.selection.photoIds, SAVED);
    assert.equal(g.selection.locked, true);
  });

  test('final link through PUT /api/admin/bookings/{code}/final-link, then Nhận ảnh and a second read', async () => {
    const putLink = () =>
      call('PUT', `/api/admin/bookings/${CODE}/final-link`, 'thao', { finalFileUrl: LINK });
    // Before the 70 % is paid: refused, nothing stored.
    let refused = await putLink();
    assert.equal(refused.status, 409, refused.text);
    const { redirectUrl } = await attempt();
    assert.equal((await confirm(redirectUrl)).status, 200);
    // Paid, edit job not done: still refused.
    refused = await putLink();
    assert.equal(refused.status, 409, refused.text);
    assert.equal((await gallery()).finalFileUrl, null);
    // SQL setup: the edit job is done (the staff completion flow has its own tests).
    const done = await db.query(
      "UPDATE jobs SET status = 'Hoàn thành', updated_at = $2 WHERE booking_code = $1 AND type = 'edit'",
      [CODE, NOW],
    );
    assert.equal(done.rowCount, 1);
    const stored = await putLink();
    assert.equal(stored.status, 200, stored.text);
    assert.equal(stored.body.booking.finalFileUrl, LINK);
    assert.equal(stored.body.booking.status, 'Đã đặt lịch');

    const before = await gallery();
    assert.equal(before.finalFileUrl, LINK);
    assert.equal(before.canReceive, true);
    assert.equal(before.bookingStatus, 'Đã đặt lịch');
    const received = await call('POST', `/api/bookings/${CODE}/receive`, 'linh');
    assert.equal(received.status, 200, received.text);
    assert.equal(received.body.gallery.bookingStatus, 'Hoàn thành');
    const again = await gallery();
    assert.equal(again.bookingStatus, 'Hoàn thành');
    assert.equal(again.finalFileUrl, LINK);
    assert.equal(again.canReceive, false);
    const admin = await call('GET', `/api/admin/bookings/${CODE}`, 'thao');
    assert.equal(admin.status, 200, admin.text);
    assert.equal(admin.body.booking.status, 'Hoàn thành');
    assert.equal(admin.body.booking.finalFileUrl, LINK);
    // The link cannot be replaced after receipt.
    const late = await putLink();
    assert.equal(late.status, 409, late.text);
  });
});
