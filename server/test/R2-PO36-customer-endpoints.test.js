import { after, before, beforeEach, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { setTimeout as pause } from 'node:timers/promises';
import { seed } from '../db/seed/index.js';
import * as core from '../src/services/conversation-core.js';
import {
  seededTestDb,
  setBookingState,
  setConversationState,
  startTestServer,
  tokenFor,
} from './helpers/index.js';

// PO 36 through the production customer endpoints of docs/api/conversations-customer.md
// (*A booking request while a proposal is pending or agreed*). Requests, answers and reads go over
// HTTP to the real routes. Two kinds of setup are not customer endpoints and are named where used:
// - Thảo's proposals come from Vy's shared `proposeTime`, not from Yến's Admin endpoint, which is
//   not in this branch;
// - a booking comes from Vy's shared `withBookableProposal` with a SQL insert in its callback. It
//   is the booking-side guard under the shared lock, not the production Admin endpoint end to end.
// Some states are set up in SQL (an invalidated proposal, a costume extra fixture) to test the
// mapping and the answers on their own; those tests say so.

const ID = 'conv-linh-pending';
const REASON = 'Khách đã gửi yêu cầu đổi giờ';
const NOW = new Date('2026-10-23T14:00:00+07:00');
const UNSUPPORTED = 'Trường này không được hỗ trợ.';
const thao = { db: null, now: () => NOW, user: { id: 'u-thao', role: 'admin' } };

// Linh's seed request in conv-linh-pending: 09:00 on 24/10. Thảo's times are 13:00 and 14:00.
const BASE = Object.freeze({
  packageId: 'pkg-tot-nghiep-premium',
  preferredStart: '2026-10-24T09:00:00+07:00',
  extras: ['Trang điểm'],
});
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
const ANOTHER_DAY = { ...BASE, preferredStart: '2026-10-25T09:00:00+07:00' };

const bookingRequest = (request, conversationId = ID, text = 'Yêu cầu đặt lịch PO36.') => ({
  kind: 'bookingRequest',
  text,
  request,
  ...(conversationId === undefined ? {} : { conversationId }),
});

// SQL booking insert, run in the callback of the shared booking guard (setup, not Yến's endpoint).
async function insertBooking(q, { conversation, proposal }) {
  return (
    await q.query(
      `INSERT INTO bookings (code, conversation_id, proposal_id, customer_id, created_by,
         package_id, package_name, shoot_type, price, deposit, remaining, edited_photos,
         extras, headcount, makeup_required, status, created_at)
       SELECT 'GS-' || nextval('booking_number_seq'), $1, p.id, $2, 'u-thao',
         p.package_id, p.package_name, 'PO36 customer test', p.price, 1000, p.price - 1000,
         p.edited_photos, p.extras, p.headcount, p.makeup_required, 'Chờ cọc 30%', $3
       FROM proposals p WHERE p.id = $4 RETURNING code`,
      [conversation.id, conversation.customer_id, NOW, proposal.id],
    )
  ).rows[0];
}

function deferred() {
  let resolve;
  const promise = new Promise((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

describe('R2 PO36 customer endpoints', () => {
  let db;
  let server;
  const ctx = () => ({ ...thao, db });
  before(async () => {
    db = await seededTestDb();
    server = await startTestServer({ db, now: () => NOW });
  });
  after(async () => {
    await server.close();
    await db.end();
  });
  beforeEach(() => seed(db));

  const call = (method, path, { name = 'linh', ...options } = {}) =>
    server.request(method, path, { token: name ? tokenFor(name) : undefined, ...options });
  const send = (body, options = {}) =>
    call('POST', '/api/conversations/messages', { body, ...options });
  const answer = (id, proposalId, decision, options = {}) =>
    call('POST', `/api/conversations/${id}/proposal-answers`, {
      body: { proposalId, decision },
      ...options,
    });
  const detail = async (id, name = 'linh') => {
    const res = await call('GET', `/api/conversations/${id}`, { name });
    assert.equal(res.status, 200, res.text);
    return res.body.conversation;
  };
  const summary = async (id, name = 'linh') => {
    const res = await call('GET', '/api/conversations', { name });
    assert.equal(res.status, 200, res.text);
    return res.body.conversations.find((c) => c.conversationId === id);
  };

  // The rows of one thread.
  async function rows(id = ID) {
    return {
      conversation: (
        await db.query('SELECT id, status, current_proposal_id FROM conversations WHERE id = $1', [
          id,
        ])
      ).rows[0],
      proposals: (
        await db.query('SELECT * FROM proposals WHERE conversation_id = $1 ORDER BY id', [id])
      ).rows,
      messages: (
        await db.query('SELECT * FROM messages WHERE conversation_id = $1 ORDER BY seq', [id])
      ).rows,
      bookings: (
        await db.query('SELECT code FROM bookings WHERE conversation_id = $1 ORDER BY code', [id])
      ).rows,
    };
  }
  // Every row a refused request must leave as it was.
  async function everything() {
    const all = async (sql) => (await db.query(sql)).rows;
    return {
      conversations: await all('SELECT * FROM conversations ORDER BY id'),
      proposals: await all('SELECT * FROM proposals ORDER BY id'),
      messages: await all('SELECT * FROM messages ORDER BY seq'),
      bookings: await all('SELECT code, conversation_id FROM bookings ORDER BY code'),
    };
  }
  const proposalRow = async (proposalId) =>
    (await db.query('SELECT * FROM proposals WHERE id = $1', [proposalId])).rows[0];
  const withoutInvalidation = ({
    status: _status,
    invalidated_at: _at,
    invalidation_reason: _reason,
    ...rest
  }) => rest;

  // A customer request stored through the production endpoint, then a proposal sent with Vy's
  // shared proposeTime (setup; Yến's Admin endpoint is not in this branch). Returns its id.
  async function baseline(request, { headcount, id = ID, name = 'linh' } = {}) {
    const res = await send(bookingRequest(request, id), { name });
    assert.equal(res.status, 201, res.text);
    const proposal = await core.proposeTime(ctx(), id, {
      packageId: request.packageId ?? 'pkg-tot-nghiep-premium',
      items: ITEMS,
      ...(headcount === undefined ? {} : { headcount }),
    });
    return proposal.proposalId;
  }
  // Linh accepts through the production answer endpoint.
  async function accept(proposalId, id = ID) {
    const res = await answer(id, proposalId, 'accepted');
    assert.equal(res.status, 201, res.text);
    assert.equal(res.body.conversation.status, 'Đã chốt lịch');
  }
  // SQL setup of an invalidated proposal, to test the mapping and the answers on their own.
  async function invalidateInSql(proposalId, id = ID) {
    await db.query(
      `UPDATE proposals SET status = 'invalidated', invalidated_at = $2, invalidation_reason = $3
       WHERE id = $1`,
      [proposalId, NOW, REASON],
    );
    await db.query("UPDATE conversations SET status = 'Đang tư vấn' WHERE id = $1", [id]);
  }

  function assertInvalidated(currentProposal, proposalId) {
    assert.ok(currentProposal, 'currentProposal is missing');
    assert.equal(currentProposal.proposalId, proposalId);
    assert.equal(currentProposal.status, 'invalidated');
    assert.equal(currentProposal.invalidationReason, REASON);
  }
  function assertNoReason(currentProposal, status) {
    assert.equal(currentProposal.status, status);
    assert.equal(
      Object.hasOwn(currentProposal, 'invalidationReason'),
      false,
      `invalidationReason must be absent for ${status}, not null`,
    );
  }
  async function assertAnswersRefused(proposalId, message) {
    const before = await everything();
    for (const decision of ['accepted', 'declined']) {
      const res = await answer(ID, proposalId, decision);
      assert.equal(res.status, 409, res.text);
      assert.deepEqual(res.body, { error: { code: 'INVALID_STATUS', message } });
    }
    assert.deepEqual(await everything(), before);
  }

  // The proposal's snapshot fields of a currentProposal or a proposal message.
  const SNAPSHOT = ['packageId', 'package', 'price', 'editedPhotos', 'extras', 'items'];
  const snapshotOf = (o) => Object.fromEntries(SNAPSHOT.map((k) => [k, o[k]]));

  // One change from the earlier customer request each. A case with `base` first stores that
  // request and sends a proposal for it, so that, for example, the head count case changes only
  // the head count of a per-person package and not the package too.
  const CHANGES = {
    'another day': { next: ANOTHER_DAY },
    'another hour': { next: { ...BASE, preferredStart: '2026-10-24T10:00:00+07:00' } },
    'another package': { next: { ...BASE, packageId: 'pkg-chan-dung-cv' } },
    // The shoot type is the Premium package's own, so only the package changes (to none).
    'the package removed (packageId null)': {
      next: { ...BASE, packageId: null, shootType: 'Tốt nghiệp cá nhân' },
    },
    'another head count of a per-person package': {
      base: { ...BASE, packageId: 'pkg-ky-yeu', extras: [], headcount: 30 },
      headcount: 30,
      next: { ...BASE, packageId: 'pkg-ky-yeu', extras: [], headcount: 31 },
    },
    'another shoot type without a package': {
      base: { ...BASE, packageId: null, shootType: 'Chân dung gia đình' },
      next: { ...BASE, packageId: null, shootType: 'Chân dung cặp đôi' },
    },
    'make-up added to a package that includes it': {
      base: { ...BASE, extras: [] },
      next: BASE,
    },
    'make-up removed': { next: { ...BASE, extras: [] } },
  };

  for (const state of ['pending', 'accepted']) {
    for (const [change, { base, headcount, next }] of Object.entries(CHANGES)) {
      test(`R2 PO36 customer ${state}: ${change} invalidates, keeps the snapshot and history, and maps the reason`, async () => {
        const proposalId = base ? await baseline(base, { headcount }) : 'prop-linh-pending';
        if (state === 'accepted') await accept(proposalId);
        const before = await rows();
        const old = before.proposals.find((p) => p.id === proposalId);
        assert.equal(old.status, state);

        const res = await send(bookingRequest(next));
        assert.equal(res.status, 201, res.text);
        const written = res.body.conversation;
        assert.equal(written.conversationId, ID);
        assert.equal(written.status, 'Đang tư vấn');
        assertInvalidated(written.currentProposal, proposalId);

        const after = await rows();
        const now = after.proposals.find((p) => p.id === proposalId);
        assert.equal(now.status, 'invalidated');
        assert.equal(now.invalidation_reason, REASON);
        assert.equal(now.invalidated_at.getTime(), NOW.getTime());
        assert.deepEqual(withoutInvalidation(now), withoutInvalidation(old));
        assert.equal(after.conversation.status, 'Đang tư vấn');
        assert.equal(after.conversation.current_proposal_id, proposalId);
        assert.equal(after.messages.length, before.messages.length + 1);
        assert.deepEqual(after.messages.slice(0, -1), before.messages);
        assert.equal(after.messages.at(-1).kind, 'bookingRequest');

        const read = await detail(ID);
        assertInvalidated(read.currentProposal, proposalId);
        assertInvalidated((await summary(ID)).currentProposal, proposalId);
        const message = read.messages.find(
          (m) => m.kind === 'proposal' && m.proposalId === proposalId,
        );
        assert.equal(Object.hasOwn(message, 'status'), false);
        assert.equal(Object.hasOwn(message, 'invalidationReason'), false);
        assert.deepEqual(snapshotOf(message), snapshotOf(read.currentProposal));

        await assertAnswersRefused(proposalId, REASON);
      });
    }
  }

  for (const state of ['pending', 'accepted']) {
    test(`R2 PO36 customer ${state}: an extra that is not on the costume list invalidates (catalogue fixture)`, async () => {
      // A catalogue extra of this test only: production validation accepts it, and the name
      // starts like a costume, so a prefix guess would keep the proposal. The seed of the next
      // test deletes it; it is deleted here too.
      await db.query(
        "INSERT INTO extras (name, description, position) VALUES ('Thuê vest', 'PO36 test fixture.', 900)",
      );
      try {
        if (state === 'accepted') await accept('prop-linh-pending');
        const res = await send(bookingRequest({ ...BASE, extras: ['Trang điểm', 'Thuê vest'] }));
        assert.equal(res.status, 201, res.text);
        assertInvalidated(res.body.conversation.currentProposal, 'prop-linh-pending');
        assert.equal((await proposalRow('prop-linh-pending')).status, 'invalidated');
      } finally {
        await db.query("DELETE FROM extras WHERE name = 'Thuê vest'");
      }
    });
  }

  test('R2 PO36 customer pending, accepted and declined proposals carry no invalidationReason', async () => {
    const check = async (status) => {
      const write = await send({ kind: 'text', conversationId: ID, text: 'Dạ em xem rồi ạ.' });
      assert.equal(write.status, 201, write.text);
      assertNoReason(write.body.conversation.currentProposal, status);
      assertNoReason((await detail(ID)).currentProposal, status);
      assertNoReason((await summary(ID)).currentProposal, status);
    };
    await check('pending');
    await accept('prop-linh-pending');
    await check('accepted');
    await seed(db);
    const declined = await answer(ID, 'prop-linh-pending', 'declined');
    assert.equal(declined.status, 201, declined.text);
    assertNoReason(declined.body.conversation.currentProposal, 'declined');
    await check('declined');
  });

  // Kept: compared with the customer's earlier 09:00 request, never with Thảo's 13:00/14:00.
  const KEPT = {
    'the same request': { next: BASE },
    'only the order of the extras': {
      base: { ...BASE, extras: ['Trang điểm', 'Thuê áo dài'] },
      next: { ...BASE, extras: ['Thuê áo dài', 'Trang điểm'] },
    },
    'a costume added': { next: { ...BASE, extras: ['Trang điểm', 'Thuê áo cử nhân'] } },
    'a costume of the earlier request removed': {
      base: { ...BASE, extras: ['Trang điểm', 'Thuê áo cử nhân'] },
      next: BASE,
    },
    // The other costume on its own, so that classifying only Thuê áo cử nhân does not pass.
    'Thuê áo dài added on its own': { next: { ...BASE, extras: ['Trang điểm', 'Thuê áo dài'] } },
    'Thuê áo dài of the earlier request removed on its own': {
      base: { ...BASE, extras: ['Trang điểm', 'Thuê áo dài'] },
      next: BASE,
    },
  };

  for (const state of ['pending', 'accepted']) {
    for (const [change, { base, next }] of Object.entries(KEPT)) {
      test(`R2 PO36 customer ${state}: ${change} keeps the proposal against the 09:00 request`, async () => {
        const proposalId = base ? await baseline(base) : 'prop-linh-pending';
        if (state === 'accepted') await accept(proposalId);
        const before = await rows();
        const latest = before.messages.filter((m) => m.kind === 'bookingRequest').at(-1).request;
        assert.equal(latest.preferredStart, '2026-10-24T09:00:00+07:00');
        const current = before.proposals.find((p) => p.id === proposalId);
        assert.equal(current.items[0].start, '2026-10-24T13:00:00+07:00');

        const res = await send(bookingRequest(next));
        assert.equal(res.status, 201, res.text);
        assert.equal(res.body.conversation.conversationId, ID);
        assertNoReason(res.body.conversation.currentProposal, state);
        const after = await rows();
        assert.deepEqual(after.proposals, before.proposals);
        assert.deepEqual(after.conversation, before.conversation);
        assert.deepEqual(after.messages.slice(0, -1), before.messages);
        assert.equal(after.messages.length, before.messages.length + 1);
        if (state === 'accepted') {
          // The shared booking guard still sees an agreement (no booking is inserted).
          const id = await core.withBookableProposal(
            ctx(),
            ID,
            async (_locked, facts) => facts.proposal.id,
          );
          assert.equal(id, proposalId);
        }
      });
    }
  }

  test('R2 PO36 customer a proposal with no earlier booking request is invalidated by the first one', async () => {
    const thread = 'conv-customer2-question';
    const before = await rows(thread);
    assert.equal(before.messages.filter((m) => m.kind === 'bookingRequest').length, 0);
    const { proposalId } = await core.proposeTime(ctx(), thread, {
      packageId: 'pkg-tot-nghiep-premium',
      items: ITEMS,
    });
    const res = await send(bookingRequest(BASE, thread), { name: 'customer2' });
    assert.equal(res.status, 201, res.text);
    assert.equal(res.body.conversation.conversationId, thread);
    assertInvalidated(res.body.conversation.currentProposal, proposalId);
    assert.equal((await proposalRow(proposalId)).status, 'invalidated');
  });

  test('R2 PO36 customer later requests after invalidation append once each and change nothing else', async () => {
    const first = await send(bookingRequest(ANOTHER_DAY));
    assert.equal(first.status, 201, first.text);
    assertInvalidated(first.body.conversation.currentProposal, 'prop-linh-pending');
    const invalidated = await rows();
    let count = invalidated.messages.length;
    for (const next of [
      ANOTHER_DAY,
      BASE,
      { ...ANOTHER_DAY, extras: ['Trang điểm', 'Thuê áo dài'] },
    ]) {
      const res = await send(bookingRequest(next));
      assert.equal(res.status, 201, res.text);
      assertInvalidated(res.body.conversation.currentProposal, 'prop-linh-pending');
      const now = await rows();
      count += 1;
      assert.equal(now.messages.length, count);
      assert.deepEqual(now.proposals, invalidated.proposals);
      assert.deepEqual(now.conversation, invalidated.conversation);
    }
  });

  for (const state of ['pending', 'accepted', 'invalidated (SQL setup)']) {
    test(`R2 PO36 customer a text never ends or revives a proposal: ${state}`, async () => {
      if (state === 'accepted') await accept('prop-linh-pending');
      if (state.startsWith('invalidated')) await invalidateInSql('prop-linh-pending');
      const before = await rows();
      for (const t of ['Em đồng ý ạ.', 'Em muốn đổi sang buổi sáng được không ạ?']) {
        const res = await send({ kind: 'text', conversationId: ID, text: t });
        assert.equal(res.status, 201, res.text);
        const cp = res.body.conversation.currentProposal;
        if (state.startsWith('invalidated')) assertInvalidated(cp, 'prop-linh-pending');
        else assertNoReason(cp, state);
      }
      const after = await rows();
      assert.deepEqual(after.proposals, before.proposals);
      assert.deepEqual(after.conversation, before.conversation);
      assert.equal(after.messages.length, before.messages.length + 2);
    });
  }

  for (const from of ['pending', 'accepted']) {
    test(`R2 PO36 customer answering a current proposal invalidated from ${from} is 409 with the reason (SQL setup)`, async () => {
      // This setup does not go through sendMessage, so the answer part may pass before it is wired.
      if (from === 'accepted') await accept('prop-linh-pending');
      await invalidateInSql('prop-linh-pending');
      await assertAnswersRefused('prop-linh-pending', REASON);
      assertInvalidated((await detail(ID)).currentProposal, 'prop-linh-pending');
      assertInvalidated((await summary(ID)).currentProposal, 'prop-linh-pending');
    });
  }

  test('R2 PO36 customer control: replaced and invalidated answers the replacement message first', async () => {
    await invalidateInSql('prop-linh-pending');
    const { proposalId } = await core.proposeTime(ctx(), ID, {
      packageId: 'pkg-tot-nghiep-premium',
      items: ITEMS,
    });
    await assertAnswersRefused('prop-linh-pending', 'Đề xuất này đã được thay bằng đề xuất mới.');
    assertNoReason((await detail(ID)).currentProposal, 'pending');
    assert.equal((await detail(ID)).currentProposal.proposalId, proposalId);
  });

  test('R2 PO36 customer control: an answered proposal keeps the already-answered message', async () => {
    const declined = await answer(ID, 'prop-linh-pending', 'declined');
    assert.equal(declined.status, 201, declined.text);
    await assertAnswersRefused('prop-linh-pending', 'Bạn đã trả lời đề xuất này.');
  });

  test('R2 PO36 customer refused requests change no thread, proposal or message', async () => {
    await accept('prop-linh-pending');
    const before = await everything();
    const cases = [
      ['no token', bookingRequest(ANOTHER_DAY), { name: null }, 401],
      ['an Admin', bookingRequest(ANOTHER_DAY), { name: 'thao' }, 403],
      ['another customer', bookingRequest(ANOTHER_DAY), { name: 'customer2' }, 403],
      ['an unknown thread', bookingRequest(ANOTHER_DAY, 'conv-khong-co'), {}, 404],
      [
        'costumeExtras inside request',
        bookingRequest({ ...ANOTHER_DAY, costumeExtras: ['Trang điểm'] }),
        {},
        400,
        'request.costumeExtras',
      ],
      [
        'costumeExtras in the body',
        { ...bookingRequest(ANOTHER_DAY), costumeExtras: ['Trang điểm'] },
        {},
        400,
        'costumeExtras',
      ],
      [
        'an extra not in the catalogue',
        bookingRequest({ ...ANOTHER_DAY, extras: ['Thuê vest'] }),
        {},
        400,
        'request.extras',
      ],
    ];
    for (const [name, body, options, status, field] of cases) {
      const res = await send(body, options);
      assert.equal(res.status, status, `${name}: ${res.text}`);
      if (field === 'request.costumeExtras' || field === 'costumeExtras')
        assert.equal(res.body.error.details.fields[field], UNSUPPORTED, name);
      if (field === 'request.extras') assert.ok(res.body.error.details.fields[field], name);
      assert.deepEqual(await everything(), before, name);
    }
  });

  test('R2 PO36 customer a failure after the append rolls back the invalidation and the message', async () => {
    // A trigger of this test only makes the append fail after the row is written; it is dropped
    // in `finally`. The production code is not changed to fail.
    await db.query('DROP TRIGGER IF EXISTS po36_test_fail_append ON messages');
    await db.query(`CREATE OR REPLACE FUNCTION po36_test_fail_append() RETURNS trigger
      LANGUAGE plpgsql AS $$ BEGIN
        IF NEW.text = 'PO36 rollback probe' THEN RAISE EXCEPTION 'PO36 test append failure'; END IF;
        RETURN NEW;
      END $$`);
    await db.query(`CREATE TRIGGER po36_test_fail_append AFTER INSERT ON messages
      FOR EACH ROW EXECUTE FUNCTION po36_test_fail_append()`);
    try {
      await accept('prop-linh-pending');
      const before = await everything();
      const res = await send(bookingRequest(ANOTHER_DAY, ID, 'PO36 rollback probe'));
      assert.equal(res.status, 500, res.text);
      assert.equal(res.body.error.code, 'INTERNAL');
      assert.deepEqual(await everything(), before);
    } finally {
      await db.query('DROP TRIGGER IF EXISTS po36_test_fail_append ON messages');
      await db.query('DROP FUNCTION IF EXISTS po36_test_fail_append()');
    }
    // The same request without the failure does invalidate, so the rollback above was not vacuous.
    const retry = await send(bookingRequest(ANOTHER_DAY));
    assert.equal(retry.status, 201, retry.text);
    assertInvalidated(retry.body.conversation.currentProposal, 'prop-linh-pending');
  });

  describe('routing', () => {
    test('R2 PO36 customer a request from the booked thread invalidates only the receiving thread', async () => {
      const source = await rows('conv-linh-1024');
      assert.deepEqual(source.bookings, [{ code: 'GS-1024' }]);
      const res = await send(bookingRequest(ANOTHER_DAY, 'conv-linh-1024'));
      assert.equal(res.status, 201, res.text);
      assert.equal(res.body.conversation.conversationId, ID);
      assertInvalidated(res.body.conversation.currentProposal, 'prop-linh-pending');
      assert.deepEqual(await rows('conv-linh-1024'), source);
    });

    test('R2 PO36 customer a request from a Hoàn thành thread invalidates only the receiving thread', async () => {
      await setBookingState(db, 'GS-1020', 'Hoàn thành');
      await setConversationState(db, 'conv-linh-1020', 'Hoàn thành');
      const source = await rows('conv-linh-1020');
      const res = await send(bookingRequest(ANOTHER_DAY, 'conv-linh-1020'));
      assert.equal(res.status, 201, res.text);
      assert.equal(res.body.conversation.conversationId, ID);
      assertInvalidated(res.body.conversation.currentProposal, 'prop-linh-pending');
      assert.deepEqual(await rows('conv-linh-1020'), source);
    });

    test('R2 PO36 customer with no open thread a request from a booked thread opens a new thread', async () => {
      await accept('prop-linh-pending');
      // Setup: the shared booking guard with a SQL insert, not Yến's Admin endpoint.
      await core.withBookableProposal(ctx(), ID, (locked, facts) =>
        insertBooking(locked.db, facts),
      );
      const booked = { a: await rows('conv-linh-1024'), b: await rows(ID) };
      const res = await send(bookingRequest(ANOTHER_DAY, 'conv-linh-1024'));
      assert.equal(res.status, 201, res.text);
      const created = res.body.conversation;
      assert.ok(!['conv-linh-1024', ID, 'conv-linh-1020'].includes(created.conversationId));
      assert.equal(created.status, 'Chưa trả lời');
      assert.equal(created.currentProposal, null);
      assert.deepEqual({ a: await rows('conv-linh-1024'), b: await rows(ID) }, booked);
    });
  });

  describe('race with booking creation (shared booking guard, not the Admin endpoint)', () => {
    // Waits until a backend of this database waits for a lock of the given kind.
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

    test(
      'R2 PO36 customer the request commits first: the booking guard then refuses and inserts nothing',
      { timeout: 20000 },
      async () => {
        await accept('prop-linh-pending');
        // A trigger of this test only holds the request's transaction after its append, while it
        // still holds the thread locks, until the test releases an advisory lock. Dropped below.
        const holder = await db.connect();
        await db.query('DROP TRIGGER IF EXISTS po36_test_hold_append ON messages');
        await db.query(`CREATE OR REPLACE FUNCTION po36_test_hold_append() RETURNS trigger
          LANGUAGE plpgsql AS $$ BEGIN
            IF NEW.text = 'PO36 race probe' THEN PERFORM pg_advisory_xact_lock(36036); END IF;
            RETURN NEW;
          END $$`);
        await db.query(`CREATE TRIGGER po36_test_hold_append AFTER INSERT ON messages
          FOR EACH ROW EXECUTE FUNCTION po36_test_hold_append()`);
        let locked = true;
        try {
          await holder.query('SELECT pg_advisory_lock(36036)');
          const request = send(bookingRequest(ANOTHER_DAY, ID, 'PO36 race probe'));
          await waitForLockWait(true);
          const booking = core.withBookableProposal(ctx(), ID, (locked, facts) =>
            insertBooking(locked.db, facts),
          );
          booking.catch(() => {});
          await waitForLockWait(false);
          await holder.query('SELECT pg_advisory_unlock(36036)');
          locked = false;
          const res = await request;
          assert.equal(res.status, 201, res.text);
          await assert.rejects(booking, (err) => {
            assert.equal(err.status, 409);
            assert.equal(err.code, 'INVALID_STATUS');
            assert.equal(err.message, REASON);
            return true;
          });
          const after = await rows();
          assert.deepEqual(after.bookings, []);
          assert.equal(
            after.proposals.find((p) => p.id === 'prop-linh-pending').status,
            'invalidated',
          );
        } finally {
          if (locked) await holder.query('SELECT pg_advisory_unlock(36036)');
          holder.release();
          await db.query('DROP TRIGGER IF EXISTS po36_test_hold_append ON messages');
          await db.query('DROP FUNCTION IF EXISTS po36_test_hold_append()');
        }
      },
    );

    test(
      'R2 PO36 customer the booking commits first: the request is routed again and the booked thread is kept',
      { timeout: 20000 },
      async () => {
        await accept('prop-linh-pending');
        const before = await rows();
        const ready = deferred();
        const release = deferred();
        const booking = core.withBookableProposal(ctx(), ID, async (locked, facts) => {
          const code = await insertBooking(locked.db, facts);
          ready.resolve();
          await release.promise;
          return code;
        });
        await ready.promise;
        const request = send(bookingRequest(ANOTHER_DAY));
        try {
          await waitForLockWait(false);
        } finally {
          release.resolve();
        }
        const booked = await booking;
        const res = await request;
        assert.equal(res.status, 201, res.text);
        const created = res.body.conversation;
        assert.ok(![ID, 'conv-linh-1024', 'conv-linh-1020'].includes(created.conversationId));
        assert.equal(created.status, 'Chưa trả lời');
        assert.equal(created.currentProposal, null);
        const after = await rows();
        assert.deepEqual(after.bookings, [{ code: booked.code }]);
        assert.deepEqual(after.proposals, before.proposals);
        assert.deepEqual(after.messages, before.messages);
        assert.equal(after.conversation.status, 'Đã chốt lịch');
      },
    );
  });
});
