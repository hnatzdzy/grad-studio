import { after, before, beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import pg from 'pg';
import { seed } from '../db/seed/index.js';
import { answerProposal } from '../src/services/conversation-core.js';
import { seededTestDb, setConversationState, startTestServer, tokenFor } from './helpers/index.js';

const base = '/api/admin/conversations';
const booked = 'conv-linh-1024';
const pending = 'conv-linh-pending';
const accepted = 'conv-offer-accepted';
const first = 'conv-first-reply';
const declined = 'conv-reschedule-offer';
const premium = 'pkg-tot-nghiep-premium';
const classPackage = 'pkg-ky-yeu';
const cv = 'pkg-chan-dung-cv';
const reply = { text: 'Studio sẽ kiểm tra lịch cho bạn.' };
const resources = [
  { id: 'staff:mai', name: 'Mai' },
  { id: 'staff:tuan', name: 'Tuấn' },
  { id: 'room:phong-b', name: 'Phòng B' },
];
const at = (day, time) => `2026-10-${day}T${time}:00+07:00`;
function schedule(day = 26, makeupStart = '13:00', shootStart = '14:00', end = '16:00') {
  return [
    {
      label: 'Trang điểm',
      resources: ['staff:mai'],
      start: at(day, makeupStart),
      end: at(day, shootStart),
    },
    {
      label: 'Chụp ảnh',
      resources: ['staff:tuan', 'room:phong-b'],
      start: at(day, shootStart),
      end: at(day, end),
    },
  ];
}
const offer = { packageId: premium, items: schedule() };
const operations = [
  ['list', 'GET', '', undefined],
  ['detail', 'GET', '/' + pending, undefined],
  ['reply', 'POST', '/' + pending + '/messages', reply],
  ['proposal', 'POST', '/' + pending + '/proposals', offer],
];

let db;
let server;
before(async () => {
  db = await seededTestDb();
  server = await startTestServer({ db, now: () => new Date('2026-10-23T14:00:00+07:00') });
});
beforeEach(() => seed(db));
after(async () => {
  await server?.close();
  await db?.end();
});

function admin(method, path, body) {
  return server.request(method, base + path, { token: tokenFor('thao'), body });
}
function detail(id) {
  return admin('GET', '/' + id);
}
function write(id, resource, body) {
  return admin('POST', '/' + id + '/' + resource, body);
}
function thread(res, status = 200) {
  assert.equal(res.status, status, res.text);
  assert.ok(res.body.conversation);
  return res.body.conversation;
}
function error(res, status, code, message) {
  assert.equal(res.status, status, res.text);
  assert.equal(res.body.error.code, code);
  assert.ok(res.body.error.message?.trim());
  if (message) assert.equal(res.body.error.message, message);
  return res.body.error;
}
function validationFailed(res) {
  assert.equal(res.status, 400, res.text);
  assert.equal(res.body.error.code, 'VALIDATION_FAILED');
}
function invalid(res, field, message) {
  const { details } = error(res, 400, 'VALIDATION_FAILED', 'Dữ liệu chưa hợp lệ.');
  assert.ok(details.fields[field]?.trim(), `Expected a message for ${field}: ${res.text}`);
  if (message) assert.equal(details.fields[field], message);
}
async function unchanged(id, beforeWrite) {
  assert.deepEqual(thread(await detail(id)), thread(beforeWrite));
}
async function created(id, resource, body, previous) {
  const next = thread(await write(id, resource, body), 201);
  assert.equal(next.conversationId, id);
  assert.deepEqual(next.messages.slice(0, -1), previous.messages);
  const last = next.messages.at(-1);
  assert.ok(
    last.messageId?.trim() && !previous.messages.some((m) => m.messageId === last.messageId),
  );
  assert.match(last.sentAt, /T\d\d:\d\d(?::\d\d(?:\.\d+)?)?\+07:00$/);
  assert.equal(last.senderId, 'u-thao');
  assert.deepEqual(thread(await detail(id)), next);
  return next;
}
function snapshot(target, expected) {
  for (const [field, value] of Object.entries(expected))
    assert.deepEqual(target[field], value, field);
}

test('F4 lists every seeded summary in ascending ID order', async () => {
  const expectedIds = [
    'conv-customer2-question',
    'conv-first-reply',
    'conv-linh-1020',
    'conv-linh-1024',
    'conv-linh-pending',
    'conv-offer-accepted',
    'conv-phuc-1019',
    'conv-reschedule-offer',
    'conv-studio-1021',
    'conv-studio-1022',
    'conv-studio-1023',
  ];
  const res = await admin('GET', '');
  assert.equal(res.status, 200);
  const list = res.body.conversations;
  assert.deepEqual(
    list.map(({ conversationId }) => conversationId),
    expectedIds,
  );
  for (const summary of list) {
    const { messages, ...expected } = thread(await detail(summary.conversationId));
    assert.ok(Array.isArray(messages));
    assert.deepEqual(summary, expected);
  }
});

test('F4 returns an empty list when there are no conversations', async () => {
  await db.query('TRUNCATE conversations CASCADE');
  const res = await admin('GET', '');
  assert.equal(res.status, 200);
  assert.deepEqual(res.body, { conversations: [] });
});

test('F4 opens the selected thread with its booking, decision and ordered history', async () => {
  for (const [id, status, proposalStatus, bookingCode] of [
    [first, 'Chưa trả lời', null, null],
    [pending, 'Đang tư vấn', 'pending', null],
    [declined, 'Đang tư vấn', 'declined', null],
    [accepted, 'Đã chốt lịch', 'accepted', null],
    [booked, 'Đã chốt lịch', 'accepted', 'GS-1024'],
  ]) {
    const c = thread(await detail(id));
    snapshot(c, { conversationId: id, status, bookingCode });
    if (proposalStatus === null) assert.equal(c.currentProposal, null);
    else assert.equal(c.currentProposal.status, proposalStatus);
  }
  const c = thread(await detail(booked));
  snapshot(c, { customerId: 'u-linh', customerName: 'Nguyễn Thùy Linh' });
  const expected = {
    proposalId: 'prop-linh-afternoon',
    packageId: premium,
    package: 'Gói Tốt nghiệp Premium',
    price: 1800000,
    editedPhotos: 30,
    extras: ['Trang điểm'],
    makeupRequired: true,
    items: schedule(24),
    resourceDetails: resources,
  };
  snapshot(c.currentProposal, expected);
  assert.deepEqual(
    c.messages.map((m) => [m.messageId, m.kind, m.senderId]),
    [
      ['msg-linh-1024-1', 'bookingRequest', 'u-linh'],
      ['msg-linh-1024-2', 'proposal', 'u-thao'],
      ['msg-linh-1024-3', 'proposalAnswer', 'u-linh'],
    ],
  );
  assert.deepEqual(c.messages[0].request, {
    shootType: 'Tốt nghiệp cá nhân',
    preferredStart: at(24, '09:00'),
    extras: ['Trang điểm'],
    packageId: premium,
    package: 'Gói Tốt nghiệp Premium',
  });
  snapshot(c.messages[1], expected);
  snapshot(c.messages[2], { proposalId: expected.proposalId, decision: 'accepted' });
  for (const m of c.messages) {
    assert.ok(m.text?.trim());
    assert.match(m.sentAt, /\+07:00$/);
  }
});

test('F4 trims the first reply and preserves the proposal and booking on later replies', async () => {
  for (const [id, text] of [
    [first, 'a'],
    [pending, reply.text],
    [accepted, reply.text],
    [booked, 'a'.repeat(2000)],
  ]) {
    const previous = thread(await detail(id));
    const next = await created(id, 'messages', { text: '  ' + text + '  ' }, previous);
    snapshot(next, {
      status: id === first ? 'Đang tư vấn' : previous.status,
      currentProposal: previous.currentProposal,
      bookingCode: previous.bookingCode,
    });
    snapshot(next.messages.at(-1), { kind: 'text', text });
  }
});

test('F4 sends a first offer and replaces pending, declined and accepted offers without reserving the slot', async () => {
  for (const id of [first, pending, declined, accepted]) {
    const previous = thread(await detail(id));
    const next = await created(
      id,
      'proposals',
      { ...offer, items: [{ ...offer.items[0], label: '  Trang điểm  ' }, offer.items[1]] },
      previous,
    );
    const current = next.currentProposal;
    assert.ok(current.proposalId?.trim());
    assert.notEqual(current.proposalId, previous.currentProposal?.proposalId);
    snapshot(next, { status: 'Đang tư vấn', bookingCode: null });
    const expected = {
      proposalId: current.proposalId,
      packageId: premium,
      package: 'Gói Tốt nghiệp Premium',
      price: 1800000,
      editedPhotos: 30,
      makeupRequired: true,
      extras: id === first ? [] : ['Trang điểm'],
      items: offer.items,
      resourceDetails: resources,
    };
    snapshot(current, { ...expected, status: 'pending' });
    snapshot(next.messages.at(-1), { ...expected, kind: 'proposal' });
    assert.ok(next.messages.at(-1).text.trim());
  }
});

test('F4 only the replacement sent over HTTP can be accepted or declined', async () => {
  const previous = thread(await detail(pending));
  const next = await created(pending, 'proposals', offer, previous);
  // Exercise the customer decision in the shared core before the customer router is available.
  const ctx = { db, now: server.app.locals.now, user: { id: 'u-linh', role: 'customer' } };
  for (const decision of ['accepted', 'declined']) {
    await assert.rejects(
      answerProposal(ctx, pending, previous.currentProposal.proposalId, decision),
      {
        status: 409,
        code: 'INVALID_STATUS',
        message: 'Đề xuất này đã được thay bằng đề xuất mới.',
      },
    );
    assert.deepEqual(thread(await detail(pending)), next);
  }
  await answerProposal(ctx, pending, next.currentProposal.proposalId, 'accepted');
  const agreed = thread(await detail(pending));
  snapshot(agreed, { status: 'Đã chốt lịch', bookingCode: null });
  snapshot(agreed.currentProposal, {
    proposalId: next.currentProposal.proposalId,
    status: 'accepted',
  });
});

test('F4 snapshots class prices at both headcount limits and keeps historical prices and photo limits', async () => {
  let previous = thread(await detail(first));
  for (const headcount of [1, 100]) {
    const next = await created(
      first,
      'proposals',
      { packageId: classPackage, headcount, items: [offer.items[1]] },
      previous,
    );
    const expected = {
      packageId: classPackage,
      headcount,
      price: 350000 * headcount,
      editedPhotos: 60,
      extras: [],
      makeupRequired: false,
      resourceDetails: resources.slice(1),
    };
    snapshot(next.currentProposal, expected);
    snapshot(next.messages.at(-1), expected);
    previous = next;
  }
  await db.query(
    'UPDATE packages SET price = price + 1000, edited_photos = edited_photos + 1 WHERE id = $1',
    [classPackage],
  );
  assert.deepEqual(thread(await detail(first)), previous);
});

test('F4 snapshots selected makeup for a package that does not include it', async () => {
  const previous = thread(await detail(pending));
  const next = await created(pending, 'proposals', { ...offer, packageId: cv }, previous);
  for (const target of [next.currentProposal, next.messages.at(-1)])
    snapshot(target, {
      packageId: cv,
      makeupRequired: true,
      extras: ['Trang điểm'],
      price: 690000,
    });
});

test('F4 accepts same-day and past proposals within opening hours', async () => {
  for (const day of [23, 16]) {
    const previous = thread(await detail(first));
    await created(
      first,
      'proposals',
      {
        packageId: cv,
        items: [{ ...offer.items[1], start: at(day, '18:00'), end: at(day, '20:00') }],
      },
      previous,
    );
  }
});

for (const [name, method, path, body] of operations) {
  test(`F4 protects the ${name} endpoint and rejects business query fields`, async () => {
    const beforeWrite = await detail(pending);
    for (const token of [undefined, 'invalid-token']) {
      const res = await server.request(method, base + path, { token, body });
      error(res, 401, 'UNAUTHENTICATED', 'Bạn cần đăng nhập.');
    }
    for (const account of ['linh', 'staff3', 'superadmin', 'customer2']) {
      const res = await server.request(method, base + path, { token: tokenFor(account), body });
      error(res, 403, 'FORBIDDEN', 'Bạn không có quyền thực hiện thao tác này.');
      assert.doesNotMatch(res.text, /conv-linh|prop-linh|Nguyễn Thùy Linh/);
    }
    invalid(
      await admin(method, path + '?filter=x', body),
      'filter',
      'Trường này không được hỗ trợ.',
    );
    await unchanged(pending, beforeWrite);
    assert.equal(
      (await admin(method, path + '?mode=normal', body)).status,
      method === 'GET' ? 200 : 201,
    );
  });
}

test('F4 rejects bodies on both GET endpoints', async () => {
  // fetch and the shared request helper cannot send a GET with a body.
  for (const path of [base, base + '/' + pending]) {
    const payload = JSON.stringify({ text: 'Lịch chụp' });
    const response = await new Promise((resolve, reject) => {
      const req = http.request(
        server.url + path,
        {
          method: 'GET',
          headers: {
            Authorization: 'Bearer ' + tokenFor('thao'),
            'Content-Type': 'application/json',
            'Content-Length': Buffer.byteLength(payload),
          },
        },
        (res) => {
          let text = '';
          res.setEncoding('utf8');
          res.on('data', (chunk) => {
            text += chunk;
          });
          res.on('error', reject);
          res.on('end', () => resolve({ status: res.statusCode, text }));
        },
      );
      req.on('error', reject);
      req.end(payload);
    });
    validationFailed({ ...response, body: JSON.parse(response.text) });
    assert.equal((await server.request('GET', path, { token: tokenFor('thao') })).status, 200);
  }
});

for (const [name, method, path, body] of operations.slice(1)) {
  test(`F4 validates the conversation ID and returns 404 for an unknown thread on ${name}`, async () => {
    invalid(await admin(method, path.replace(pending, 'a'.repeat(101)), body), 'conversationId');
    const res = await admin(method, path.replace(pending, 'conv-absent'), body);
    error(res, 404, 'NOT_FOUND', 'Không tìm thấy hội thoại này.');
    assert.equal((await admin(method, path, body)).status, method === 'GET' ? 200 : 201);
  });
}

test('F4 rejects malformed JSON and non-object bodies on both writes', async () => {
  const beforeWrite = await detail(pending);
  for (const resource of ['messages', 'proposals']) {
    const path = '/' + pending + '/' + resource;
    const res = await server.request('POST', base + path, {
      token: tokenFor('thao'),
      rawBody: '{"',
      headers: { 'Content-Type': 'application/json' },
    });
    error(res, 400, 'VALIDATION_FAILED', 'Nội dung gửi lên không phải JSON hợp lệ.');
    for (const body of [undefined, []]) validationFailed(await admin('POST', path, body));
  }
  await unchanged(pending, beforeWrite);
});

test('F4 rejects invalid reply text and unexpected reply fields', async () => {
  const beforeWrite = await detail(first);
  for (const text of [undefined, null, 5, '   ', 'a'.repeat(2001)]) {
    invalid(await write(first, 'messages', { text }), 'text');
  }
  invalid(
    await write(first, 'messages', { ...reply, senderId: 'u-linh' }),
    'senderId',
    'Trường này không được hỗ trợ.',
  );
  await unchanged(first, beforeWrite);
});

const withItem = (changes) => ({
  ...offer,
  items: [{ ...offer.items[0], ...changes }, offer.items[1]],
});
const classOffer = { ...offer, packageId: classPackage };
const invalidOffers = [
  ['packageId', 'packageId', [undefined, null, 7].map((packageId) => ({ ...offer, packageId }))],
  [
    'item count',
    'items',
    [undefined, null, {}, [], Array(11).fill(offer.items[0])].map((items) => ({ ...offer, items })),
  ],
  [
    'milestone label',
    'items[0].label',
    [undefined, null, 7, '  ', 'a'.repeat(101)].map((label) => withItem({ label })),
  ],
  [
    'milestone resources',
    'items[0].resources',
    [
      undefined,
      [],
      {},
      ['mai'],
      ['staff:mai', 'staff:mai'],
      ['staff:a', 'staff:b', 'staff:c', 'staff:d', 'staff:e', 'room:f'],
    ].map((resources) => withItem({ resources })),
  ],
  [
    'milestone start',
    'items[0].start',
    [undefined, 'wrong', '2026-10-26T13:00:00Z'].map((start) => withItem({ start })),
  ],
  [
    'milestone end',
    'items[0].end',
    [undefined, 'wrong', '2026-10-26T14:00:00Z', at(26, '13:00'), at(26, '12:00')].map((end) =>
      withItem({ end }),
    ),
  ],
  ['milestone order', null, [{ ...offer, items: [...offer.items].reverse() }]],
  [
    'class headcount',
    'headcount',
    [undefined, null, '1', 0, 101, 1.5].map((headcount) => ({ ...classOffer, headcount })),
  ],
  ['fixed-price headcount', 'headcount', [null, 1].map((headcount) => ({ ...offer, headcount }))],
];
for (const [name, field, bodies] of invalidOffers) {
  test(`F4 rejects invalid ${name} without changing the offer`, async () => {
    const beforeWrite = await detail(accepted);
    for (const body of bodies) {
      const res = await write(accepted, 'proposals', body);
      if (field) invalid(res, field);
      else validationFailed(res);
    }
    await unchanged(accepted, beforeWrite);
  });
}

test('F4 rejects unexpected proposal and milestone fields including server-owned snapshots', async () => {
  const beforeWrite = await detail(accepted);
  for (const field of [
    'extra',
    'customerId',
    'proposalId',
    'price',
    'editedPhotos',
    'makeupRequired',
    'extras',
    'status',
    'package',
  ]) {
    invalid(
      await write(accepted, 'proposals', { ...offer, [field]: 1 }),
      field,
      'Trường này không được hỗ trợ.',
    );
  }
  invalid(
    await write(accepted, 'proposals', withItem({ extra: 1 })),
    'items[0].extra',
    'Trường này không được hỗ trợ.',
  );
  await unchanged(accepted, beforeWrite);
});

test('F4 returns 404 for an unknown catalogue package or schedule resource', async () => {
  const beforeWrite = await detail(accepted);
  error(
    await write(accepted, 'proposals', { ...offer, packageId: 'pkg-absent' }),
    404,
    'NOT_FOUND',
    'Không tìm thấy gói chụp này.',
  );
  const items = [offer.items[0], { ...offer.items[1], resources: ['staff:tuan', 'room:absent'] }];
  error(
    await write(accepted, 'proposals', { ...offer, items }),
    404,
    'NOT_FOUND',
    'Không tìm thấy người hoặc phòng này.',
  );
  await unchanged(accepted, beforeWrite);
});

test('F4 validates makeup staffing before opening hours or clashes', async () => {
  const early = schedule(26, '05:00', '06:00', '08:00');
  for (const [id, body, message] of [
    [
      first,
      { packageId: cv, items: early },
      'Booking này không có trang điểm, không thêm nhân sự trang điểm.',
    ],
    [first, { packageId: premium, items: [early[1]] }, 'Thêm mốc trang điểm và nhân sự phù hợp.'],
    [accepted, { packageId: cv, items: [early[1]] }, 'Thêm mốc trang điểm và nhân sự phù hợp.'],
  ]) {
    const beforeWrite = await detail(id);
    invalid(await write(id, 'proposals', body), 'items', message);
    await unchanged(id, beforeWrite);
  }
});

test('F4 refuses a booked proposal and both writes on a completed thread', async () => {
  const beforeWrite = await detail(booked);
  error(await write(booked, 'proposals', offer), 409, 'INVALID_STATUS');
  await unchanged(booked, beforeWrite);
  await setConversationState(db, accepted, 'Hoàn thành');
  const completed = await detail(accepted);
  for (const [resource, body] of [
    ['messages', reply],
    ['proposals', offer],
  ]) {
    error(await write(accepted, resource, body), 409, 'INVALID_STATUS');
    await unchanged(accepted, completed);
  }
});

test('F4 preserves agreement when a proposal falls outside current weekday or weekend hours', async () => {
  const beforeWrite = await detail(accepted);
  const early = await write(accepted, 'proposals', {
    ...offer,
    items: schedule(26, '05:00', '06:00', '08:00'),
  });
  error(
    early,
    409,
    'INVALID_STATUS',
    'Lịch 05:00–06:00 ngày 26/10/2026 nằm ngoài giờ mở cửa 08:00–20:00.',
  );
  await unchanged(accepted, beforeWrite);
  await db.query(
    "UPDATE settings SET opening_hours = jsonb_set(opening_hours, '{weekend,close}', to_jsonb($1::text)) WHERE id = 1",
    ['15:00'],
  );
  const late = await write(accepted, 'proposals', { ...offer, items: schedule(24) });
  error(
    late,
    409,
    'INVALID_STATUS',
    'Lịch 14:00–16:00 ngày 24/10/2026 nằm ngoài giờ mở cửa 07:30–15:00.',
  );
  await unchanged(accepted, beforeWrite);
});

test('F4 reports the first schedule clash and preserves the accepted proposal', async () => {
  const beforeWrite = await detail(accepted);
  const res = await write(accepted, 'proposals', {
    ...offer,
    items: schedule(24, '08:00', '09:00', '11:00'),
  });
  const failure = error(res, 409, 'SLOT_CLASH', 'Mai bận 08:00–12:00 ngày 24/10/2026.');
  snapshot(failure.details, {
    resource: 'staff:mai',
    busyFrom: at(24, '08:00'),
    busyTo: at(24, '12:00'),
  });
  await unchanged(accepted, beforeWrite);
});

test('F4 returns a safe 500 on a database failure for each endpoint', async () => {
  const beforeWrite = await detail(pending);
  const unavailable = new pg.Pool(db.options);
  await unavailable.end();
  server.app.locals.db = unavailable;
  try {
    for (const [, method, path, body] of operations) {
      const res = await admin(method, path, body);
      error(res, 500, 'INTERNAL', 'Có lỗi xảy ra, vui lòng thử lại.');
    }
  } finally {
    server.app.locals.db = db;
  }
  await unchanged(pending, beforeWrite);
});

test('F4 resolves distinct resource names in first-use order and keeps unlabelled legacy resources', async () => {
  const items = [
    offer.items[0],
    { ...offer.items[1], resources: ['staff:tuan', 'staff:mai', 'room:old'] },
  ];
  await db.query('UPDATE proposals SET items=$1 WHERE id=$2', [
    JSON.stringify(items),
    'prop-linh-pending',
  ]);
  const c = thread(await detail(pending));
  const list = await admin('GET', '');
  assert.equal(list.status, 200);
  for (const target of [
    c.currentProposal,
    c.messages.at(-1),
    list.body.conversations.find((s) => s.conversationId === pending).currentProposal,
  ]) {
    assert.deepEqual(target.resourceDetails, [
      resources[0],
      resources[1],
      { id: 'room:old', name: null },
    ]);
  }
});

test('S4 customer2 cannot read Linh through the admin list, detail or either write response', async () => {
  const beforeWrite = await detail(pending);
  for (const [, method, path, body] of operations) {
    const res = await server.request(method, base + path, { token: tokenFor('customer2'), body });
    error(res, 403, 'FORBIDDEN', 'Bạn không có quyền thực hiện thao tác này.');
    assert.doesNotMatch(res.text, /conv-linh|prop-linh|Nguyễn Thùy Linh/);
  }
  await unchanged(pending, beforeWrite);
});
