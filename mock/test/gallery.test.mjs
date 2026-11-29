// gallery.md over HTTP: GET …/gallery, PUT …/selection, POST …/receive, and the preview bytes
// the gallery points to. Every test starts its own mock from the shared seed; payment IDs and
// saved times are read from the answers.
//
// Fixtures live in the mock's own memory only; mock/data/*.json is never touched and no HTTP
// route exists for them. A test may pass `setup` (run after mock/data is parsed, before the
// loader and the server start) and `afterStore` (run once the preview store is loaded), and
// may send control lines on stdin: `limit` sets or removes a booking's `editedPhotos`,
// `catalogueLimit` sets a catalogue package's `editedPhotos`. None of these is a customer action.
//
// The chain from a choice saved over HTTP to the remaining payment, its lock and Nhận ảnh uses
// Vy's readyForRemaining, which reads the saved choice since #29 (merged here in 442a640). History:
// before that merge these four tests were named "needs #29" and failed (107 of 111 on
// 29/11/2026, see AI-LOG); they were not changed to pass on the old flag `photosChosen`.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import fs from 'node:fs';
import readline from 'node:readline';
import { describe, test } from 'node:test';

const href = (file) => new URL(file, import.meta.url).href;
const seedBytes = (photoId) =>
  fs.readFileSync(new URL(`../data/previews/${photoId}.jpg`, import.meta.url));
const ids1020 = (from, to) =>
  Array.from(
    { length: to - from + 1 },
    (_, n) => `ph-GS-1020-${String(from + n).padStart(3, '0')}`,
  );
const assignments = { makeup: 'u-mai', shoot: 'u-tuan', edit: 'u-tuan' };

const FORBIDDEN = 'Bạn không có quyền thực hiện thao tác này.';
const INTERNAL = 'Có lỗi xảy ra, vui lòng thử lại.';
const SELECT_STATUS = 'Chỉ chọn ảnh khi booking đang ở trạng thái Đã đặt lịch.';
const SELECT_LOCKED = 'Bạn đã thanh toán 70%, danh sách ảnh đã khóa.';
const NO_CHOICE = 'Hãy lưu danh sách ảnh chọn trước khi thanh toán 70%.';
const PAY_FIRST = 'Bạn cần thanh toán 70% trước khi nhận ảnh.';
const NO_LINK = 'Studio chưa gửi link ảnh cuối.';
const RECEIVED = 'Bạn đã nhận ảnh cho booking này.';
const CANNOT_RECEIVE = 'Booking này không thể nhận ảnh.';
const NOT_YOURS = 'Ảnh này không thuộc booking của bạn.';
const GALLERY_KEYS = [
  'bookingCode',
  'bookingStatus',
  'packageId',
  'package',
  'photoLimit',
  'previews',
  'selection',
  'shootStatus',
  'editStatus',
  'remaining',
  'remainingPayments',
  'canPayRemaining',
  'payRemainingNotice',
  'finalFileUrl',
  'canReceive',
  'receiveNotice',
];

// GS-1022 belongs to An, who has no account. Tests that need a paid, locked booking of Linh give
// GS-1022 to Linh in memory, before the loader builds the bookings from the conversations.
const GS1022_TO_LINH =
  "data.conversations.find((c) => c.conversationId === 'conv-studio-1022').customerId = 'u-linh';";

async function startMock(t, { setup = '', afterStore = '' } = {}) {
  const script = [
    `const { data } = await import(${JSON.stringify(href('../schedule.mjs'))});`,
    'const seedOf = (code) => data.bookings.bookings.find((b) => b.code === code);',
    setup,
    `const store = await import(${JSON.stringify(href('../previews.mjs'))});`,
    afterStore,
    `const readline = await import('node:readline');`,
    "readline.createInterface({ input: process.stdin }).on('line', (line) => {",
    '  const { id, cmd, code, value } = JSON.parse(line);',
    '  const booking = data.bookings.bookings.find((b) => b.code === code);',
    "  if (cmd === 'limit' && value === null) delete booking.editedPhotos;",
    "  else if (cmd === 'limit') booking.editedPhotos = value;",
    "  if (cmd === 'catalogueLimit')",
    '    data.studio.packages.find((p) => p.packageId === code).editedPhotos = value;',
    '  process.stdout.write(`harness-ack ${id}\\n`);',
    '});',
    `await import(${JSON.stringify(href('../server.mjs'))});`,
  ].join('\n');
  const server = spawn(process.execPath, ['--input-type=module', '--eval', script], {
    env: { ...process.env, PORT: '0', MOCK_MODE: 'normal' },
    stdio: ['pipe', 'pipe', 'inherit'],
  });
  const exited = once(server, 'exit');
  t.after(async () => {
    if (server.exitCode === null) server.kill();
    await exited;
  });
  const lines = readline.createInterface({ input: server.stdout });
  const acks = new Map();
  let started;
  const ready = new Promise((resolve) => (started = resolve));
  lines.on('line', (line) => {
    const url = /http:\/\/localhost:\d+/.exec(line);
    if (url) started(url[0]);
    const ack = /^harness-ack (\d+)$/.exec(line);
    if (ack) acks.get(Number(ack[1]))?.();
  });
  const origin = await Promise.race([
    ready,
    exited.then(() => {
      throw Error('Mock stopped before startup');
    }),
  ]);
  let nextAck = 1;
  function control(cmd, fields = {}) {
    const id = nextAck++;
    const done = new Promise((resolve) => acks.set(id, resolve));
    server.stdin.write(JSON.stringify({ id, cmd, ...fields }) + '\n');
    return done;
  }

  // The mock's token is `token-<user id>` (auth.md), so it needs no sign-in.
  async function send(method, path, { as = 'u-linh', body, raw } = {}) {
    const headers = {};
    if (as) headers.Authorization = 'Bearer token-' + as;
    if (body !== undefined || raw !== undefined) headers['Content-Type'] = 'application/json';
    const response = await fetch(origin + '/api' + path, {
      method,
      headers,
      body: raw ?? (body === undefined ? undefined : JSON.stringify(body)),
    });
    const bytes = Buffer.from(await response.arrayBuffer());
    const isJson = (response.headers.get('content-type') || '').startsWith('application/json');
    return {
      status: response.status,
      headers: response.headers,
      bytes,
      json: isJson ? JSON.parse(bytes.toString('utf8')) : null,
    };
  }
  async function call(method, path, options = {}, expected = 200) {
    const answer = await send(method, path, options);
    assert.equal(
      answer.status,
      expected,
      `${method} ${path} ${answer.bytes.toString().slice(0, 300)}`,
    );
    return answer.json;
  }
  const api = {
    origin,
    control,
    send,
    call,
    gallery: async (code = 'GS-1020', query = '') =>
      (await call('GET', `/bookings/${code}/gallery${query}`)).gallery,
    select: (code, photoIds, query = '') =>
      send('PUT', `/bookings/${code}/selection${query}`, { body: { photoIds } }),
    receive: (code, query = '') => send('POST', `/bookings/${code}/receive${query}`),
    // A preview upload by Tuấn to a shoot job (staff-jobs.md), as the staff screen sends it.
    async upload(jobId, bytes, filename) {
      const form = new FormData();
      form.append('photo', new Blob([bytes], { type: 'image/jpeg' }), filename);
      const response = await fetch(`${origin}/api/staff/jobs/${jobId}/photos`, {
        method: 'POST',
        headers: { Authorization: 'Bearer token-u-tuan' },
        body: form,
      });
      return response.status;
    },
    // The edit job's view of the same choice record (staff-jobs.md).
    editSelection: async (code = 'GS-1020') =>
      (await call('GET', `/staff/jobs/job-${code}-edit`, { as: 'u-tuan' })).job.selection,
    booking: async (code) =>
      (await call('GET', '/admin/bookings/' + code, { as: 'u-thao' })).booking,
    conversation: async (id) =>
      (await call('GET', '/admin/conversations/' + id, { as: 'u-thao' })).conversation,
    pay: (code) => send('POST', '/payments', { body: { bookingCode: code, type: 'remaining' } }),
    settle: (payment, outcome) =>
      send('POST', `/payments/${payment.id}/result`, { body: { outcome } }),
    // GS-1024 created from conv-linh-1024 and confirmed by a successful deposit (Premium, 30).
    async confirmGS1024() {
      const { booking } = await call(
        'POST',
        '/admin/bookings',
        { as: 'u-thao', body: { conversationId: 'conv-linh-1024', assignments } },
        201,
      );
      assert.equal(booking.code, 'GS-1024');
      const deposit = await call(
        'POST',
        '/payments',
        { body: { bookingCode: 'GS-1024', type: 'deposit' } },
        201,
      );
      await call('POST', `/payments/${deposit.payment.id}/result`, {
        body: { outcome: 'success' },
      });
    },
  };
  return api;
}

const errorOf = (answer) => answer.json?.error;
function assertError(answer, status, code, message) {
  assert.equal(answer.status, status, answer.bytes.toString().slice(0, 300));
  if (code) assert.equal(errorOf(answer).code, code);
  if (message) assert.equal(errorOf(answer).message, message);
}
const NONE = { photoIds: [], savedAt: null, locked: false };

describe('gallery: reading and access', () => {
  test('GS-1020: every field, the 12 seeded previews and their real bytes', async (t) => {
    const api = await startMock(t);
    const g = await api.gallery();
    assert.deepEqual(Object.keys(g), GALLERY_KEYS);
    assert.deepEqual(
      { ...g, previews: undefined },
      {
        bookingCode: 'GS-1020',
        bookingStatus: 'Đã đặt lịch',
        packageId: 'pkg-chan-dung-cv',
        package: 'Chân dung CV',
        photoLimit: 10,
        previews: undefined,
        selection: NONE,
        shootStatus: 'Hoàn thành',
        editStatus: 'Chưa bắt đầu',
        remaining: 483000,
        remainingPayments: [],
        canPayRemaining: false,
        payRemainingNotice: NO_CHOICE,
        finalFileUrl: null,
        canReceive: false,
        receiveNotice: PAY_FIRST,
      },
    );
    assert.deepEqual(
      g.previews.map((p) => p.photoId),
      ids1020(1, 12),
    );
    assert.deepEqual(g.previews[0], {
      photoId: 'ph-GS-1020-001',
      bookingCode: 'GS-1020',
      url: '/api/previews/ph-GS-1020-001',
      alt: 'Ảnh xem trước 001 của booking GS-1020',
      uploadedAt: '2026-10-17T15:00:00+07:00',
    });
    for (const preview of g.previews) {
      const photo = await api.send('GET', preview.url.slice('/api'.length));
      assert.equal(photo.status, 200, preview.photoId);
      assert.equal(photo.headers.get('content-type'), 'image/jpeg');
      assert.equal(photo.headers.get('cache-control'), 'private, no-store');
      assert.ok(photo.bytes.equals(seedBytes(preview.photoId)), `${preview.photoId} bytes`);
    }
    // The photo rights of gallery.md: Mai only did the make-up, Thảo is Admin.
    assert.equal((await api.send('GET', '/previews/ph-GS-1020-001', { as: 'u-mai' })).status, 404);
    assert.equal((await api.send('GET', '/previews/ph-GS-1020-001', { as: 'u-thao' })).status, 403);
    assert.equal((await api.send('GET', '/previews/ph-GS-1020-001', { as: null })).status, 401);
  });

  test('token, role, code, query, owner and existence, on all three endpoints', async (t) => {
    const api = await startMock(t);
    const valid = { photoIds: ['ph-GS-1020-001'] };
    const endpoints = [
      ['GET', (code) => `/bookings/${code}/gallery`, undefined],
      ['PUT', (code) => `/bookings/${code}/selection`, valid],
      ['POST', (code) => `/bookings/${code}/receive`, undefined],
    ];
    for (const [method, path, body] of endpoints) {
      assertError(
        await api.send(method, path('GS-1020'), { as: null, body }),
        401,
        'UNAUTHENTICATED',
      );
      for (const as of ['u-tuan', 'u-thao', 'u-superadmin']) {
        assertError(
          await api.send(method, path('GS-1020'), { as, body }),
          403,
          'FORBIDDEN',
          FORBIDDEN,
        );
      }
      const malformed = await api.send(method, path('GS-12'), { body });
      assertError(malformed, 400, 'VALIDATION_FAILED', 'Dữ liệu chưa hợp lệ.');
      assert.deepEqual(errorOf(malformed).details.fields, {
        code: 'Mã booking không đúng định dạng.',
      });
      const query = await api.send(method, path('GS-1020') + '?page=2', { body });
      assertError(query, 400, 'VALIDATION_FAILED');
      assert.deepEqual(errorOf(query).details.fields, { page: 'Trường này không được hỗ trợ.' });
      assertError(
        await api.send(method, path('GS-9999'), { body }),
        404,
        'NOT_FOUND',
        'Không tìm thấy booking này.',
      );
      // GS-1022 is An's booking.
      assertError(await api.send(method, path('GS-1022'), { body }), 403, 'FORBIDDEN', FORBIDDEN);
    }
    // Nothing above saved a choice or moved a booking.
    assert.deepEqual((await api.gallery()).selection, NONE);
    assert.equal((await api.booking('GS-1020')).status, 'Đã đặt lịch');
    assert.equal((await api.booking('GS-1022')).status, 'Đã đặt lịch');
  });

  test('GS-1024 waiting for its deposit: empty, no jobs, nothing possible', async (t) => {
    const api = await startMock(t);
    await api.call(
      'POST',
      '/admin/bookings',
      { as: 'u-thao', body: { conversationId: 'conv-linh-1024', assignments } },
      201,
    );
    const g = await api.gallery('GS-1024');
    assert.equal(g.bookingStatus, 'Chờ cọc 30%');
    assert.equal(g.photoLimit, 30);
    assert.deepEqual(
      [g.previews, g.selection, g.shootStatus, g.editStatus, g.remainingPayments],
      [[], NONE, null, null, []],
    );
    assert.deepEqual(
      [g.canPayRemaining, g.payRemainingNotice, g.canReceive, g.receiveNotice],
      [false, 'Booking chưa được xác nhận.', false, CANNOT_RECEIVE],
    );
    assert.equal(g.remaining, 1260000);
    assertError(
      await api.select('GS-1024', ['ph-GS-1020-001']),
      409,
      'INVALID_STATUS',
      SELECT_STATUS,
    );
    assertError(await api.receive('GS-1024'), 409, 'INVALID_STATUS', CANNOT_RECEIVE);
  });
});

describe('gallery: saving the choice', () => {
  test('wrong bodies are refused field by field and leave the choice as it was', async (t) => {
    const api = await startMock(t);
    const cases = [
      [{ photoIds: [] }, { photoIds: 'Chọn ít nhất 1 ảnh.' }],
      [{}, { photoIds: 'Chọn ảnh cần chỉnh.' }],
      [{ photoIds: 'ph-GS-1020-001' }, { photoIds: 'Chọn ảnh cần chỉnh.' }],
      [{ photoIds: ['ph-GS-1020-001'], note: 'x' }, { note: 'Trường này không được hỗ trợ.' }],
      [
        {
          photoIds: ['ph-GS-1020-001', 'ph-GS-1020-001', 'ph-GS-1020-099', 'ph-GS-1022-001'],
        },
        {
          'photoIds[1]': 'Mỗi ảnh chỉ chọn một lần.',
          'photoIds[2]': NOT_YOURS,
          'photoIds[3]': NOT_YOURS,
        },
      ],
      [
        { photoIds: [1, null, 'ph-GS-1020-002'] },
        { 'photoIds[0]': NOT_YOURS, 'photoIds[1]': NOT_YOURS },
      ],
    ];
    for (const [body, fields] of cases) {
      const answer = await api.send('PUT', '/bookings/GS-1020/selection', { body });
      assertError(answer, 400, 'VALIDATION_FAILED', 'Dữ liệu chưa hợp lệ.');
      assert.deepEqual(errorOf(answer).details.fields, fields, JSON.stringify(body));
    }
    const notJson = await api.send('PUT', '/bookings/GS-1020/selection', { raw: '{"photoIds":' });
    assertError(notJson, 400, 'VALIDATION_FAILED');
    const noBody = await api.send('PUT', '/bookings/GS-1020/selection');
    assert.deepEqual(errorOf(noBody).details.fields, { photoIds: 'Chọn ảnh cần chỉnh.' });
    assert.deepEqual((await api.gallery()).selection, NONE);
    assert.deepEqual(await api.editSelection(), NONE);
  });

  test('1, then exactly 10, then 11 for a limit of 10: the 422 keeps the 10', async (t) => {
    const api = await startMock(t);
    const one = await api.select('GS-1020', ['ph-GS-1020-007']);
    assert.equal(one.status, 200);
    assert.deepEqual(one.json.gallery.selection.photoIds, ['ph-GS-1020-007']);
    assert.match(one.json.gallery.selection.savedAt, /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\+07:00$/);

    const ten = ids1020(1, 10).reverse();
    const saved = await api.select('GS-1020', ten);
    assert.equal(saved.status, 200);
    const { selection } = saved.json.gallery;
    assert.deepEqual(selection.photoIds, ten, 'the order the customer saved');
    assert.equal(selection.locked, false);

    const eleven = await api.select('GS-1020', ids1020(1, 11));
    assertError(
      eleven,
      422,
      'PHOTO_LIMIT_EXCEEDED',
      'Gói này cho chọn tối đa 10 ảnh, bạn đang chọn 11 ảnh.',
    );
    assert.deepEqual(errorOf(eleven).details, { limit: 10, chosen: 11 });

    // Read back twice and from the edit job: one record, unchanged by the refusal.
    assert.deepEqual((await api.gallery()).selection, selection);
    assert.deepEqual((await api.gallery()).selection, selection);
    assert.deepEqual(await api.editSelection(), selection);
    const job = (await api.call('GET', '/staff/jobs/job-GS-1020-edit', { as: 'u-tuan' })).job;
    assert.deepEqual(
      job.selectedPhotos.map((p) => p.photoId),
      ten,
    );
  });

  test('a later save replaces the choice as a whole, in its order', async (t) => {
    const api = await startMock(t);
    await api.call('PUT', '/bookings/GS-1020/selection', { body: { photoIds: ids1020(1, 10) } });
    const three = ['ph-GS-1020-012', 'ph-GS-1020-004', 'ph-GS-1020-007'];
    const answer = await api.call('PUT', '/bookings/GS-1020/selection', {
      body: { photoIds: three },
    });
    assert.deepEqual(answer.gallery.selection.photoIds, three);
    assert.deepEqual((await api.gallery()).selection.photoIds, three);
  });

  test('a booking whose remaining is paid keeps its seeded choice locked', async (t) => {
    const api = await startMock(t, { setup: GS1022_TO_LINH });
    const seeded = {
      photoIds: ['ph-GS-1022-003', 'ph-GS-1022-001'],
      savedAt: '2026-10-22T17:30:00+07:00',
      locked: true,
    };
    const g = await api.gallery('GS-1022');
    assert.deepEqual(g.selection, seeded);
    assert.deepEqual(
      [g.photoLimit, g.canPayRemaining, g.payRemainingNotice],
      [30, false, 'Bạn đã thanh toán 70%.'],
    );
    assert.deepEqual(
      g.remainingPayments.map((p) => [p.id, p.status]),
      [['pay-9002', 'Đã thanh toán']],
    );
    assertError(
      await api.select('GS-1022', ['ph-GS-1022-002']),
      409,
      'INVALID_STATUS',
      SELECT_LOCKED,
    );
    // The lock comes before the body: a wrong body gets the same 409.
    assertError(await api.select('GS-1022', []), 409, 'INVALID_STATUS', SELECT_LOCKED);
    assert.deepEqual((await api.gallery('GS-1022')).selection, seeded);
  });
});

describe('gallery: photo limits come from the booking snapshot', () => {
  test('Premium GS-1024: 31 refused, 30 saved; a catalogue change does not move the limit', async (t) => {
    const api = await startMock(t);
    await api.confirmGS1024();
    const jpeg = seedBytes('ph-GS-1020-001');
    for (let n = 0; n < 31; n++) {
      assert.equal(await api.upload('job-GS-1024-shoot', jpeg, `anh-${n}.jpg`), 201);
    }
    const ids = (await api.gallery('GS-1024')).previews.map((p) => p.photoId);
    assert.equal(ids.length, 31);
    const over = await api.select('GS-1024', ids);
    assertError(over, 422, 'PHOTO_LIMIT_EXCEEDED');
    assert.deepEqual(errorOf(over).details, { limit: 30, chosen: 31 });
    assert.deepEqual((await api.gallery('GS-1024')).selection, NONE);

    await api.control('catalogueLimit', { code: 'pkg-tot-nghiep-premium', value: 5 });
    const g = await api.gallery('GS-1024');
    assert.equal(g.photoLimit, 30);
    const saved = await api.select('GS-1024', ids.slice(0, 30));
    assert.equal(saved.status, 200);
    assert.equal(saved.json.gallery.selection.photoIds.length, 30);
    assert.equal(saved.json.gallery.photoLimit, 30);
  });

  test('a class booking of 60: 61 refused, 60 saved (fixture in this mock only)', async (t) => {
    const api = await startMock(t, {
      setup: "seedOf('GS-1020').editedPhotos = 60;",
      afterStore: [
        "const fs = (await import('node:fs')).default;",
        `const jpeg = fs.readFileSync(new URL(${JSON.stringify(href('../data/previews/ph-GS-1020-001.jpg'))}));`,
        "for (let n = 0; n < 49; n++) store.addPreview('GS-1020', jpeg, 'image/jpeg');",
      ].join('\n'),
    });
    const g = await api.gallery();
    assert.equal(g.photoLimit, 60);
    const ids = g.previews.map((p) => p.photoId);
    assert.deepEqual(ids, ids1020(1, 61));
    const over = await api.select('GS-1020', ids);
    assert.deepEqual(errorOf(over).details, { limit: 60, chosen: 61 });
    assert.equal((await api.select('GS-1020', ids.slice(0, 60))).status, 200);
    assert.equal((await api.gallery()).selection.photoIds.length, 60);
  });
});

describe('gallery: a booking without a snapshot', () => {
  test('Nhận ảnh with a wrong body: the snapshot answers 500 before the body', async (t) => {
    const api = await startMock(t);
    await api.call('PUT', '/bookings/GS-1020/selection', {
      body: { photoIds: ['ph-GS-1020-005', 'ph-GS-1020-002'] },
    });
    const before = await api.editSelection();
    await api.control('limit', { code: 'GS-1020', value: null });
    const post = (code, options) => api.send('POST', `/bookings/${code}/receive`, options);

    // Owner, booking found, no snapshot: 500 whatever the body is.
    for (const options of [
      { body: { unexpected: true } },
      { raw: '[1, 2]' },
      { raw: '"text"' },
      { raw: 'null' },
    ]) {
      const answer = await post('GS-1020', options);
      assertError(answer, 500, 'INTERNAL', INTERNAL);
      assert.equal(errorOf(answer).details, undefined, JSON.stringify(options));
    }

    // The checks before the snapshot still come before the body.
    const wrong = { body: { unexpected: true } };
    assertError(await post('GS-1020', { ...wrong, as: null }), 401, 'UNAUTHENTICATED');
    assertError(await post('GS-1020', { ...wrong, as: 'u-tuan' }), 403, 'FORBIDDEN', FORBIDDEN);
    assertError(await post('GS-1020', { ...wrong, as: 'u-thao' }), 403, 'FORBIDDEN', FORBIDDEN);
    assertError(await post('GS-1022', wrong), 403, 'FORBIDDEN', FORBIDDEN);
    assertError(await post('GS-9999', wrong), 404, 'NOT_FOUND', 'Không tìm thấy booking này.');
    const malformed = await post('GS-12', wrong);
    assertError(malformed, 400, 'VALIDATION_FAILED');
    assert.deepEqual(errorOf(malformed).details.fields, {
      code: 'Mã booking không đúng định dạng.',
    });
    const query = await api.send('POST', '/bookings/GS-1020/receive?x=1', wrong);
    assertError(query, 400, 'VALIDATION_FAILED');
    assert.deepEqual(errorOf(query).details.fields, { x: 'Trường này không được hỗ trợ.' });

    // Nothing moved.
    assert.deepEqual(await api.editSelection(), before, 'choice and savedAt kept');
    assert.equal((await api.booking('GS-1020')).status, 'Đã đặt lịch');
    assert.equal((await api.conversation('conv-linh-1020')).status, 'Đã chốt lịch');

    // With a valid snapshot the same bodies are refused with 400, before the status rules.
    await api.control('limit', { code: 'GS-1020', value: 10 });
    const extra = await post('GS-1020', wrong);
    assertError(extra, 400, 'VALIDATION_FAILED', 'Dữ liệu chưa hợp lệ.');
    assert.deepEqual(errorOf(extra).details.fields, {
      unexpected: 'Trường này không được hỗ trợ.',
    });
    const list = await post('GS-1020', { raw: '[1, 2]' });
    assertError(list, 400, 'VALIDATION_FAILED');
    assert.deepEqual(errorOf(list).details.fields, { body: 'Trường này không được hỗ trợ.' });
    assertError(await post('GS-1020', { body: {} }), 409, 'INVALID_STATUS', PAY_FIRST);
    assert.deepEqual(await api.editSelection(), before);
  });

  test('missing editedPhotos: 500 on all three, nothing written, previews still readable', async (t) => {
    const api = await startMock(t);
    const saved = await api.call('PUT', '/bookings/GS-1020/selection', {
      body: { photoIds: ['ph-GS-1020-003', 'ph-GS-1020-001'] },
    });
    const before = saved.gallery.selection;
    await api.control('limit', { code: 'GS-1020', value: null });

    assertError(await api.send('GET', '/bookings/GS-1020/gallery'), 500, 'INTERNAL', INTERNAL);
    assert.equal(errorOf(await api.send('GET', '/bookings/GS-1020/gallery')).details, undefined);
    assertError(await api.select('GS-1020', ['ph-GS-1020-002']), 500, 'INTERNAL', INTERNAL);
    assertError(await api.select('GS-1020', []), 500, 'INTERNAL', INTERNAL);
    assertError(await api.select('GS-1020', ids1020(1, 11)), 500, 'INTERNAL', INTERNAL);
    assertError(await api.receive('GS-1020'), 500, 'INTERNAL', INTERNAL);
    assertError(
      await api.select('GS-1020', ['ph-GS-1020-002'], '?mode=empty'),
      500,
      'INTERNAL',
      INTERNAL,
    );

    // The checks before the snapshot still answer as before.
    assertError(
      await api.send('GET', '/bookings/GS-1020/gallery', { as: null }),
      401,
      'UNAUTHENTICATED',
    );
    assertError(
      await api.send('GET', '/bookings/GS-1020/gallery', { as: 'u-tuan' }),
      403,
      'FORBIDDEN',
    );
    assertError(await api.send('GET', '/bookings/GS-1020/gallery?x=1'), 400, 'VALIDATION_FAILED');

    assert.deepEqual(await api.editSelection(), before, 'the saved choice and savedAt kept');
    assert.equal((await api.booking('GS-1020')).status, 'Đã đặt lịch');
    assert.equal((await api.conversation('conv-linh-1020')).status, 'Đã chốt lịch');
    const photo = await api.send('GET', '/previews/ph-GS-1020-003');
    assert.equal(photo.status, 200);
    assert.ok(photo.bytes.equals(seedBytes('ph-GS-1020-003')));
  });

  test('a snapshot of 0, or missing in the seed, answers 500; another owner still gets 403', async (t) => {
    const api = await startMock(t, {
      setup: "delete seedOf('GS-1022').editedPhotos;",
    });
    assertError(await api.send('GET', '/bookings/GS-1022/gallery'), 403, 'FORBIDDEN', FORBIDDEN);
    await api.control('limit', { code: 'GS-1020', value: 0 });
    assertError(await api.send('GET', '/bookings/GS-1020/gallery'), 500, 'INTERNAL', INTERNAL);
    await api.control('limit', { code: 'GS-1020', value: 10 });
    assert.equal((await api.gallery()).photoLimit, 10);
  });

  test('GS-1022 without its seed snapshot keeps its locked choice and booking (owner Linh)', async (t) => {
    const api = await startMock(t, {
      setup: [GS1022_TO_LINH, "delete seedOf('GS-1022').editedPhotos;"].join('\n'),
    });
    assertError(await api.send('GET', '/bookings/GS-1022/gallery'), 500, 'INTERNAL', INTERNAL);
    assertError(await api.receive('GS-1022'), 500, 'INTERNAL', INTERNAL);
    assert.deepEqual(await api.editSelection('GS-1022'), {
      photoIds: ['ph-GS-1022-003', 'ph-GS-1022-001'],
      savedAt: '2026-10-22T17:30:00+07:00',
      locked: true,
    });
    assert.equal((await api.booking('GS-1022')).status, 'Đã đặt lịch');
  });
});

describe('gallery: the remaining 70%', () => {
  test('without a saved choice the 70% is refused', async (t) => {
    const api = await startMock(t);
    assertError(await api.pay('GS-1020'), 409, 'INVALID_STATUS');
    const g = await api.gallery();
    assert.deepEqual([g.canPayRemaining, g.payRemainingNotice], [false, NO_CHOICE]);
  });

  test('a choice saved over HTTP opens the 70%', async (t) => {
    const api = await startMock(t);
    const saved = await api.call('PUT', '/bookings/GS-1020/selection', {
      body: { photoIds: ids1020(1, 10) },
    });
    assert.deepEqual(
      [saved.gallery.canPayRemaining, saved.gallery.payRemainingNotice],
      [true, null],
    );
    const payment = await api.pay('GS-1020');
    assert.equal(payment.status, 201, payment.bytes.toString());
    assert.equal(payment.json.payment.amount, 483000);
  });

  test('saves go on while pending or failed; the success locks the last one', async (t) => {
    const api = await startMock(t);
    const choose = (ids) =>
      api.call('PUT', '/bookings/GS-1020/selection', { body: { photoIds: ids } });
    await choose(['ph-GS-1020-001']);
    const first = (await api.pay('GS-1020')).json.payment;
    assert.ok(first, 'the first remaining payment was created');
    await choose(['ph-GS-1020-002', 'ph-GS-1020-003']);
    const second = (await api.pay('GS-1020')).json.payment;
    assert.equal((await api.settle(first, 'failure')).status, 402);
    const last = await choose(['ph-GS-1020-012', 'ph-GS-1020-004', 'ph-GS-1020-007']);
    assert.equal(last.gallery.canPayRemaining, true);
    assert.equal((await api.settle(second, 'success')).status, 200);

    const g = await api.gallery();
    assert.deepEqual(g.selection.photoIds, ['ph-GS-1020-012', 'ph-GS-1020-004', 'ph-GS-1020-007']);
    assert.equal(g.selection.savedAt, last.gallery.selection.savedAt);
    assert.equal(g.selection.locked, true);
    assert.deepEqual(
      g.remainingPayments.map((p) => [p.id, p.status]),
      [
        [first.id, 'Thất bại'],
        [second.id, 'Đã thanh toán'],
      ],
    );
    assert.deepEqual([g.canPayRemaining, g.payRemainingNotice], [false, 'Bạn đã thanh toán 70%.']);
    assertError(
      await api.select('GS-1020', ['ph-GS-1020-005']),
      409,
      'INVALID_STATUS',
      SELECT_LOCKED,
    );
    assert.deepEqual((await api.gallery()).selection, g.selection);
  });

  test('a save and the payment success sent together never write after the lock', async (t) => {
    for (let round = 0; round < 4; round++) {
      const api = await startMock(t);
      const before = ['ph-GS-1020-001'];
      const after = ['ph-GS-1020-009', 'ph-GS-1020-010'];
      await api.call('PUT', '/bookings/GS-1020/selection', { body: { photoIds: before } });
      const payment = (await api.pay('GS-1020')).json.payment;
      assert.ok(payment, 'the remaining payment was created');
      const save = () => api.select('GS-1020', after);
      const pay = () => api.settle(payment, 'success');
      const [saved, settled] =
        round % 2
          ? await Promise.all([save(), pay()])
          : (await Promise.all([pay(), save()])).reverse();
      assert.equal(settled.status, 200);
      const { selection } = await api.gallery();
      assert.equal(selection.locked, true);
      if (saved.status === 200) assert.deepEqual(selection.photoIds, after, `round ${round}`);
      else {
        assertError(saved, 409, 'INVALID_STATUS', SELECT_LOCKED);
        assert.deepEqual(selection.photoIds, before, `round ${round}`);
      }
    }
  });
});

describe('gallery: Nhận ảnh', () => {
  test('refused before the 70% is paid', async (t) => {
    const api = await startMock(t);
    assertError(await api.receive('GS-1020'), 409, 'INVALID_STATUS', PAY_FIRST);
    const body = await api.send('POST', '/bookings/GS-1020/receive', { body: { ok: true } });
    assertError(body, 400, 'VALIDATION_FAILED');
    assert.deepEqual(errorOf(body).details.fields, { ok: 'Trường này không được hỗ trợ.' });
    const empty = await api.send('POST', '/bookings/GS-1020/receive', { body: {} });
    assertError(empty, 409, 'INVALID_STATUS', PAY_FIRST);
  });

  test('paid but no final link, then the link, Nhận ảnh, and a second press (GS-1022 owned by Linh)', async (t) => {
    const api = await startMock(t, { setup: GS1022_TO_LINH });
    let g = await api.gallery('GS-1022');
    assert.deepEqual([g.canReceive, g.receiveNotice], [false, NO_LINK]);
    assertError(await api.receive('GS-1022'), 409, 'INVALID_STATUS', NO_LINK);

    const link = 'https://drive.example.com/gs-1022';
    await api.call('PUT', '/admin/bookings/GS-1022/final-link', {
      as: 'u-thao',
      body: { finalFileUrl: link },
    });
    g = await api.gallery('GS-1022');
    assert.deepEqual([g.finalFileUrl, g.canReceive, g.receiveNotice], [link, true, null]);
    const paymentsBefore = g.remainingPayments;

    const done = await api.receive('GS-1022');
    assert.equal(done.status, 200, done.bytes.toString());
    const after = done.json.gallery;
    assert.deepEqual(
      [after.bookingStatus, after.canReceive, after.receiveNotice],
      ['Hoàn thành', false, RECEIVED],
    );
    assert.deepEqual(after.remainingPayments, paymentsBefore);
    assert.deepEqual(after.selection, g.selection);
    assert.equal((await api.booking('GS-1022')).status, 'Hoàn thành');
    assert.equal((await api.conversation('conv-studio-1022')).status, 'Hoàn thành');

    assertError(await api.receive('GS-1022'), 409, 'INVALID_STATUS', RECEIVED);
    assertError(
      await api.select('GS-1022', ['ph-GS-1022-002']),
      409,
      'INVALID_STATUS',
      SELECT_STATUS,
    );
    // Read-only after completion, still readable with its previews.
    const read = await api.gallery('GS-1022');
    assert.equal(read.previews.length, 3);
    assert.equal(read.payRemainingNotice, 'Bạn đã thanh toán 70%.');
  });

  test('GS-1020 from the choice saved over HTTP to Nhận ảnh', async (t) => {
    const api = await startMock(t);
    await api.call('PUT', '/bookings/GS-1020/selection', { body: { photoIds: ids1020(1, 3) } });
    const payment = (await api.pay('GS-1020')).json.payment;
    assert.ok(payment, 'the remaining payment was created');
    await api.settle(payment, 'success');
    assertError(await api.receive('GS-1020'), 409, 'INVALID_STATUS', NO_LINK);
    for (const status of ['Đang làm', 'Hoàn thành']) {
      await api.call('PATCH', '/staff/jobs/job-GS-1020-edit', { as: 'u-tuan', body: { status } });
    }
    await api.call('PUT', '/admin/bookings/GS-1020/final-link', {
      as: 'u-thao',
      body: { finalFileUrl: 'https://drive.example.com/gs-1020' },
    });
    assert.equal((await api.receive('GS-1020')).status, 200);
    assert.equal((await api.conversation('conv-linh-1020')).status, 'Hoàn thành');
    assertError(await api.receive('GS-1020'), 409, 'INVALID_STATUS', RECEIVED);
  });

  test('a cancelled booking cannot be received', async (t) => {
    const api = await startMock(t);
    await api.call(
      'POST',
      '/admin/bookings',
      {
        as: 'u-thao',
        body: { conversationId: 'conv-linh-1024', assignments },
      },
      201,
    );
    await api.call('POST', '/admin/bookings/GS-1024/cancel', { as: 'u-thao' });
    const g = await api.gallery('GS-1024');
    assert.deepEqual([g.payRemainingNotice, g.receiveNotice], ['Booking đã hủy.', CANNOT_RECEIVE]);
    assertError(await api.receive('GS-1024'), 409, 'INVALID_STATUS', CANNOT_RECEIVE);
  });
});

describe('gallery: modes and restart', () => {
  test('error answers 500 on the four endpoints and saves nothing', async (t) => {
    const api = await startMock(t);
    for (const [method, path] of [
      ['GET', '/bookings/GS-1020/gallery?mode=error'],
      ['PUT', '/bookings/GS-1020/selection?mode=error'],
      ['POST', '/bookings/GS-1020/receive?mode=error'],
      ['GET', '/previews/ph-GS-1020-001?mode=error'],
    ]) {
      const body = method === 'PUT' ? { photoIds: ['ph-GS-1020-001'] } : undefined;
      assertError(await api.send(method, path, { body }), 500, 'INTERNAL', INTERNAL);
    }
    assert.deepEqual((await api.gallery()).selection, NONE);
  });

  test('empty only empties the lists of the answer; a save keeps the real list', async (t) => {
    const api = await startMock(t, { setup: GS1022_TO_LINH });
    const g = await api.gallery('GS-1020', '?mode=empty');
    assert.deepEqual([g.previews, g.selection.photoIds, g.remainingPayments], [[], [], []]);
    assert.equal(g.photoLimit, 10);
    const locked = await api.gallery('GS-1022', '?mode=empty');
    assert.deepEqual(locked.selection, {
      photoIds: [],
      savedAt: '2026-10-22T17:30:00+07:00',
      locked: true,
    });

    const three = ids1020(4, 6);
    const saved = await api.select('GS-1020', three, '?mode=empty');
    assert.equal(saved.status, 200);
    assert.deepEqual(saved.json.gallery.selection.photoIds, []);
    assert.notEqual(saved.json.gallery.selection.savedAt, null);
    assert.deepEqual((await api.gallery()).selection.photoIds, three, 'stored as sent');
  });

  test('slow answers after about 2 s', async (t) => {
    const api = await startMock(t);
    const start = Date.now();
    await api.gallery('GS-1020', '?mode=slow');
    assert.ok(Date.now() - start >= 1900);
  });

  test('a restart goes back to the seed', async (t) => {
    const first = await startMock(t);
    await first.call('PUT', '/bookings/GS-1020/selection', { body: { photoIds: ids1020(1, 2) } });
    assert.equal((await first.gallery()).selection.photoIds.length, 2);
    const second = await startMock(t);
    assert.deepEqual((await second.gallery()).selection, NONE);
    assert.deepEqual(await second.editSelection('GS-1022'), {
      photoIds: ['ph-GS-1022-003', 'ph-GS-1022-001'],
      savedAt: '2026-10-22T17:30:00+07:00',
      locked: true,
    });
    assert.equal((await second.gallery()).previews.length, 12);
  });
});
