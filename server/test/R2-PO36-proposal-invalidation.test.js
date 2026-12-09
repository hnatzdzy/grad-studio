import { after, before, beforeEach, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { setTimeout as pause } from 'node:timers/promises';
import { seed } from '../db/seed/index.js';
import { makeNow } from '../src/clock.js';
import { requireAuth, requireRole } from '../src/middleware/auth.js';
import * as core from '../src/services/conversation-core.js';
import { seededTestDb, startTestServer, tokenFor } from './helpers/index.js';

const ID = 'conv-linh-pending';
const REASON = 'Khách đã gửi yêu cầu đổi giờ';
const NOW = makeNow('2026-10-23T14:00');
const linh = { id: 'u-linh', role: 'customer' };
const thao = { id: 'u-thao', role: 'admin' };

// Real SQL/HTTP adapters for the shared operations, not implementations of teammate endpoints.
async function appendRequest(q, id, request) {
  return q.query(
    `INSERT INTO messages (id, conversation_id, sender_id, sent_at, kind, text, request)
     VALUES ('msg-' || nextval('message_number_seq'), $1, 'u-linh', $2,
       'bookingRequest', 'Yêu cầu mới trong kiểm thử PO36.', $3)`,
    [id, NOW(), request],
  );
}

async function insertBooking(q, { conversation, proposal }) {
  return (
    await q.query(
      `INSERT INTO bookings (code, conversation_id, proposal_id, customer_id, created_by,
         package_id, package_name, shoot_type, price, deposit, remaining, edited_photos,
         extras, headcount, makeup_required, status, created_at)
       SELECT 'GS-' || nextval('booking_number_seq'), $1, p.id, $2, 'u-thao',
         p.package_id, p.package_name, 'Shared guard test', p.price, 1000, p.price - 1000,
         p.edited_photos, p.extras, p.headcount, p.makeup_required, 'Chờ cọc 30%', $3
       FROM proposals p WHERE p.id = $4 RETURNING code`,
      [conversation.id, conversation.customer_id, NOW(), proposal.id],
    )
  ).rows[0];
}

describe('R2 PO36 shared invalidation and booking serialization', () => {
  let db;
  let server;
  const ctx = (user) => ({ db, now: NOW, user });
  before(async () => {
    db = await seededTestDb();
    server = await startTestServer({
      db,
      now: NOW,
      mount(app) {
        const context = (req) => ({ db, now: NOW, user: req.user });
        app.get('/api/_po36/:id', requireAuth, async (req, res) => {
          res.json(await snapshot(req.params.id));
        });
        app.post(
          '/api/_po36/:id/answer',
          requireAuth,
          requireRole('customer'),
          async (req, res) => {
            const c = await snapshot(req.params.id);
            res.json(
              await core.answerProposal(
                context(req),
                req.params.id,
                c.proposal.id,
                req.body.answer,
              ),
            );
          },
        );
        app.post(
          '/api/_po36/:id/request',
          requireAuth,
          requireRole('customer'),
          async (req, res) => {
            const result = await core.withConversationLock(
              context(req),
              req.params.id,
              async (locked) => {
                const result = await core.invalidateProposalForRequest(
                  locked,
                  req.params.id,
                  req.body.request,
                  {
                    costumeExtras: ['Thuê áo dài'],
                  },
                );
                if (result.bookingCode) return result;
                await appendRequest(locked.db, req.params.id, req.body.request);
                if (req.body.failAfter) throw new Error('forced PO36 request rollback');
                return result;
              },
            );
            res.json(result);
          },
        );
        app.post('/api/_po36/:id/book', requireAuth, requireRole('admin'), async (req, res) => {
          const result = await core.withBookableProposal(
            context(req),
            req.params.id,
            async (locked, facts) => {
              const result = await insertBooking(locked.db, facts);
              if (req.body?.failAfter) throw new Error('forced PO36 booking rollback');
              return result;
            },
          );
          res.status(201).json(result);
        });
      },
    });
  });
  beforeEach(() => seed(db));
  after(async () => {
    await server.close();
    await db.end();
  });

  const post = (action, body, name = 'linh', id = ID) =>
    server.request('POST', `/api/_po36/${id}/${action}`, { token: tokenFor(name), body });

  async function snapshot(id = ID) {
    const c = (await db.query('SELECT * FROM conversations WHERE id = $1', [id])).rows[0];
    const proposal = c?.current_proposal_id
      ? (await db.query('SELECT * FROM proposals WHERE id = $1', [c.current_proposal_id])).rows[0]
      : null;
    const messages = (
      await db.query('SELECT * FROM messages WHERE conversation_id = $1 ORDER BY seq', [id])
    ).rows;
    const bookings = (await db.query('SELECT * FROM bookings WHERE conversation_id = $1', [id]))
      .rows;
    return { conversation: c, proposal, messages, bookings };
  }
  async function control() {
    const response = await server.request('GET', `/api/_po36/${ID}`, { token: tokenFor('linh') });
    assert.equal(response.status, 200);
    assert.equal(response.body.conversation.id, ID);
  }
  const latestRequest = async () =>
    (await snapshot()).messages.filter((m) => m.kind === 'bookingRequest').at(-1).request;
  async function accepted() {
    const answer = await post('answer', { answer: 'accepted' });
    assert.equal(answer.status, 200);
    assert.equal(answer.body.status, 'Đã chốt lịch');
  }
  function historyFields(proposal) {
    const {
      status: _status,
      invalidated_at: _at,
      invalidation_reason: _reason,
      ...history
    } = proposal;
    return history;
  }

  for (const state of ['pending', 'accepted']) {
    for (const change of ['time', 'day', 'package', 'headcount', 'makeup', 'unclassified-extra']) {
      test(`R2 PO36 ${state}: changing ${change} invalidates once and preserves old history`, async () => {
        await control();
        if (change === 'headcount') {
          const old = { ...(await latestRequest()), packageId: 'pkg-ky-yeu', headcount: 30 };
          await db.query(
            "UPDATE messages SET request = $1 WHERE conversation_id = $2 AND kind = 'bookingRequest'",
            [old, ID],
          );
          const current = (await snapshot()).proposal;
          await core.proposeTime(ctx(thao), ID, {
            packageId: 'pkg-ky-yeu',
            headcount: 30,
            items: current.items,
          });
        }
        if (state === 'accepted') await accepted();
        const before = await snapshot();
        const next = structuredClone(await latestRequest());
        if (change === 'time') next.preferredStart = '2026-10-24T16:00:00+07:00';
        if (change === 'day') next.preferredStart = '2026-10-25T09:00:00+07:00';
        if (change === 'package') next.packageId = 'pkg-chan-dung-cv';
        if (change === 'headcount') next.headcount = 31;
        if (change === 'makeup') next.extras = next.extras.filter((x) => x !== 'Trang điểm');
        if (change === 'unclassified-extra') next.extras.push('Thuê áo cử nhân');
        const response = await post('request', { request: next });
        assert.equal(response.status, 200, response.text);
        assert.equal(response.body.changed, true);
        assert.equal(response.body.invalidated, true);
        assert.equal(response.body.reason, REASON);
        const after = await snapshot();
        assert.equal(after.proposal.status, 'invalidated');
        assert.equal(after.proposal.invalidated_at.getTime(), NOW().getTime());
        assert.equal(after.proposal.invalidation_reason, REASON);
        assert.equal(after.conversation.status, 'Đang tư vấn');
        assert.equal(after.conversation.current_proposal_id, before.proposal.id);
        assert.deepEqual(historyFields(after.proposal), historyFields(before.proposal));
        assert.deepEqual(after.messages.slice(0, before.messages.length), before.messages);
        const denied = await post('answer', { answer: 'accepted' });
        assert.equal(denied.status, 409);
        assert.equal(denied.body.error.code, 'INVALID_STATUS');
        assert.equal(denied.body.error.message, REASON);
        const book = await post('book', {}, 'thao');
        assert.equal(book.status, 409);
        assert.equal(book.body.error.message, REASON);
        const again = await post('request', { request: next });
        assert.equal(again.status, 200);
        assert.equal(again.body.changed, false);
        assert.equal(again.body.invalidated, true);
        assert.deepEqual((await snapshot()).proposal, after.proposal);
        assert.equal((await snapshot()).bookings.length, 0);
      });
    }

    test(`R2 PO36 ${state}: costume-only changes retain the agreement against the previous 09:00 request`, async () => {
      await control();
      if (state === 'accepted') await accepted();
      const before = await snapshot();
      const request = await latestRequest();
      assert.match(request.preferredStart, /T09:00/);
      assert.match(before.proposal.items[0].start, /T13:00/);
      const next = { ...request, extras: [...request.extras, 'Thuê áo dài'] };
      const result = await post('request', { request: next });
      assert.equal(result.status, 200, result.text);
      assert.equal(result.body.invalidated, false);
      assert.deepEqual((await snapshot()).proposal, before.proposal);
      const reorder = await post('request', {
        request: {
          ...next,
          extras: [...next.extras].reverse(),
          preferredStart: '2026-10-24T09:00+07:00',
        },
      });
      assert.equal(reorder.status, 200);
      assert.equal(reorder.body.changed, false);
      assert.deepEqual((await snapshot()).proposal, before.proposal);
      const removed = await post('request', { request });
      assert.equal(removed.status, 200);
      assert.equal(removed.body.invalidated, false);
      assert.deepEqual((await snapshot()).proposal, before.proposal);
      if (state === 'pending') await accepted();
      assert.equal((await post('book', {}, 'thao')).status, 201);
    });
  }

  test('R2 PO36 rollback covers invalidation, conversation and request persistence together', async () => {
    await control();
    await accepted();
    const before = await snapshot();
    const request = { ...(await latestRequest()), preferredStart: '2026-10-24T16:00:00+07:00' };
    assert.equal((await post('request', { request, failAfter: true })).status, 500);
    assert.deepEqual(await snapshot(), before);
    const retry = await post('request', { request });
    assert.equal(retry.status, 200, retry.text);
    assert.equal(retry.body.invalidated, true);
  });

  test('R2 PO36 failed booking callback rolls back its insert and releases the agreement lock', async () => {
    await control();
    await accepted();
    const before = await snapshot();
    assert.equal((await post('book', { failAfter: true }, 'thao')).status, 500);
    assert.deepEqual(await snapshot(), before);
    assert.equal((await post('book', {}, 'thao')).status, 201);
    assert.equal((await post('book', {}, 'thao')).status, 409);
  });

  test('R2 PO36 already booked conversations and their old messages are unchanged', async () => {
    await control();
    const before = await snapshot('conv-linh-1024');
    const request = {
      ...before.messages.find((m) => m.request).request,
      preferredStart: '2026-10-25T16:00:00+07:00',
    };
    const response = await post('request', { request }, 'linh', 'conv-linh-1024');
    assert.equal(response.status, 200, response.text);
    assert.equal(response.body.bookingCode, 'GS-1024');
    assert.equal(response.body.invalidated, false);
    assert.deepEqual(await snapshot('conv-linh-1024'), before);
  });

  test('R2 PO36 permission and malformed-input failures cannot mutate another thread', async () => {
    await control();
    const before = await snapshot();
    const request = { ...(await latestRequest()), preferredStart: '2026-10-25T16:00:00+07:00' };
    for (const name of ['customer2', 'thao'])
      assert.equal((await post('request', { request }, name)).status, 403);
    assert.equal(
      (await server.request('POST', `/api/_po36/${ID}/request`, { body: { request } })).status,
      401,
    );
    assert.deepEqual(await snapshot(), before);
    assert.equal((await post('request', { request: {} })).status, 400);
    assert.equal((await post('request', { request }, 'linh', 'conv-missing')).status, 404);
    assert.deepEqual(await snapshot(), before);
  });

  test('R2 PO36 a later proposal uses the latest customer request and retains the invalidated snapshot', async () => {
    await control();
    await accepted();
    const old = (await snapshot()).proposal;
    const request = { ...(await latestRequest()), preferredStart: '2026-10-25T16:00:00+07:00' };
    assert.equal((await post('request', { request })).status, 200);
    const invalidated = (await snapshot()).proposal;
    const newProposal = await core.proposeTime(ctx(thao), ID, {
      packageId: old.package_id,
      items: old.items,
    });
    await accepted();
    const beforeCostume = await snapshot();
    const changed = await post('request', {
      request: { ...request, extras: [...request.extras, 'Thuê áo dài'] },
    });
    assert.equal(changed.status, 200);
    assert.equal(changed.body.invalidated, false);
    assert.equal((await snapshot()).proposal.id, newProposal.proposalId);
    assert.deepEqual((await snapshot()).proposal, beforeCostume.proposal);
    assert.deepEqual(
      (await db.query('SELECT * FROM proposals WHERE id = $1', [old.id])).rows[0],
      invalidated,
    );
    assert.equal((await post('book', {}, 'thao')).status, 201);
  });

  test('R2 PO36 migration accepts invalidated with metadata and rejects unknown or partial status data', async () => {
    await control();
    await db.query(
      "UPDATE proposals SET status = 'invalidated', invalidated_at = $1, invalidation_reason = $2 WHERE id = 'prop-linh-pending'",
      [NOW(), REASON],
    );
    assert.equal((await snapshot()).proposal.status, 'invalidated');
    await assert.rejects(
      db.query("UPDATE proposals SET status = 'unknown' WHERE id = 'prop-linh-pending'"),
      { code: '23514' },
    );
    await assert.rejects(
      db.query("UPDATE proposals SET invalidated_at = NULL WHERE id = 'prop-linh-pending'"),
      { code: '23514' },
    );
  });

  function deferred() {
    let resolve;
    let reject;
    const promise = new Promise((a, b) => {
      resolve = a;
      reject = b;
    });
    return { promise, resolve, reject };
  }
  async function waitForLock() {
    const deadline = Date.now() + 5000;
    while (Date.now() < deadline) {
      const { rows } = await db.query(
        "SELECT 1 FROM pg_stat_activity WHERE datname = current_database() AND wait_event_type = 'Lock' AND query LIKE '%FROM conversations%'",
      );
      if (rows.length) return;
      await pause(10);
    }
    assert.fail('the second operation did not wait for the conversation row lock');
  }

  test(
    'R2 PO36 invalidation wins: a concurrent booking waits, then refuses the old accepted proposal',
    { timeout: 15000 },
    async () => {
      await control();
      await accepted();
      assert.equal(typeof core.withConversationLock, 'function');
      assert.equal(typeof core.withBookableProposal, 'function');
      const ready = deferred();
      const release = deferred();
      const request = { ...(await latestRequest()), preferredStart: '2026-10-25T16:00:00+07:00' };
      const first = core.withConversationLock(ctx(linh), ID, async (locked) => {
        await core.invalidateProposalForRequest(locked, ID, request);
        await appendRequest(locked.db, ID, request);
        ready.resolve();
        await release.promise;
      });
      first.catch(ready.reject);
      await ready.promise;
      const second = post('book', {}, 'thao');
      try {
        await waitForLock();
      } finally {
        release.resolve();
      }
      await first;
      const result = await second;
      assert.equal(result.status, 409);
      assert.equal(result.body.error.message, REASON);
      const after = await snapshot();
      assert.equal(after.bookings.length, 0);
      assert.equal(after.proposal.status, 'invalidated');
    },
  );

  test(
    'R2 PO36 booking wins: invalidation waits and sees the committed booking after acquiring its lock',
    { timeout: 15000 },
    async () => {
      await control();
      await accepted();
      assert.equal(typeof core.withBookableProposal, 'function');
      const ready = deferred();
      const release = deferred();
      const before = await snapshot();
      const first = core.withBookableProposal(ctx(thao), ID, async (locked, facts) => {
        const result = await insertBooking(locked.db, facts);
        ready.resolve();
        await release.promise;
        return result;
      });
      first.catch(ready.reject);
      await ready.promise;
      const second = post('request', {
        request: { ...(await latestRequest()), preferredStart: '2026-10-25T16:00:00+07:00' },
      });
      try {
        await waitForLock();
      } finally {
        release.resolve();
      }
      const booked = await first;
      const result = await second;
      assert.equal(result.status, 200, result.text);
      assert.equal(result.body.bookingCode, booked.code);
      assert.equal(result.body.invalidated, false);
      const after = await snapshot();
      assert.deepEqual(after.proposal, before.proposal);
      assert.deepEqual(after.messages, before.messages);
      assert.equal(after.conversation.status, 'Đã chốt lịch');
      assert.equal(after.bookings.length, 1);
    },
  );
});
