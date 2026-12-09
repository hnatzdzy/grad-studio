// Regression coverage for the approved PO36 error order and legacy extras fallback.
// These tests are expected to pass on the existing implementation, not to establish a red phase.
// Conversation endpoints are absent from this branch; only proposal/answer setup uses HTTP
// adapters around Vy's shared helpers. Booking creation and listing use production endpoints.
import { after, before, beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { seed } from '../db/seed/index.js';
import { requireAuth, requireRole } from '../src/middleware/auth.js';
import { answerProposal, proposeTime } from '../src/services/conversation-core.js';
import { seededTestDb, startTestServer, tokenFor } from './helpers/index.js';

const assignments = { makeup: 'u-mai', shoot: 'u-tuan', edit: 'u-tuan' };
let db;
let server;
before(async () => {
  db = await seededTestDb();
  server = await startTestServer({
    db,
    now: () => new Date('2026-10-23T14:00:00+07:00'),
    mount(app) {
      const ctx = (req) => ({ db, user: req.user, now: app.locals.now });
      app.get(
        '/api/_po36-order/:id/requests',
        requireAuth,
        requireRole('admin'),
        async (req, res) => {
          const result = await db.query(
            "SELECT request FROM messages WHERE conversation_id = $1 AND kind = 'bookingRequest' ORDER BY seq",
            [req.params.id],
          );
          res.json({ requests: result.rows });
        },
      );
      app.post(
        '/api/_po36-order/:id/propose',
        requireAuth,
        requireRole('admin'),
        async (req, res) => {
          res.status(201).json(await proposeTime(ctx(req), req.params.id, req.body));
        },
      );
      app.post(
        '/api/_po36-order/:id/answer',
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
  await server?.close();
  await db?.end();
});

const admin = (method, path, body) =>
  server.request(method, path, { token: tokenFor('thao'), body });
const create = (conversationId, chosen = assignments) =>
  admin('POST', '/api/admin/bookings', { conversationId, assignments: chosen });
async function list() {
  const result = await admin('GET', '/api/admin/bookings');
  assert.equal(result.status, 200, result.text);
  return result.body;
}
for (const [name, id, shoot, status, code, message] of [
  [
    'pending agreement precedes ineligible assignee',
    'conv-linh-pending',
    'u-mai',
    409,
    'NOT_AGREED',
    'Khách chưa đồng ý giờ đề xuất.',
  ],
  [
    'pending agreement precedes unknown assignee',
    'conv-linh-pending',
    'u-nobody',
    409,
    'NOT_AGREED',
    'Khách chưa đồng ý giờ đề xuất.',
  ],
  [
    'existing booking precedes ineligible assignee',
    'conv-linh-1024',
    'u-mai',
    409,
    'INVALID_STATUS',
    'Hội thoại này đã có booking.',
  ],
  [
    'accepted agreement still validates assignee eligibility',
    'conv-offer-accepted',
    'u-mai',
    400,
    'VALIDATION_FAILED',
  ],
]) {
  test('R2 PO36 ' + name + ' without changing the booking list', async () => {
    const before = await list();
    const result = await create(id, { ...assignments, shoot });
    assert.equal(result.status, status, result.text);
    assert.equal(result.body.error.code, code);
    if (message) assert.equal(result.body.error.message, message);
    else assert.match(result.body.error.details.fields['assignments.shoot'], /\S/);
    assert.deepEqual(await list(), before);
    const success = await create('conv-offer-accepted');
    assert.equal(success.status, 201, success.text);
    assert.equal(success.body.booking.status, 'Chờ cọc 30%');
  });
}

test('R2 PO36 without a bookingRequest creation falls back to the accepted proposal extras', async () => {
  const id = 'conv-first-reply';
  const requests = await admin('GET', '/api/_po36-order/' + id + '/requests');
  assert.equal(requests.status, 200, requests.text);
  assert.deepEqual(requests.body.requests, []);
  const offered = await admin('POST', '/api/_po36-order/' + id + '/propose', {
    packageId: 'pkg-chan-dung-cv',
    items: [
      {
        label: 'Chụp ảnh',
        resources: ['staff:tuan', 'room:phong-b'],
        start: '2026-10-26T16:00:00+07:00',
        end: '2026-10-26T17:00:00+07:00',
      },
    ],
  });
  assert.equal(offered.status, 201, offered.text);
  assert.deepEqual(offered.body.extras, []);
  // The seeded owner is Bảo, outside tokenFor's fixed demo-name list; sign in over real HTTP.
  const login = await server.request('POST', '/api/auth/login', {
    body: { email: 'bao@gradstudio.test', password: 'demo1234' },
  });
  assert.equal(login.status, 200, login.text);
  const agreed = await server.request('POST', '/api/_po36-order/' + id + '/answer', {
    token: login.body.token,
    body: { proposalId: offered.body.proposalId },
  });
  assert.equal(agreed.status, 200, agreed.text);
  assert.equal(agreed.body.status, 'Đã chốt lịch');
  const result = await create(id, { shoot: 'u-tuan', edit: 'u-tuan' });
  assert.equal(result.status, 201, result.text);
  assert.deepEqual(result.body.booking.extras, offered.body.extras);
  assert.deepEqual(result.body.booking.extras, []);
  const stillAbsent = await admin('GET', '/api/_po36-order/' + id + '/requests');
  assert.equal(stillAbsent.status, 200, stillAbsent.text);
  assert.deepEqual(stillAbsent.body.requests, []);
});
