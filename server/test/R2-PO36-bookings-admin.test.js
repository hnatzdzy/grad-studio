// Customer bookingRequest/answer and Admin conversation endpoints are not on main yet.
// Like Vy's PO36 tests,
// these HTTP adapters call the shared helpers and persist the request in their transaction.
// Booking creation ALWAYS uses the real POST /api/admin/bookings endpoint.
// Costume classification is trusted adapter configuration, never read from the HTTP body.
import { after, before, beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { setTimeout as pause } from 'node:timers/promises';
import pg from 'pg';
import { seed } from '../db/seed/index.js';
import { requireAuth, requireRole } from '../src/middleware/auth.js';
import {
  answerProposal,
  invalidateProposalForRequest,
  proposeTime,
  withConversationLock,
} from '../src/services/conversation-core.js';
import { seededTestDb, startTestServer, tokenFor } from './helpers/index.js';

const ID = 'conv-linh-pending';
const REASON = 'Khách đã gửi yêu cầu đổi giờ';
const assignments = { makeup: 'u-mai', shoot: 'u-tuan', edit: 'u-tuan' };
let db;
let requests;
let server;
let gate;

before(async () => {
  db = await seededTestDb();
  requests = new pg.Pool({ ...db.options, max: 5 });
  requests.on('connect', (client) => {
    const query = client.query.bind(client);
    client.query = async (...args) => {
      const result = await query(...args);
      if (
        gate &&
        typeof args[0] === 'string' &&
        args[0].includes('FROM conversations') &&
        args[0].includes('FOR UPDATE') &&
        args[1]?.[0] === ID
      ) {
        const held = gate;
        gate = null;
        held.ready.resolve();
        await held.release.promise;
      }
      return result;
    };
  });
  server = await startTestServer({
    db: requests,
    now: () => new Date('2026-10-23T14:00:00+07:00'),
    mount(app) {
      const ctx = (req) => ({ db: requests, user: req.user, now: app.locals.now });
      app.post(
        '/api/_booking-po36/:id/propose',
        requireAuth,
        requireRole('admin'),
        async (req, res) => {
          res.status(201).json(await proposeTime(ctx(req), req.params.id, req.body));
        },
      );
      app.get('/api/_booking-po36/:id', requireAuth, requireRole('admin'), async (req, res) => {
        const id = req.params.id;
        const rows = async (sql) => (await db.query(sql, [id])).rows;
        res.json({
          conversation: (await rows('SELECT * FROM conversations WHERE id = $1'))[0],
          proposals: await rows('SELECT * FROM proposals WHERE conversation_id = $1 ORDER BY id'),
          messages: await rows('SELECT * FROM messages WHERE conversation_id = $1 ORDER BY seq'),
          bookings: await rows('SELECT * FROM bookings WHERE conversation_id = $1 ORDER BY code'),
        });
      });
      app.post(
        '/api/_booking-po36/:id/request',
        requireAuth,
        requireRole('customer'),
        async (req, res) => {
          const result = await withConversationLock(ctx(req), req.params.id, async (locked) => {
            const result = await invalidateProposalForRequest(
              locked,
              req.params.id,
              req.body.request,
              {
                costumeExtras: ['Thuê áo dài'],
              },
            );
            if (!result.bookingCode) {
              await locked.db.query(
                `INSERT INTO messages (id, conversation_id, sender_id, sent_at, kind, text, request)
               VALUES ('msg-' || nextval('message_number_seq'), $1, $2, $3,
                 'bookingRequest', 'PO36 booking integration request', $4)`,
                [req.params.id, req.user.id, app.locals.now(), req.body.request],
              );
            }
            return result;
          });
          res.json(result);
        },
      );
      app.post(
        '/api/_booking-po36/:id/answer',
        requireAuth,
        requireRole('customer'),
        async (req, res) => {
          res.json(await answerProposal(ctx(req), req.params.id, req.body.proposalId, 'accepted'));
        },
      );
    },
  });
});
beforeEach(() => seed(db));
after(async () => {
  gate?.release.resolve();
  await server?.close();
  await requests?.end();
  await db?.end();
});

const send = (method, path, body, name = 'thao') =>
  server.request(method, path, { token: tokenFor(name), body });
const create = (id = ID, name = 'thao', chosen = assignments) =>
  send('POST', '/api/admin/bookings', { conversationId: id, assignments: chosen }, name);
const state = async () => {
  const res = await send('GET', '/api/_booking-po36/' + ID);
  assert.equal(res.status, 200, res.text);
  return res.body;
};
const proposal = (s) => s.proposals.find((p) => p.id === s.conversation.current_proposal_id);
const requestOf = (s) => s.messages.filter((m) => m.kind === 'bookingRequest').at(-1).request;
async function accept() {
  const res = await send(
    'POST',
    '/api/_booking-po36/' + ID + '/answer',
    { proposalId: proposal(await state()).id },
    'linh',
  );
  assert.equal(res.status, 200, res.text);
  assert.equal(res.body.status, 'Đã chốt lịch');
}
async function change(request) {
  const res = await send('POST', '/api/_booking-po36/' + ID + '/request', { request }, 'linh');
  assert.equal(res.status, 200, res.text);
  return res.body;
}
function created(res, id = ID) {
  assert.equal(res.status, 201, res.text);
  const b = res.body.booking;
  assert.equal(b.conversationId, id);
  assert.equal(b.status, 'Chờ cọc 30%');
  assert.deepEqual([b.price, b.deposit, b.remaining], [1800000, 540000, 1260000]);
  return b;
}
function invalidated(res) {
  assert.equal(res.status, 409, res.text);
  assert.equal(res.body.error.code, 'INVALID_STATUS');
  assert.equal(res.body.error.message, REASON);
}
const moveRequest = (s) => ({ ...requestOf(s), preferredStart: '2026-10-25T09:00:00+07:00' });
async function replacement(items, packageId = 'pkg-tot-nghiep-premium') {
  const res = await send('POST', '/api/_booking-po36/' + ID + '/propose', {
    packageId,
    items,
  });
  assert.equal(res.status, 201, res.text);
}

test('R2 PO36 invalidated agreement refuses creation without changing the thread or creating a booking', async () => {
  await accept();
  assert.equal((await change(moveRequest(await state()))).invalidated, true);
  const before = await state();
  invalidated(await create());
  assert.deepEqual(await state(), before);
  assert.equal(before.bookings.length, 0);
  created(await create('conv-offer-accepted'), 'conv-offer-accepted');
});

test('R2 PO36 a replacement proposal requires fresh acceptance before booking creation', async () => {
  await accept();
  const old = proposal(await state());
  await change(moveRequest(await state()));
  const items = old.items.map((item) => ({
    ...item,
    start: item.start.replace('2026-10-24', '2026-10-25'),
    end: item.end.replace('2026-10-24', '2026-10-25'),
  }));
  await replacement(items);
  const pending = await create();
  assert.equal(pending.status, 409, pending.text);
  assert.equal(pending.body.error.code, 'NOT_AGREED');
  assert.equal(pending.body.error.message, 'Khách chưa đồng ý giờ đề xuất.');
  await accept();
  const b = created(await create());
  assert.deepEqual(b.items, items);
  assert.equal((await state()).bookings[0].proposal_id, proposal(await state()).id);
});

async function waitForLock() {
  const deadline = Date.now() + 5000;
  while (Date.now() < deadline) {
    const { rows } = await db.query(
      "SELECT 1 FROM pg_stat_activity WHERE datname = current_database() AND wait_event_type = 'Lock' AND query LIKE '%FROM conversations%'",
    );
    if (rows.length) return;
    await pause(10);
  }
  assert.fail('the concurrent HTTP operation did not wait for the conversation lock');
}
for (const winner of ['invalidation', 'booking']) {
  test(
    'R2 PO36 concurrent ' + winner + ' wins under the shared conversation lock',
    { timeout: 15000 },
    async () => {
      await accept();
      const before = await state();
      const request = moveRequest(before);
      const held = { ready: Promise.withResolvers(), release: Promise.withResolvers() };
      gate = held;
      const first = winner === 'invalidation' ? change(request) : create();
      let second;
      try {
        await Promise.race([
          held.ready.promise,
          first.then(() => {
            throw Error('first HTTP call missed lock checkpoint');
          }),
        ]);
        second = winner === 'invalidation' ? create() : change(request);
        await waitForLock();
      } finally {
        held.release.resolve();
        gate = null;
      }
      const [a, b] = await Promise.all([first, second]);
      const after = await state();
      if (winner === 'invalidation') {
        assert.equal(a.invalidated, true);
        invalidated(b);
        assert.equal(after.bookings.length, 0);
        assert.equal(proposal(after).status, 'invalidated');
        created(await create('conv-offer-accepted'), 'conv-offer-accepted');
      } else {
        const booking = created(a);
        assert.equal(b.bookingCode, booking.code);
        assert.equal(b.invalidated, false);
        assert.equal(after.bookings.length, 1);
        assert.deepEqual(after.proposals, before.proposals);
        assert.deepEqual(after.messages, before.messages);
        assert.equal(after.conversation.status, 'Đã chốt lịch');
        assert.deepEqual(booking.items, proposal(before).items);
      }
    },
  );
}

for (const action of ['add', 'remove']) {
  test(
    'R2 PO36 costume-only ' + action + ' uses the latest extras with the agreed schedule and price',
    async () => {
      const initial = await state();
      if (action === 'remove') {
        await change({
          ...requestOf(initial),
          extras: [...requestOf(initial).extras, 'Thuê áo dài'],
        });
        await replacement(proposal(initial).items);
      }
      await accept();
      const agreed = await state();
      const request = requestOf(agreed);
      const extras =
        action === 'add'
          ? [...request.extras, 'Thuê áo dài']
          : request.extras.filter((name) => name !== 'Thuê áo dài');
      const result = await change({ ...request, extras });
      assert.equal(result.invalidated, false);
      assert.deepEqual(proposal(await state()), proposal(agreed));
      const b = created(await create());
      assert.deepEqual(b.extras, extras);
      assert.deepEqual(b.items, proposal(agreed).items);
      assert.equal(b.price, proposal(agreed).price);
      assert.equal(b.makeupRequired, proposal(agreed).makeup_required);
    },
  );
}

test('R2 PO36 adding makeup invalidates a shoot-only agreement and refuses booking creation', async () => {
  const initial = await state();
  const request = { ...requestOf(initial), packageId: 'pkg-chan-dung-cv', extras: [] };
  await change(request);
  const shoot = proposal(initial)
    .items.filter((item) => item.label === 'Chụp ảnh')
    .map((item) => ({ ...item, end: item.end.replace('16:00', '15:00') }));
  await replacement(shoot, request.packageId);
  await accept();
  assert.equal(proposal(await state()).makeup_required, false);
  assert.equal((await change({ ...request, extras: ['Trang điểm'] })).invalidated, true);
  const before = await state();
  invalidated(await create(ID, 'thao', { shoot: 'u-tuan', edit: 'u-tuan' }));
  assert.deepEqual(await state(), before);
  assert.equal(before.bookings.length, 0);
  created(await create('conv-offer-accepted'), 'conv-offer-accepted');
});

test('R2 PO36 S4 non-admin creation cannot mutate the agreement or booking list', async () => {
  await accept();
  const before = await state();
  const list = await send('GET', '/api/admin/bookings');
  assert.equal(list.status, 200, list.text);
  for (const name of ['customer2', 'staff3', 'linh', 'superadmin']) {
    const res = await create(ID, name);
    assert.equal(res.status, 403, res.text);
    assert.equal(res.body.error.code, 'FORBIDDEN');
    assert.deepEqual(await state(), before);
    const after = await send('GET', '/api/admin/bookings');
    assert.equal(after.status, 200, after.text);
    assert.deepEqual(after.body, list.body);
  }
  created(await create());
});
