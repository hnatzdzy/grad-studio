import { after, before, beforeEach, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { seed } from '../db/seed/index.js';
import { remainingPayments } from '../src/repositories/gallery.js';
import { loadState, paymentDto } from '../src/services/gallery-state.js';
import { seededTestDb } from './helpers/index.js';
import { addRemainingPayment, vn } from './fixtures/staff-gallery.js';

// The exact gateway deadline of a remaining payment, at the repository and state level (Hằng).
// Contracts: gallery.md and staff-jobs.md *Live, expired and paid*: a real gateway attempt is
// expired when the actual time reaches its stored gateway deadline, at that instant exactly; an
// attempt with no gateway deadline follows its business deadline on the business clock.
//
// This is not an HTTP test. The actual time used for gateway deadlines is the one the caller
// captured (Vy's paymentExpired, as the payment endpoints use it), so each test gives the
// production repository and state functions one explicit actual time, ACTUAL_NOW, and sets a
// gateway deadline relative to it (equal, one second before, one second after). Before the
// 10/12/2026 source fix this time was the database's CURRENT_TIMESTAMP of the transaction; the
// assertions are unchanged. Each test runs in a transaction that is rolled back. The HTTP path of
// the same rule, one minute past the deadline, is covered by gallery-staff-payment-expiry.test.js.

const BUSINESS_NOW = new Date(vn('2026-10-23T14:00'));
const ACTUAL_NOW = new Date(vn('2026-12-10T15:00'));

describe('gallery remaining payments at the gateway deadline', () => {
  let db;
  before(async () => {
    db = await seededTestDb();
  });
  after(async () => {
    await db?.end();
  });
  beforeEach(async () => {
    await seed(db);
  });

  // Runs `body` in one transaction on one client, then rolls it back.
  async function inTransaction(body) {
    const client = await db.connect();
    try {
      await client.query('BEGIN');
      await body(client);
    } finally {
      await client.query('ROLLBACK');
      client.release();
    }
  }
  // A remaining payment of GS-1020 with the given status and a gateway deadline at ACTUAL_NOW
  // plus `offset` (an interval such as '0 seconds' or '-1 second').
  async function gatewayAttempt(q, status, offset) {
    const id = await addRemainingPayment(q, 'GS-1020', {
      status,
      createdAt: vn('2026-10-23T13:00'),
      expiresAt: vn('2026-10-23T13:15'),
      settledAt: status === 'Chờ thanh toán' ? null : vn('2026-10-23T13:05'),
    });
    await q.query(
      `UPDATE payments
       SET gateway_expires_at = $3::timestamptz + $2::interval,
           expires_at = $3::timestamptz + $2::interval,
           created_at = $3::timestamptz + $2::interval - interval '15 minutes'
       WHERE id = $1`,
      [id, offset, ACTUAL_NOW],
    );
    return id;
  }
  const byId = (rows, id) => rows.find((r) => r.id === id);

  test('a pending gateway attempt is expired at its deadline exactly, and after it, not before', async () => {
    await inTransaction(async (q) => {
      const equal = await gatewayAttempt(q, 'Chờ thanh toán', '0 seconds');
      const passed = await gatewayAttempt(q, 'Chờ thanh toán', '-1 second');
      const ahead = await gatewayAttempt(q, 'Chờ thanh toán', '1 second');
      // The business clock is long before every gateway deadline here.
      const rows = await remainingPayments(q, 'GS-1020', BUSINESS_NOW, ACTUAL_NOW);
      assert.equal(byId(rows, equal).expired, true);
      assert.equal(byId(rows, passed).expired, true);
      assert.equal(byId(rows, ahead).expired, false);

      const state = await loadState(q, 'GS-1020', BUSINESS_NOW, { realNow: ACTUAL_NOW });
      const aheadRow = byId(rows, ahead);
      assert.equal(state.liveUntil.getTime(), aheadRow.expires_at.getTime());
      const dto = paymentDto(byId(state.payments, equal), BUSINESS_NOW);
      assert.equal(dto.status, 'Thất bại');
      assert.equal(dto.settledAt, dto.expiresAt);
      assert.equal(paymentDto(byId(state.payments, ahead), BUSINESS_NOW).status, 'Chờ thanh toán');
    });
  });

  test('with only an expired gateway attempt nothing is live', async () => {
    await inTransaction(async (q) => {
      await gatewayAttempt(q, 'Chờ thanh toán', '0 seconds');
      const state = await loadState(q, 'GS-1020', BUSINESS_NOW, { realNow: ACTUAL_NOW });
      assert.equal(state.liveUntil, null);
    });
  });

  test('a paid gateway attempt stays paid with its own settledAt after the deadline', async () => {
    await inTransaction(async (q) => {
      const id = await gatewayAttempt(q, 'Đã thanh toán', '-1 second');
      const rows = await remainingPayments(q, 'GS-1020', BUSINESS_NOW, ACTUAL_NOW);
      assert.equal(byId(rows, id).expired, false);
      const dto = paymentDto(byId(rows, id), BUSINESS_NOW);
      assert.equal(dto.status, 'Đã thanh toán');
      assert.equal(dto.settledAt, '2026-10-23T13:05:00+07:00');
    });
  });

  test('without a gateway deadline the business deadline decides, at its instant exactly', async () => {
    await inTransaction(async (q) => {
      const id = await addRemainingPayment(q, 'GS-1020', {
        status: 'Chờ thanh toán',
        createdAt: vn('2026-10-23T13:55'),
        expiresAt: vn('2026-10-23T14:10'),
      });
      const before = await remainingPayments(
        q,
        'GS-1020',
        new Date(vn('2026-10-23T14:09')),
        ACTUAL_NOW,
      );
      assert.equal(byId(before, id).expired, false);
      const at = await remainingPayments(
        q,
        'GS-1020',
        new Date(vn('2026-10-23T14:10')),
        ACTUAL_NOW,
      );
      assert.equal(byId(at, id).expired, true);
      const state = await loadState(q, 'GS-1020', new Date(vn('2026-10-23T14:10')), {
        realNow: ACTUAL_NOW,
      });
      assert.equal(state.liveUntil, null);
    });
  });
});
