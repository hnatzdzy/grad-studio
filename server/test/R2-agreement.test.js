import { after, before, beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { seed } from '../db/seed/index.js';
import { proposeTime } from '../src/services/conversation-core.js';
import { seededTestDb, setConversationState, startTestServer, tokenFor } from './helpers/index.js';

const path = '/api/admin/bookings';
const assignments = { makeup: 'u-mai', shoot: 'u-tuan', edit: 'u-tuan' };
const accepted = 'conv-offer-accepted';
let db;
let server;

before(async () => {
  db = await seededTestDb();
  server = await startTestServer({ db });
});
beforeEach(() => seed(db));
after(async () => {
  await server.close();
  await db.end();
});

function create(conversationId) {
  return server.request('POST', path, {
    token: tokenFor('thao'),
    body: { conversationId, assignments },
  });
}

function assertCreated(response, conversationId) {
  assert.equal(response.status, 201, response.text);
  const { booking } = response.body;
  assert.match(booking.code, /^GS-\d{4,}$/);
  assert.equal(booking.conversationId, conversationId);
  assert.equal(booking.status, 'Chờ cọc 30%');
  assert.deepEqual([booking.price, booking.deposit, booking.remaining], [1800000, 540000, 1260000]);
  return booking;
}

async function linkedCodes(id) {
  const { rows } = await db.query('SELECT code FROM bookings WHERE conversation_id = $1', [id]);
  return rows.map((row) => row.code);
}

for (const [state, id] of [
  ['pending', 'conv-linh-pending'],
  ['declined', 'conv-reschedule-offer'],
  ['absent', 'conv-customer2-question'],
]) {
  test(`R2 refuses creation when the proposal is ${state} and creates only from current agreement`, async () => {
    const refused = await create(id);
    assert.equal(refused.status, 409, refused.text);
    assert.equal(refused.body.error.code, 'NOT_AGREED');
    assert.equal(refused.body.error.message, 'Khách chưa đồng ý giờ đề xuất.');
    assert.deepEqual(await linkedCodes(id), []);

    const agreedId = state === 'absent' ? accepted : id;
    if (agreedId === id) await setConversationState(db, id, 'Đã chốt lịch');
    const booking = assertCreated(await create(agreedId), agreedId);
    assert.deepEqual(await linkedCodes(agreedId), [booking.code]);
    const { rows } = await db.query('SELECT status FROM conversations WHERE id = $1', [agreedId]);
    assert.equal(rows[0].status, 'Đã chốt lịch');
  });
}

test('R2 two concurrent creates yield one booking and one duplicate refusal', async () => {
  const responses = await Promise.all([create(accepted), create(accepted)]);
  responses.sort((a, b) => a.status - b.status);
  const booking = assertCreated(responses[0], accepted);
  assert.equal(responses[1].status, 409, responses[1].text);
  assert.equal(responses[1].body.error.code, 'INVALID_STATUS');
  assert.deepEqual(await linkedCodes(accepted), [booking.code]);
  // The seed has six bookings, GS-1019 to GS-1024; one more is created.
  assert.equal((await db.query('SELECT count(*)::int AS n FROM bookings')).rows[0].n, 7);
});

test('R2 cancellation preserves the conversation link and prevents another creation', async () => {
  const booking = assertCreated(await create(accepted), accepted);
  const cancel = await server.request('POST', `${path}/${booking.code}/cancel`, {
    token: tokenFor('thao'),
  });
  assert.equal(cancel.status, 200, cancel.text);
  assert.equal(cancel.body.booking.status, 'Đã hủy');
  const retry = await create(accepted);
  assert.equal(retry.status, 409, retry.text);
  assert.equal(retry.body.error.code, 'INVALID_STATUS');
  assert.deepEqual(await linkedCodes(accepted), [booking.code]);
});

test('R2 an older acceptance cannot authorize a replacement proposal', async () => {
  const replacement = {
    packageId: 'pkg-tot-nghiep-premium',
    items: [
      {
        label: 'Trang điểm',
        resources: ['staff:mai'],
        start: '2026-10-27T13:00:00+07:00',
        end: '2026-10-27T14:00:00+07:00',
      },
      {
        label: 'Chụp ảnh',
        resources: ['staff:tuan', 'room:phong-b'],
        start: '2026-10-27T14:00:00+07:00',
        end: '2026-10-27T16:00:00+07:00',
      },
    ],
  };
  await proposeTime(
    { db, user: { id: 'u-thao' }, now: server.app.locals.now },
    accepted,
    replacement,
  );
  const refused = await create(accepted);
  assert.equal(refused.status, 409, refused.text);
  assert.equal(refused.body.error.code, 'NOT_AGREED');
  assert.deepEqual(await linkedCodes(accepted), []);
  await setConversationState(db, accepted, 'Đã chốt lịch');
  const booking = assertCreated(await create(accepted), accepted);
  assert.deepEqual(booking.items, replacement.items);
});

test('R2 a conversation that already has a booking is refused with the contract message', async () => {
  const refused = await create('conv-linh-1024');
  assert.equal(refused.status, 409, refused.text);
  assert.equal(refused.body.error.code, 'INVALID_STATUS');
  assert.equal(refused.body.error.message, 'Hội thoại này đã có booking.');
  assert.equal((await db.query('SELECT count(*)::int AS n FROM bookings')).rows[0].n, 6);
  assertCreated(await create(accepted), accepted);
});
