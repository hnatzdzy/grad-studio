// Regressions for Vy's PR #77 review: historical requests may bypass proposal invalidation.
// Only legacy bookingRequest persistence uses a SQL adapter. Proposals, customer answers and
// booking creation all use the production HTTP endpoints.
import { after, before, beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { seed } from '../db/seed/index.js';
import { requireAuth, requireRole } from '../src/middleware/auth.js';
import { seededTestDb, startTestServer, tokenFor } from './helpers/index.js';

let db;
let server;
before(async () => {
  db = await seededTestDb();
  server = await startTestServer({
    db,
    now: () => new Date('2026-10-23T14:00:00+07:00'),
    mount(app) {
      app.post(
        '/api/_legacy-extras/:id/request',
        requireAuth,
        requireRole('admin'),
        async (req, res) => {
          // Historical-data fixture: append directly, without invalidateProposalForRequest.
          await db.query(
            `INSERT INTO messages (id, conversation_id, sender_id, sent_at, kind, text, request)
           SELECT 'msg-' || nextval('message_number_seq'), id, customer_id, $2,
             'bookingRequest', 'Legacy request without proposal invalidation', $3
           FROM conversations WHERE id = $1`,
            [req.params.id, app.locals.now(), req.body.request],
          );
          res.status(201).json({ saved: true });
        },
      );
    },
  });
});
beforeEach(() => seed(db));
after(async () => {
  await server?.close();
  await db?.end();
});

const admin = (method, path, body) =>
  server.request(method, path, { token: tokenFor('thao'), body });
async function persistLegacy(id, request) {
  const result = await admin('POST', '/api/_legacy-extras/' + id + '/request', { request });
  assert.equal(result.status, 201, result.text);
}
async function conversation(id) {
  const result = await admin('GET', '/api/admin/conversations/' + id);
  assert.equal(result.status, 200, result.text);
  return result.body.conversation;
}
async function proposeAndAccept(id, packageId, items, owner) {
  const result = await admin('POST', '/api/admin/conversations/' + id + '/proposals', {
    packageId,
    items,
  });
  assert.equal(result.status, 201, result.text);
  const offer = result.body.conversation.currentProposal;
  const login = await server.request('POST', '/api/auth/login', {
    body: { email: owner + '@gradstudio.test', password: 'demo1234' },
  });
  assert.equal(login.status, 200, login.text);
  const agreed = await server.request('POST', '/api/conversations/' + id + '/proposal-answers', {
    token: login.body.token,
    body: { proposalId: offer.proposalId, decision: 'accepted' },
  });
  assert.equal(agreed.status, 201, agreed.text);
  assert.equal(agreed.body.conversation.status, 'Đã chốt lịch');
  return (await conversation(id)).currentProposal;
}
async function create(id, assignments, offer) {
  const result = await admin('POST', '/api/admin/bookings', { conversationId: id, assignments });
  assert.equal(result.status, 201, result.text);
  const booking = result.body.booking;
  assert.equal(booking.status, 'Chờ cọc 30%');
  assert.equal(booking.price, offer.price);
  assert.equal(booking.makeupRequired, offer.makeupRequired);
  assert.deepEqual(booking.items, offer.items);
  return booking;
}

test('R2 PO36 legacy request removing makeup preserves the proposal extra and replaces costume choices', async () => {
  const id = 'conv-linh-pending';
  const request = {
    shootType: 'Tốt nghiệp cá nhân',
    packageId: 'pkg-tot-nghiep-premium',
    package: 'Gói Tốt nghiệp Premium',
    preferredStart: '2026-10-26T09:00:00+07:00',
    extras: ['Trang điểm', 'Thuê áo cử nhân'],
  };
  await persistLegacy(id, request);
  const offer = await proposeAndAccept(
    id,
    request.packageId,
    [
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
    'linh',
  );
  assert.deepEqual(offer.extras, request.extras);
  await persistLegacy(id, { ...request, extras: ['Thuê áo dài'] });
  assert.deepEqual((await conversation(id)).currentProposal, offer);
  const booking = await create(id, { makeup: 'u-mai', shoot: 'u-tuan', edit: 'u-tuan' }, offer);
  assert.deepEqual([...booking.extras].sort(), ['Trang điểm', 'Thuê áo dài'].sort());
});

test('R2 PO36 legacy request adding makeup retains the shoot-only snapshot and takes the latest costume', async () => {
  const id = 'conv-first-reply';
  const offer = await proposeAndAccept(
    id,
    'pkg-chan-dung-cv',
    [
      {
        label: 'Chụp ảnh',
        resources: ['staff:tuan', 'room:phong-b'],
        start: '2026-10-26T16:00:00+07:00',
        end: '2026-10-26T17:00:00+07:00',
      },
    ],
    'bao',
  );
  assert.deepEqual(offer.extras, []);
  assert.equal(offer.makeupRequired, false);
  await persistLegacy(id, {
    shootType: 'Chân dung CV',
    packageId: 'pkg-chan-dung-cv',
    package: 'Gói Chân dung CV',
    preferredStart: '2026-10-26T16:00:00+07:00',
    extras: ['Trang điểm', 'Thuê áo cử nhân'],
  });
  assert.deepEqual((await conversation(id)).currentProposal, offer);
  const booking = await create(id, { shoot: 'u-tuan', edit: 'u-tuan' }, offer);
  assert.deepEqual([...booking.extras].sort(), ['Thuê áo cử nhân'].sort());
});
