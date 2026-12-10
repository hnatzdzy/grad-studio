import assert from 'node:assert/strict';
import { after, before, beforeEach, test } from 'node:test';
import { seed } from '../db/seed/index.js';
import { makeNow } from '../src/clock.js';
import { requireAuth, requireRole } from '../src/middleware/auth.js';
import {
  answerProposal,
  invalidateProposalForRequest,
  withConversationLock,
} from '../src/services/conversation-core.js';
import { seededTestDb, startTestServer, tokenFor } from './helpers/index.js';

const reason = 'Khách đã gửi yêu cầu đổi giờ';
const now = makeNow('2026-10-23T14:00');
const invalidatedAt = '2026-10-23T14:00:00+07:00';
const base = '/api/admin/conversations';
const fixtures = [
  { id: 'conv-offer-accepted', state: 'accepted', customer: 'hoa' },
  { id: 'conv-linh-pending', state: 'pending', customer: 'linh' },
];
let db;
let server;

// Hằng's customer endpoint is absent on main. This test-only HTTP adapter uses the shared
// request-side helpers and persists the canonical request in their transaction. It supplies
// trusted costume names from the test, never from the HTTP body.
function mountRequestAdapter(app, costumeExtras) {
  app.post('/api/_f4-po36/:id/answer', requireAuth, requireRole('customer'), async (req, res) => {
    const ctx = { db: req.app.locals.db, now: req.app.locals.now, user: req.user };
    res.json(await answerProposal(ctx, req.params.id, req.body.proposalId, req.body.decision));
  });
  app.post('/api/_f4-po36/:id/request', requireAuth, requireRole('customer'), async (req, res) => {
    const ctx = { db: req.app.locals.db, now: req.app.locals.now, user: req.user };
    const result = await withConversationLock(ctx, req.params.id, async (locked) => {
      const result = await invalidateProposalForRequest(locked, req.params.id, req.body.request, {
        costumeExtras,
      });
      if (result.bookingCode) return result;
      await locked.db.query(
        `INSERT INTO messages (id, conversation_id, sender_id, sent_at, kind, text, request)
           VALUES ('msg-' || nextval('message_number_seq'), $1, $2, $3, 'bookingRequest', $4, $5)`,
        [
          req.params.id,
          req.user.id,
          now(),
          'Khách gửi yêu cầu đặt lịch mới.',
          JSON.stringify(req.body.request),
        ],
      );
      return result;
    });
    res.status(201).json(result);
  });
}

before(async () => {
  db = await seededTestDb();
  server = await startTestServer({
    db,
    now,
    mount: (app) => mountRequestAdapter(app, ['Thuê áo dài']),
  });
});
beforeEach(() => seed(db));
after(async () => {
  await server?.close();
  await db?.end();
});

async function get(id) {
  const res = await server.request('GET', base + '/' + id, { token: tokenFor('thao') });
  assert.equal(res.status, 200, res.text);
  return res.body.conversation;
}
async function list() {
  const res = await server.request('GET', base, { token: tokenFor('thao') });
  assert.equal(res.status, 200, res.text);
  return res.body.conversations;
}
async function customerToken(fixture) {
  const login = await server.request('POST', '/api/auth/login', {
    body: { email: fixture.customer + '@gradstudio.test', password: 'demo1234' },
  });
  assert.equal(login.status, 200, login.text);
  return login.body.token;
}
async function requestAsCustomer(fixture, request) {
  const res = await server.request('POST', '/api/_f4-po36/' + fixture.id + '/request', {
    token: await customerToken(fixture),
    body: { request },
  });
  assert.equal(res.status, 201, res.text);
  return res.body;
}
function latestRequest(conversation) {
  return conversation.messages.findLast((message) => message.kind === 'bookingRequest').request;
}
async function invalidate(
  fixture,
  before,
  changes = { preferredStart: '2026-10-29T09:00:00+07:00' },
) {
  const request = {
    ...latestRequest(before),
    ...changes,
  };
  const result = await requestAsCustomer(fixture, request);
  assert.equal(result.invalidated, true);
  assert.equal(result.changed, true);
  return request;
}
function originalMessage(message) {
  if (message.kind !== 'proposal') return message;
  const { invalidationReason: _reason, invalidatedAt: _at, ...snapshot } = message;
  return snapshot;
}
function preservedHistory(next, previous) {
  assert.deepEqual(
    next.messages.slice(0, previous.messages.length).map(originalMessage),
    previous.messages.map(originalMessage),
  );
}
function metadata(proposal, expectedReason, expectedAt) {
  assert.equal(proposal.invalidationReason, expectedReason);
  assert.equal(proposal.invalidatedAt, expectedAt);
}
function invalidatedProposal(conversation, original) {
  assert.equal(conversation.status, 'Đang tư vấn');
  assert.equal(conversation.bookingCode, null);
  assert.equal(conversation.currentProposal.proposalId, original.currentProposal.proposalId);
  assert.equal(conversation.currentProposal.status, 'invalidated');
  metadata(conversation.currentProposal, reason, invalidatedAt);
}

for (const fixture of fixtures) {
  test(`F4 PO36 detail exposes an invalidated ${fixture.state} proposal and retains history`, async () => {
    const before = await get(fixture.id);
    assert.equal(before.currentProposal.status, fixture.state);
    const request = await invalidate(fixture, before);
    const after = await get(fixture.id);
    assert.equal(after.currentProposal.status, 'invalidated');
    preservedHistory(after, before);
    assert.equal(after.messages.length, before.messages.length + 1);
    assert.deepEqual(after.messages.at(-1).request, request);
    invalidatedProposal(after, before);
    const historical = after.messages.find(
      (message) =>
        message.proposalId === before.currentProposal.proposalId && message.kind === 'proposal',
    );
    metadata(historical, reason, invalidatedAt);
  });

  for (const timing of ['different time', 'same time']) {
    test(`F4 PO36 replaces an invalidated ${fixture.state} proposal at the ${timing}`, async () => {
      const before = await get(fixture.id);
      await invalidate(fixture, before);
      const invalidated = await get(fixture.id);
      const items =
        timing === 'same time'
          ? before.currentProposal.items
          : before.currentProposal.items.map((item) => ({
              ...item,
              start: '2026-10-28' + item.start.slice(10),
              end: '2026-10-28' + item.end.slice(10),
            }));
      const res = await server.request('POST', base + '/' + fixture.id + '/proposals', {
        token: tokenFor('thao'),
        body: { packageId: before.currentProposal.packageId, items },
      });
      assert.equal(res.status, 201, res.text);
      const after = res.body.conversation;
      assert.equal(after.status, 'Đang tư vấn');
      assert.equal(after.bookingCode, null);
      assert.equal(after.currentProposal.status, 'pending');
      assert.notEqual(after.currentProposal.proposalId, before.currentProposal.proposalId);
      assert.deepEqual(after.currentProposal.items, items);
      preservedHistory(after, invalidated);
      assert.equal(after.messages.length, invalidated.messages.length + 1);
      assert.deepEqual(await get(fixture.id), after);
      metadata(after.currentProposal, null, null);
      metadata(after.messages.at(-1), null, null);
      const old = after.messages.find(
        (message) =>
          message.kind === 'proposal' && message.proposalId === before.currentProposal.proposalId,
      );
      metadata(old, reason, invalidatedAt);
    });
  }

  test(`F4 PO36 list exposes the invalidated ${fixture.state} proposal metadata`, async () => {
    const before = await get(fixture.id);
    await invalidate(fixture, before);
    const summary = (await list()).find(
      (conversation) => conversation.conversationId === fixture.id,
    );
    invalidatedProposal(summary, before);
  });

  test(`F4 PO36 costume-only additions and removals preserve the ${fixture.state} proposal`, async () => {
    const before = await get(fixture.id);
    const request = latestRequest(before);
    const added = await requestAsCustomer(fixture, {
      ...request,
      extras: [...request.extras, 'Thuê áo dài'],
    });
    assert.equal(added.invalidated, false);
    const afterAddition = await get(fixture.id);
    assert.equal(afterAddition.status, before.status);
    assert.deepEqual(afterAddition.currentProposal, before.currentProposal);
    preservedHistory(afterAddition, before);
    const removed = await requestAsCustomer(fixture, request);
    assert.equal(removed.invalidated, false);
    const afterRemoval = await get(fixture.id);
    assert.equal(afterRemoval.status, before.status);
    assert.deepEqual(afterRemoval.currentProposal, before.currentProposal);
    preservedHistory(afterRemoval, afterAddition);
    metadata(afterRemoval.currentProposal, null, null);
    for (const message of afterRemoval.messages.filter((message) => message.kind === 'proposal')) {
      metadata(message, null, null);
    }
  });
}

test('F4 PO36 fresh-seed summaries and proposal history expose null invalidation metadata', async () => {
  const summaries = await list();
  for (const summary of summaries.filter((conversation) => conversation.currentProposal)) {
    const detail = await get(summary.conversationId);
    metadata(summary.currentProposal, null, null);
    metadata(detail.currentProposal, null, null);
    for (const message of detail.messages.filter((message) => message.kind === 'proposal')) {
      metadata(message, null, null);
    }
  }
});

test('F4 PO36 S4 invalidated detail remains Admin-only and refusals preserve the thread', async () => {
  const fixture = fixtures[1];
  const initial = await get(fixture.id);
  await invalidate(fixture, initial);
  const before = await get(fixture.id);
  assert.equal(before.currentProposal.status, 'invalidated');
  for (const user of ['customer2', 'staff3', 'linh', 'superadmin']) {
    const res = await server.request('GET', base + '/' + fixture.id, { token: tokenFor(user) });
    assert.equal(res.status, 403, res.text);
    assert.equal(res.body.error.code, 'FORBIDDEN');
  }
  const anonymous = await server.request('GET', base + '/' + fixture.id);
  assert.equal(anonymous.status, 401, anonymous.text);
  assert.equal(anonymous.body.error.code, 'UNAUTHENTICATED');
  assert.deepEqual(await get(fixture.id), before);
});

test('F4 PO36 Admin text preserves an invalidated proposal and its metadata', async () => {
  const fixture = fixtures[1];
  await invalidate(fixture, await get(fixture.id));
  const before = await get(fixture.id);
  const res = await server.request('POST', base + '/' + fixture.id + '/messages', {
    token: tokenFor('thao'),
    body: { text: 'Dạ em kiểm lịch rồi báo lại ạ.' },
  });
  assert.equal(res.status, 201, res.text);
  const after = res.body.conversation;
  assert.equal(after.status, 'Đang tư vấn');
  assert.equal(after.currentProposal.status, 'invalidated');
  assert.deepEqual(after.currentProposal, before.currentProposal);
  preservedHistory(after, before);
  assert.equal(after.messages.length, before.messages.length + 1);
  assert.deepEqual(await get(fixture.id), after);
  metadata(after.currentProposal, reason, invalidatedAt);
});

for (const change of ['package', 'unclassified extra', 'makeup removal']) {
  test(`F4 PO36 changing only ${change} invalidates the pending proposal`, async () => {
    const fixture = fixtures[1];
    const before = await get(fixture.id);
    const request = latestRequest(before);
    const changes = {
      package: { packageId: 'pkg-chan-dung-cv', package: 'Chân dung CV' },
      'unclassified extra': { extras: [...request.extras, 'Thuê áo cử nhân'] },
      'makeup removal': { extras: request.extras.filter((extra) => extra !== 'Trang điểm') },
    };
    await invalidate(fixture, before, changes[change]);
    const after = await get(fixture.id);
    assert.equal(after.currentProposal.status, 'invalidated');
    preservedHistory(after, before);
    invalidatedProposal(after, before);
  });
}

test('F4 PO36 refuses the invalidated answer and accepts fresh agreement after replacement', async () => {
  const fixture = fixtures[1];
  await invalidate(fixture, await get(fixture.id));
  const before = await get(fixture.id);
  const token = await customerToken(fixture);
  const oldAnswer = await server.request('POST', '/api/_f4-po36/' + fixture.id + '/answer', {
    token,
    body: { proposalId: before.currentProposal.proposalId, decision: 'accepted' },
  });
  assert.equal(oldAnswer.status, 409, oldAnswer.text);
  assert.equal(oldAnswer.body.error.code, 'INVALID_STATUS');
  assert.equal(oldAnswer.body.error.message, reason);
  assert.deepEqual(await get(fixture.id), before);
  const posted = await server.request('POST', base + '/' + fixture.id + '/proposals', {
    token: tokenFor('thao'),
    body: { packageId: before.currentProposal.packageId, items: before.currentProposal.items },
  });
  assert.equal(posted.status, 201, posted.text);
  const proposalId = posted.body.conversation.currentProposal.proposalId;
  const freshAnswer = await server.request('POST', '/api/_f4-po36/' + fixture.id + '/answer', {
    token,
    body: { proposalId, decision: 'accepted' },
  });
  assert.equal(freshAnswer.status, 200, freshAnswer.text);
  const after = await get(fixture.id);
  assert.equal(after.status, 'Đã chốt lịch');
  assert.equal(after.currentProposal.status, 'accepted');
  assert.equal(after.currentProposal.proposalId, proposalId);
  preservedHistory(after, before);
  metadata(after.currentProposal, null, null);
  const old = after.messages.find(
    (message) =>
      message.kind === 'proposal' && message.proposalId === before.currentProposal.proposalId,
  );
  metadata(old, reason, invalidatedAt);
});

for (const conflict of ['outside hours', 'clash']) {
  test(`F4 PO36 a replacement refused for ${conflict} preserves invalidation and history`, async () => {
    const fixture = fixtures[1];
    await invalidate(fixture, await get(fixture.id));
    const before = await get(fixture.id);
    const day = conflict === 'outside hours' ? '26' : '24';
    const times =
      conflict === 'outside hours' ? ['05:00', '06:00', '08:00'] : ['08:00', '09:00', '11:00'];
    const at = (time) => '2026-10-' + day + 'T' + time + ':00+07:00';
    const items = before.currentProposal.items.map((item, index) => ({
      ...item,
      start: at(times[index]),
      end: at(times[index + 1]),
    }));
    const res = await server.request('POST', base + '/' + fixture.id + '/proposals', {
      token: tokenFor('thao'),
      body: { packageId: before.currentProposal.packageId, items },
    });
    assert.equal(res.status, 409, res.text);
    assert.equal(
      res.body.error.code,
      conflict === 'outside hours' ? 'INVALID_STATUS' : 'SLOT_CLASH',
    );
    const after = await get(fixture.id);
    assert.deepEqual(after, before);
    assert.equal(after.currentProposal.status, 'invalidated');
    metadata(after.currentProposal, reason, invalidatedAt);
  });
}

test('F4 PO36 changing shootType without a chosen package invalidates the accepted proposal', async () => {
  const fixture = fixtures[0];
  const before = await get(fixture.id);
  const request = latestRequest(before);
  assert.equal(request.packageId, null);
  assert.notEqual(request.shootType, 'Chân dung CV');
  await invalidate(fixture, before, { shootType: 'Chân dung CV' });
  const after = await get(fixture.id);
  assert.equal(after.currentProposal.status, 'invalidated');
  preservedHistory(after, before);
  invalidatedProposal(after, before);
});

test('F4 PO36 a first booking request invalidates a proposal with no earlier request', async () => {
  const fixture = { id: 'conv-first-reply', customer: 'bao' };
  const initial = await get(fixture.id);
  assert.equal(
    initial.messages.some((message) => message.kind === 'bookingRequest'),
    false,
  );
  const posted = await server.request('POST', base + '/' + fixture.id + '/proposals', {
    token: tokenFor('thao'),
    body: {
      packageId: 'pkg-tot-nghiep-premium',
      items: [
        {
          label: 'Trang điểm',
          resources: ['staff:mai'],
          start: '2026-10-26T13:00:00+07:00',
          end: '2026-10-26T14:00:00+07:00',
        },
        {
          label: 'Chụp ảnh',
          resources: ['staff:tuan', 'room:phong-b'],
          start: '2026-10-26T14:00:00+07:00',
          end: '2026-10-26T16:00:00+07:00',
        },
      ],
    },
  });
  assert.equal(posted.status, 201, posted.text);
  const before = await get(fixture.id);
  assert.equal(
    before.messages.some((message) => message.kind === 'bookingRequest'),
    false,
  );
  const result = await requestAsCustomer(fixture, {
    packageId: 'pkg-tot-nghiep-premium',
    package: 'Gói Tốt nghiệp Premium',
    preferredStart: '2026-10-26T09:00:00+07:00',
    extras: [],
  });
  assert.equal(result.invalidated, true);
  const after = await get(fixture.id);
  assert.equal(after.currentProposal.status, 'invalidated');
  preservedHistory(after, before);
  invalidatedProposal(after, before);
});

test('F4 PO36 a new request preserves a declined proposal', async () => {
  const fixture = { id: 'conv-reschedule-offer', customer: 'phuc' };
  const before = await get(fixture.id);
  assert.equal(before.currentProposal.status, 'declined');
  const result = await requestAsCustomer(fixture, {
    ...latestRequest(before),
    preferredStart: '2026-10-29T09:00:00+07:00',
  });
  assert.equal(result.invalidated, false);
  const after = await get(fixture.id);
  assert.deepEqual(after.currentProposal, before.currentProposal);
  assert.equal(after.status, before.status);
  preservedHistory(after, before);
  metadata(after.currentProposal, null, null);
});
