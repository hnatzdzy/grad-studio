import { after, before, beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { seed } from '../db/seed/index.js';
import { proposeTime } from '../src/services/conversation-core.js';
import {
  seededTestDb,
  setBookingState,
  setConversationState,
  startTestServer,
  tokenFor,
} from './helpers/index.js';
import { photoIdOf, saveSelectionRows } from './fixtures/staff-gallery.js';

const base = '/api/admin/bookings';
const assignments = { makeup: 'u-mai', shoot: 'u-tuan', edit: 'u-tuan' };
const creation = { conversationId: 'conv-offer-accepted', assignments };
const finalLink = { finalFileUrl: 'https://files.example.org/GS-1022' };
const on25 = (hour) => `2026-10-25T${hour}:00+07:00`;
const items = [
  { resources: ['staff:mai'], start: on25('13:00'), end: on25('14:00') },
  { resources: ['staff:tuan', 'room:phong-b'], start: on25('14:00'), end: on25('16:00') },
];
let db;
let server;
before(async () => {
  db = await seededTestDb();
  server = await startTestServer({ db, now: () => new Date('2026-10-23T14:00:00+07:00') });
});
beforeEach(() => seed(db));
after(async () => {
  await server.close();
  await db.end();
});

const admin = (method, path, body) =>
  server.request(method, base + path, { token: tokenFor('thao'), body });
function ok(res, status = 200) {
  assert.equal(res.status, status, res.text);
  return res.body;
}
function error(res, status, code) {
  assert.equal(res.status, status, res.text);
  assert.equal(res.body.error.code, code);
  assert.match(res.body.error.message, /\S/);
  return res.body.error;
}
function fieldError(res, field) {
  const problem = error(res, 400, 'VALIDATION_FAILED');
  assert.match(problem.details.fields[field], /\S/, field);
  return problem.details.fields[field];
}

const endpoints = [
  ['create', 'POST', '', creation, 201],
  ['list', 'GET', ''],
  ['detail', 'GET', '/GS-1024'],
  ['schedule', 'PATCH', '/GS-1024/schedule', { items }],
  ['cancel', 'POST', '/GS-1024/cancel'],
  ['final-link', 'PUT', '/GS-1022/final-link', finalLink],
];

for (const [name, method, path, body, status] of endpoints) {
  test(`${name} rejects missing or invalid tokens and all non-admin accounts`, async () => {
    const before = method === 'GET' ? null : await admin('GET', '');
    for (const caller of [null, 'invalid', 'linh', 'customer2', 'mai', 'staff3', 'superadmin']) {
      const unauthenticated = !caller || caller === 'invalid';
      const token = unauthenticated ? caller : tokenFor(caller);
      const res = await server.request(method, base + path, { token, body });
      error(res, unauthenticated ? 401 : 403, unauthenticated ? 'UNAUTHENTICATED' : 'FORBIDDEN');
      if (before) assert.deepEqual(ok(await admin('GET', '')), ok(before));
    }
    ok(await admin(method, path, body), status);
  });
  test(`${name} rejects an unknown query field`, async () => {
    fieldError(await admin(method, path + '?unexpected=1', body), 'unexpected');
  });
  if (path) {
    test(`${name} distinguishes a malformed code from an unknown booking`, async () => {
      const url = (code) => path.replace(/GS-\d+/, code);
      error(await admin(method, url('invalid'), body), 400, 'VALIDATION_FAILED');
      error(await admin(method, url('GS-9999'), body), 404, 'NOT_FOUND');
      ok(await admin(method, path, body));
    });
  }
}

test('create returns the accepted Premium snapshot, stores assignments and defers jobs', async () => {
  const booking = ok(await admin('POST', '', creation), 201).booking;
  assert.match(booking.code, /^GS-\d{4,}$/);
  assert.deepEqual(booking, {
    code: booking.code,
    conversationId: creation.conversationId,
    customerId: 'u-hoa',
    customerName: 'Hoa',
    createdBy: 'u-thao',
    status: 'Chờ cọc 30%',
    shootType: 'Tốt nghiệp cá nhân',
    packageId: 'pkg-tot-nghiep-premium',
    package: 'Gói Tốt nghiệp Premium',
    price: 1800000,
    deposit: 540000,
    remaining: 1260000,
    editedPhotos: 30,
    makeupRequired: true,
    extras: ['Trang điểm'],
    assignments,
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
    resourceDetails: [
      { id: 'staff:mai', name: 'Mai' },
      { id: 'staff:tuan', name: 'Tuấn' },
      { id: 'room:phong-b', name: 'Phòng B' },
    ],
    progress: { shootStatus: null, editStatus: null, previewsUploaded: null, editing: null },
    payments: [],
    finalFileUrl: null,
  });
  assert.deepEqual(ok(await admin('GET', '/' + booking.code)).booking, booking);
  assert.equal(
    (await db.query('SELECT 1 FROM jobs WHERE booking_code = $1', [booking.code])).rowCount,
    0,
  );
  const chosen = await db.query(
    'SELECT job_type, user_id FROM booking_assignments WHERE booking_code = $1',
    [booking.code],
  );
  assert.deepEqual(
    Object.fromEntries(chosen.rows.map((row) => [row.job_type, row.user_id])),
    assignments,
  );
});

test('create copies the agreed class total, headcount and shoot-only assignments', async () => {
  const id = 'conv-customer2-question';
  const proposal = {
    packageId: 'pkg-ky-yeu',
    headcount: 30,
    items: [{ ...items[1], label: 'Chụp ảnh', end: on25('18:00') }],
  };
  await proposeTime({ db, user: { id: 'u-thao' }, now: server.app.locals.now }, id, proposal);
  await setConversationState(db, id, 'Đã chốt lịch');
  const extraMakeup = await admin('POST', '', { conversationId: id, assignments });
  assert.equal(fieldError(extraMakeup, 'assignments.makeup'), 'Booking này không có trang điểm.');
  // A later catalogue price change must leave the accepted total intact.
  await db.query("UPDATE packages SET price = 400000 WHERE id = 'pkg-ky-yeu'");
  const chosen = { shoot: 'u-tuan', edit: 'u-tuan' };
  const booking = ok(
    await admin('POST', '', { conversationId: id, assignments: chosen }),
    201,
  ).booking;
  assert.deepEqual(
    [
      booking.headcount,
      booking.price,
      booking.deposit,
      booking.remaining,
      booking.editedPhotos,
      booking.makeupRequired,
    ],
    [30, 10500000, 3150000, 7350000, 60, false],
  );
  assert.deepEqual(booking.assignments, chosen);
  assert.deepEqual(booking.items, proposal.items);
});

for (const [description, changes, field] of [
  ['missing conversation', { conversationId: undefined }, 'conversationId'],
  ['blank conversation', { conversationId: '' }, 'conversationId'],
  ['overlong conversation', { conversationId: 'a'.repeat(101) }, 'conversationId'],
  ['missing assignments', { assignments: undefined }, 'assignments'],
  ...['makeup', 'shoot', 'edit'].map((key) => [
    `missing ${key}`,
    { assignments: { ...assignments, [key]: undefined } },
    'assignments.' + key,
  ]),
  [
    'pending proposal without editor',
    { conversationId: 'conv-linh-pending', assignments: { ...assignments, edit: undefined } },
    'assignments.edit',
  ],
  ['ineligible shooter', { assignments: { ...assignments, shoot: 'u-mai' } }, 'assignments.shoot'],
  [
    'unexpected assignment',
    { assignments: { ...assignments, assistant: 'u-mai' } },
    'assignments.assistant',
  ],
  ...['price', 'status', 'editedPhotos', 'makeupRequired', 'headcount', 'extras', 'unexpected'].map(
    (key) => [key, { [key]: 1 }, key],
  ),
]) {
  test(`create validates ${description}`, async () => {
    const message = fieldError(await admin('POST', '', { ...creation, ...changes }), field);
    if (field === 'assignments.edit') assert.equal(message, 'Chọn người chỉnh ảnh.');
  });
}

test('create distinguishes unknown conversations and staff from a valid creation', async () => {
  error(await admin('POST', '', { ...creation, conversationId: 'conv-missing' }), 404, 'NOT_FOUND');
  error(
    await admin('POST', '', { ...creation, assignments: { ...assignments, edit: 'u-missing' } }),
    404,
    'NOT_FOUND',
  );
  ok(await admin('POST', '', creation), 201);
});

test('create checks accepted times against current opening hours and resource holds', async () => {
  const id = 'conv-linh-pending';
  await setConversationState(db, id, 'Đã chốt lịch');
  await setBookingState(db, 'GS-1024', 'Đã đặt lịch');
  const clash = error(
    await admin('POST', '', { ...creation, conversationId: id }),
    409,
    'SLOT_CLASH',
  );
  assert.match(clash.message, /Mai.*13:00.*14:00/);
  await setBookingState(db, 'GS-1024', 'Đã hủy');
  await db.query(
    "UPDATE settings SET opening_hours = jsonb_set(opening_hours, '{weekend,open}', to_jsonb('14:00'::text))",
  );
  const hours = error(
    await admin('POST', '', { ...creation, conversationId: id }),
    409,
    'INVALID_STATUS',
  );
  assert.match(hours.message, /13:00.*14:00/);
  assert.match(hours.message, /14:00.*20:00/);
  assert.equal(
    (await db.query('SELECT 1 FROM bookings WHERE conversation_id = $1', [id])).rowCount,
    0,
  );
  ok(await admin('POST', '', creation), 201);
});

test('list returns the six seeded bookings in descending order with full detail', async () => {
  const { bookings } = ok(await admin('GET', ''));
  assert.deepEqual(
    bookings.map((b) => b.code),
    ['GS-1024', 'GS-1023', 'GS-1022', 'GS-1021', 'GS-1020', 'GS-1019'],
  );
  for (const booking of bookings)
    assert.deepEqual(ok(await admin('GET', '/' + booking.code)).booking, booking);
});

test('detail returns ordered payments, resource names and actual job and photo progress', async () => {
  const b = ok(await admin('GET', '/GS-1022')).booking;
  assert.equal(b.status, 'Đã đặt lịch');
  assert.deepEqual(
    b.payments.map((p) => [p.bookingCode, p.id, p.type, p.amount, p.status]),
    [
      [b.code, 'pay-9001', 'deposit', 540000, 'Đã thanh toán'],
      [b.code, 'pay-9002', 'remaining', 1260000, 'Đã thanh toán'],
    ],
  );
  for (const p of b.payments) {
    assert.equal(Date.parse(p.expiresAt) - Date.parse(p.createdAt), 900000);
    assert.ok(Number.isFinite(Date.parse(p.settledAt)));
  }
  assert.deepEqual(
    b.resourceDetails.map((r) => [r.id, r.name]),
    [
      ['staff:mai', 'Mai'],
      ['staff:tuan', 'Tuấn'],
      ['room:phong-b', 'Phòng B'],
    ],
  );
  assert.deepEqual(
    [b.progress.shootStatus, b.progress.editStatus, b.progress.previewsUploaded],
    ['Hoàn thành', 'Hoàn thành', true],
  );
  // The saved selection and its photos marked done, as the customer and the editor see them.
  assert.deepEqual(b.progress.editing, { done: 2, total: 2 });
  const historical = ok(await admin('GET', '/GS-1020')).booking;
  assert.equal(historical.progress.editing, null); // previews, but no saved selection yet
  assert.equal(historical.progress.previewsUploaded, true);
  assert.equal(historical.editedPhotos, 10);
});

test('V6 Admin detail and list count the edited photos the customer sees', async () => {
  // Setup: a saved choice of three GS-1020 photos, two of them marked done by SQL (the staff
  // editing flow has its own tests in staff-jobs.test.js).
  await saveSelectionRows(
    db,
    'GS-1020',
    [1, 2, 3].map((n) => photoIdOf('GS-1020', n)),
  );
  await db.query(
    "UPDATE selection_photos SET edit_status = 'Đã xong' WHERE booking_code = 'GS-1020' AND position < 2",
  );
  const customer = await server.request('GET', '/api/bookings/GS-1020', {
    token: tokenFor('linh'),
  });
  assert.equal(customer.status, 200, customer.text);
  assert.deepEqual(customer.body.booking.progress.editing, { done: 2, total: 3 });
  assert.deepEqual(ok(await admin('GET', '/GS-1020')).booking.progress.editing, {
    done: 2,
    total: 3,
  });
  const listed = ok(await admin('GET', '')).bookings.find((b) => b.code === 'GS-1020');
  assert.deepEqual(listed.progress.editing, { done: 2, total: 3 });
});

for (const [description, body, field] of [
  ['missing items', {}, 'items'],
  ['milestone count', { items: items.slice(1) }],
  [
    'changed resources',
    { items: [{ ...items[0], resources: ['staff:tuan'] }, items[1]] },
    'items[0].resources',
  ],
  ['invalid start', { items: [{ ...items[0], start: '13:00' }, items[1]] }, 'items[0].start'],
  ['invalid end', { items: [{ ...items[0], end: items[0].start }, items[1]] }, 'items[0].end'],
  ['changed duration', { items: [{ ...items[0], end: on25('13:30') }, items[1]] }],
  [
    'unexpected milestone field',
    { items: [{ ...items[0], label: 'Khác' }, items[1]] },
    'items[0].label',
  ],
  ['locked package', { items, packageId: 'pkg-ky-yeu' }, 'packageId'],
  ['unknown field', { items, more: true }, 'more'],
]) {
  test(`schedule validates ${description}`, async () => {
    const res = await admin('PATCH', '/GS-1024/schedule', body);
    if (field) fieldError(res, field);
    else error(res, 400, 'VALIDATION_FAILED');
  });
}

test('cancel rejects unexpected body fields and accepts a bodyless request', async () => {
  fieldError(await admin('POST', '/GS-1024/cancel', { reason: 'test' }), 'reason');
  assert.equal(ok(await admin('POST', '/GS-1024/cancel')).booking.status, 'Đã hủy');
});

test('final-link stores and replaces an HTTPS link until receipt', async () => {
  for (const url of [finalLink.finalFileUrl, finalLink.finalFileUrl + '/v2']) {
    const booking = ok(await admin('PUT', '/GS-1022/final-link', { finalFileUrl: url })).booking;
    assert.equal(booking.finalFileUrl, url);
    assert.equal(booking.status, 'Đã đặt lịch');
    assert.equal(ok(await admin('GET', '/GS-1022')).booking.finalFileUrl, url);
  }
  await setBookingState(db, 'GS-1022', 'Hoàn thành');
  error(await admin('PUT', '/GS-1022/final-link', finalLink), 409, 'INVALID_STATUS');
});

for (const [description, body, field] of [
  ['missing URL', {}, 'finalFileUrl'],
  ['HTTP URL', { finalFileUrl: 'http://files.example.org/a' }, 'finalFileUrl'],
  ['relative URL', { finalFileUrl: '/images' }, 'finalFileUrl'],
  ['upper-case scheme', { finalFileUrl: 'HTTPS://files.example.org/x' }, 'finalFileUrl'],
  ['mixed-case scheme', { finalFileUrl: 'Https://files.example.org/x' }, 'finalFileUrl'],
  ['missing host', { finalFileUrl: 'https://' }, 'finalFileUrl'],
  ['overlong URL', { finalFileUrl: 'https://example.org/' + 'a'.repeat(2048) }, 'finalFileUrl'],
  ['unknown field', { ...finalLink, publish: true }, 'publish'],
]) {
  test(`final-link validates ${description}`, async () => {
    fieldError(await admin('PUT', '/GS-1022/final-link', body), field);
  });
}
for (const missing of ['deposit', 'remaining', 'finished edit', 'booked status']) {
  test(`final-link requires ${missing}`, async () => {
    if (missing === 'finished edit')
      await db.query(
        "UPDATE jobs SET status = 'Đang làm' WHERE booking_code = 'GS-1022' AND type = 'edit'",
      );
    else if (missing === 'booked status') await setBookingState(db, 'GS-1022', 'Đã hủy');
    else
      await db.query(
        "UPDATE payments SET status = 'Thất bại' WHERE booking_code = 'GS-1022' AND type = $1",
        [missing],
      );
    error(await admin('PUT', '/GS-1022/final-link', finalLink), 409, 'INVALID_STATUS');
    assert.equal(ok(await admin('GET', '/GS-1022')).booking.finalFileUrl, null);
  });
}
test('create rejects malformed JSON and accepts the valid payload', async () => {
  const res = await server.request('POST', base, {
    token: tokenFor('thao'),
    headers: { 'Content-Type': 'application/json' },
    rawBody: '{',
  });
  error(res, 400, 'VALIDATION_FAILED');
  ok(await admin('POST', '', creation), 201);
});

test('list returns an empty array when there are no bookings', async () => {
  await db.query('TRUNCATE bookings CASCADE');
  assert.deepEqual(ok(await admin('GET', '')).bookings, []);
});
test('detail exposes an editor handoff to the admin without publishing it', async () => {
  await db.query(
    "INSERT INTO editing_records (booking_code,handoff_url,handoff_at,handoff_by) VALUES ('GS-1022',$1,$2,'u-tuan')",
    [finalLink.finalFileUrl, on25('13:00')],
  );
  const booking = ok(await admin('GET', '/GS-1022')).booking;
  assert.deepEqual(booking.editingHandoff, {
    url: finalLink.finalFileUrl,
    at: on25('13:00'),
    by: 'u-tuan',
  });
  assert.equal(booking.finalFileUrl, null);
});
