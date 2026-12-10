import { after, before, beforeEach, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { setTimeout as pause } from 'node:timers/promises';
import { seed } from '../db/seed/index.js';
import { seededTestDb, startTestServer, tokenFor } from './helpers/index.js';

// PO 36 across the two production APIs, after #77 was merged: Thảo's proposal goes through
// POST /api/admin/conversations/{id}/proposals (Yến), Linh's answer and booking requests through
// the customer conversation endpoints (Hằng), and the booking through POST /api/admin/bookings
// (Yến). No HTTP adapter and no shared helper is called. SQL appears only as test control, named
// where used: a trigger that holds one transaction on an advisory lock, so that the order of the
// two writes is proven by the database locks rather than by timing. Triggers and functions are
// dropped in `finally`.
//
// Not covered here: a booking request stored before PO 36 existed (legacy extras). That is the
// finding of Vy's review on #77, which Yến is handling; these controls do not show it is safe.

const ID = 'conv-linh-pending';
const REASON = 'Khách đã gửi yêu cầu đổi giờ';
const NOW = new Date('2026-10-23T14:00:00+07:00');
const ASSIGNMENTS = { makeup: 'u-mai', shoot: 'u-tuan', edit: 'u-tuan' };
const BASE = Object.freeze({
  packageId: 'pkg-tot-nghiep-premium',
  preferredStart: '2026-10-24T09:00:00+07:00',
  extras: ['Trang điểm'],
});
const ANOTHER_DAY = { ...BASE, preferredStart: '2026-10-25T09:00:00+07:00' };
const ITEMS = [
  {
    label: 'Trang điểm',
    resources: ['staff:mai'],
    start: '2026-10-24T13:00:00+07:00',
    end: '2026-10-24T14:00:00+07:00',
  },
  {
    label: 'Chụp ảnh',
    resources: ['staff:tuan', 'room:phong-b'],
    start: '2026-10-24T14:00:00+07:00',
    end: '2026-10-24T16:00:00+07:00',
  },
];

describe('PO36 integration: customer and Admin production endpoints', () => {
  let db;
  let server;
  before(async () => {
    db = await seededTestDb();
    server = await startTestServer({ db, now: () => NOW });
  });
  after(async () => {
    await server.close();
    await db.end();
  });
  beforeEach(() => seed(db));

  const call = (method, path, name, body) =>
    server.request(method, path, { token: tokenFor(name), body });
  const request = (req, text = 'Yêu cầu đặt lịch tích hợp PO36.') =>
    call('POST', '/api/conversations/messages', 'linh', {
      kind: 'bookingRequest',
      text,
      request: req,
      conversationId: ID,
    });
  const createBooking = () =>
    call('POST', '/api/admin/bookings', 'thao', { conversationId: ID, assignments: ASSIGNMENTS });

  // Linh's request, Thảo's proposal and Linh's acceptance, each through its production endpoint.
  async function agree(req) {
    const sent = await request(req);
    assert.equal(sent.status, 201, sent.text);
    const proposed = await call('POST', `/api/admin/conversations/${ID}/proposals`, 'thao', {
      packageId: req.packageId,
      items: ITEMS,
    });
    assert.equal(proposed.status, 201, proposed.text);
    const proposal = proposed.body.conversation.currentProposal;
    assert.equal(proposal.status, 'pending');
    const answered = await call('POST', `/api/conversations/${ID}/proposal-answers`, 'linh', {
      proposalId: proposal.proposalId,
      decision: 'accepted',
    });
    assert.equal(answered.status, 201, answered.text);
    assert.equal(answered.body.conversation.status, 'Đã chốt lịch');
    return answered.body.conversation.currentProposal;
  }

  const rows = async (id = ID) => ({
    conversation: (await db.query('SELECT * FROM conversations WHERE id = $1', [id])).rows[0],
    proposals: (
      await db.query('SELECT * FROM proposals WHERE conversation_id = $1 ORDER BY id', [id])
    ).rows,
    messages: (
      await db.query('SELECT * FROM messages WHERE conversation_id = $1 ORDER BY seq', [id])
    ).rows,
    bookings: (
      await db.query('SELECT * FROM bookings WHERE conversation_id = $1 ORDER BY code', [id])
    ).rows,
  });

  // The proposal's agreed facts that a booking must copy, and the same facts of a booking.
  const agreed = (p) => ({
    packageId: p.packageId,
    price: p.price,
    editedPhotos: p.editedPhotos,
    makeupRequired: p.makeupRequired,
    headcount: p.headcount ?? null,
    items: p.items.map(({ label, resources, start, end }) => ({ label, resources, start, end })),
  });
  const booked = (b) => ({
    packageId: b.packageId,
    price: b.price,
    editedPhotos: b.editedPhotos,
    makeupRequired: b.makeupRequired ?? null,
    headcount: b.headcount ?? null,
    items: b.items.map(({ label, resources, start, end }) => ({ label, resources, start, end })),
  });

  // Waits until a backend of this database waits for an advisory lock (true) or a row lock.
  async function waitForLockWait(advisory) {
    const deadline = Date.now() + 5000;
    while (Date.now() < deadline) {
      const { rows: waiting } = await db.query(
        `SELECT 1 FROM pg_stat_activity WHERE datname = current_database()
           AND wait_event_type = 'Lock' AND (wait_event = 'advisory') = $1`,
        [advisory],
      );
      if (waiting.length) return;
      await pause(10);
    }
    assert.fail(`no backend waited for ${advisory ? 'the advisory' : 'a row'} lock`);
  }

  // Test control only: holds the transaction that fires `table`'s trigger on advisory lock `key`.
  async function withHold(table, when, key, run) {
    const fn = `po36_integration_hold_${table}`;
    const holder = await db.connect();
    let held = false;
    try {
      await db.query(`DROP TRIGGER IF EXISTS ${fn} ON ${table}`);
      await db.query(`CREATE OR REPLACE FUNCTION ${fn}() RETURNS trigger LANGUAGE plpgsql AS $$
        BEGIN IF ${when} THEN PERFORM pg_advisory_xact_lock(${key}); END IF; RETURN NEW; END $$`);
      await db.query(`CREATE TRIGGER ${fn} AFTER INSERT ON ${table}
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

  describe('race between the request and the booking (order proven by locks)', () => {
    test('the request commits first: POST /api/admin/bookings is refused with the PO36 reason, no booking', async () => {
      const proposal = await agree(BASE);
      await withHold('messages', "NEW.text = 'PO36 integration race'", 36101, async (release) => {
        const sent = request(ANOTHER_DAY, 'PO36 integration race');
        await waitForLockWait(true); // the request appended and still holds the thread locks
        const booking = createBooking();
        await waitForLockWait(false); // the booking waits for the conversation row
        await release();
        const res = await sent;
        assert.equal(res.status, 201, res.text);
        assert.equal(res.body.conversation.conversationId, ID);
        assert.equal(res.body.conversation.currentProposal.status, 'invalidated');
        assert.equal(res.body.conversation.currentProposal.invalidationReason, REASON);
        const refused = await booking;
        assert.equal(refused.status, 409, refused.text);
        assert.deepEqual(refused.body, { error: { code: 'INVALID_STATUS', message: REASON } });
      });
      const after = await rows();
      assert.deepEqual(after.bookings, []);
      assert.equal(after.conversation.status, 'Đang tư vấn');
      assert.equal(after.proposals.find((p) => p.id === proposal.proposalId).status, 'invalidated');
    });

    test('the booking commits first: the request goes to a new thread, the booking and its snapshot stay', async () => {
      const proposal = await agree(BASE);
      const before = await rows();
      let created;
      await withHold('bookings', 'TRUE', 36102, async (release) => {
        const booking = createBooking();
        await waitForLockWait(true); // the booking is inserted and still holds the thread
        const sent = request(ANOTHER_DAY);
        await waitForLockWait(false); // the request waits for the customer's thread rows
        await release();
        created = await booking;
        assert.equal(created.status, 201, created.text);
        const res = await sent;
        assert.equal(res.status, 201, res.text);
        const thread = res.body.conversation;
        assert.ok(![ID, 'conv-linh-1024', 'conv-linh-1020'].includes(thread.conversationId));
        assert.equal(thread.status, 'Chưa trả lời');
        assert.equal(thread.currentProposal, null);
      });
      const after = await rows();
      assert.equal(after.bookings.length, 1);
      assert.equal(after.bookings[0].code, created.body.booking.code);
      assert.deepEqual(after.proposals, before.proposals);
      assert.deepEqual(after.messages, before.messages);
      assert.equal(after.conversation.status, 'Đã chốt lịch');
      assert.deepEqual(booked(created.body.booking), agreed(proposal));
      assert.deepEqual(created.body.booking.extras, BASE.extras);
      // Read again through the Admin detail: the booking was not rewritten by the request.
      const detail = await call('GET', `/api/admin/bookings/${created.body.booking.code}`, 'thao');
      assert.equal(detail.status, 200, detail.text);
      assert.deepEqual(booked(detail.body.booking), agreed(proposal));
      assert.deepEqual(detail.body.booking.extras, BASE.extras);
    });
  });

  describe('costume-only changes keep the agreement; Trang điểm does not', () => {
    const CASES = {
      'Thuê áo cử nhân added': {
        base: BASE,
        next: { ...BASE, extras: ['Trang điểm', 'Thuê áo cử nhân'] },
      },
      'Thuê áo dài added': { base: BASE, next: { ...BASE, extras: ['Trang điểm', 'Thuê áo dài'] } },
      'Thuê áo cử nhân removed': {
        base: { ...BASE, extras: ['Trang điểm', 'Thuê áo cử nhân'] },
        next: BASE,
      },
      'Thuê áo dài removed': {
        base: { ...BASE, extras: ['Trang điểm', 'Thuê áo dài'] },
        next: BASE,
      },
    };
    for (const [name, { base, next }] of Object.entries(CASES)) {
      test(`${name}: the proposal stays accepted and the booking keeps time, price, photos and make-up`, async () => {
        const proposal = await agree(base);
        const res = await request(next);
        assert.equal(res.status, 201, res.text);
        assert.equal(res.body.conversation.conversationId, ID);
        assert.equal(res.body.conversation.status, 'Đã chốt lịch');
        assert.equal(res.body.conversation.currentProposal.status, 'accepted');
        assert.equal(
          Object.hasOwn(res.body.conversation.currentProposal, 'invalidationReason'),
          false,
        );
        const created = await createBooking();
        assert.equal(created.status, 201, created.text);
        assert.deepEqual(booked(created.body.booking), agreed(proposal));
        assert.deepEqual([...created.body.booking.extras].sort(), [...next.extras].sort());
      });
    }

    for (const [name, next] of Object.entries({
      'Trang điểm removed': { ...BASE, extras: [] },
      'Trang điểm removed while a costume is added': { ...BASE, extras: ['Thuê áo dài'] },
    })) {
      test(`${name}: the proposal is invalidated and POST /api/admin/bookings is refused`, async () => {
        const proposal = await agree(BASE);
        const res = await request(next);
        assert.equal(res.status, 201, res.text);
        assert.equal(res.body.conversation.currentProposal.proposalId, proposal.proposalId);
        assert.equal(res.body.conversation.currentProposal.status, 'invalidated');
        assert.equal(res.body.conversation.status, 'Đang tư vấn');
        const refused = await createBooking();
        assert.equal(refused.status, 409, refused.text);
        assert.deepEqual(refused.body, { error: { code: 'INVALID_STATUS', message: REASON } });
        assert.deepEqual((await rows()).bookings, []);
      });
    }

    test('after an invalidation a new Admin proposal, accepted again, can be booked', async () => {
      await agree(BASE);
      assert.equal((await request(ANOTHER_DAY)).status, 201);
      const moved = ITEMS.map((item) => ({
        ...item,
        start: item.start.replace('2026-10-24', '2026-10-25'),
        end: item.end.replace('2026-10-24', '2026-10-25'),
      }));
      const proposed = await call('POST', `/api/admin/conversations/${ID}/proposals`, 'thao', {
        packageId: BASE.packageId,
        items: moved,
      });
      assert.equal(proposed.status, 201, proposed.text);
      const fresh = proposed.body.conversation.currentProposal;
      assert.equal(fresh.invalidationReason, null);
      assert.equal(fresh.invalidatedAt, null);
      const answered = await call('POST', `/api/conversations/${ID}/proposal-answers`, 'linh', {
        proposalId: fresh.proposalId,
        decision: 'accepted',
      });
      assert.equal(answered.status, 201, answered.text);
      const created = await createBooking();
      assert.equal(created.status, 201, created.text);
      assert.deepEqual(
        created.body.booking.items.map((i) => [i.start, i.end]),
        moved.map((i) => [i.start, i.end]),
      );
    });
  });
});
