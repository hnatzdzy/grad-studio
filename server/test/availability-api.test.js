import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { seededTestDb, startTestServer, tokenFor } from './helpers/index.js';

// docs/api/availability.md: who may call, the answers and every error of its tables.
const INVALID = 'Dữ liệu chưa hợp lệ.';
const UNSUPPORTED = 'Trường này không được hỗ trợ.';
const on24 = (time) => `2026-10-24T${time}:00+07:00`;
const item = (resources, start, end) => ({ resources, start, end });
const GOOD = [item(['staff:mai'], on24('13:00'), on24('14:00'))];

describe('availability endpoints', () => {
  let db;
  let server;
  before(async () => {
    db = await seededTestDb();
    server = await startTestServer({ db });
  });
  after(async () => {
    await server.close();
    await db.end();
  });

  const check = (body, options = {}) =>
    server.request('POST', options.path ?? '/api/availability/check', {
      token: options.token ?? tokenFor('thao'),
      body,
      ...options,
    });
  const fieldsOf = (res) => res.body.error.details.fields;

  test('availability: the people and rooms of the schedule, in the order of the seed', async () => {
    const res = await server.request('GET', '/api/availability/resources', {
      token: tokenFor('thao'),
    });
    assert.equal(res.status, 200);
    assert.deepEqual(res.body, {
      staff: [
        { resource: 'staff:mai', name: 'Mai', userId: 'u-mai', jobs: ['makeup'] },
        { resource: 'staff:tuan', name: 'Tuấn', userId: 'u-tuan', jobs: ['shoot', 'edit'] },
      ],
      rooms: [{ resource: 'room:phong-b', name: 'Phòng B' }],
    });
    const mode = await server.request('GET', '/api/availability/resources?mode=normal', {
      token: tokenFor('thao'),
    });
    assert.equal(mode.status, 200, 'mode is accepted and ignored');
  });

  test('availability: only an Admin may read the resources or run the check', async () => {
    for (const path of ['/api/availability/resources', '/api/availability/check']) {
      const method = path.endsWith('check') ? 'POST' : 'GET';
      const body = method === 'POST' ? { items: GOOD } : undefined;
      const anonymous = await server.request(method, path, { body });
      assert.equal(anonymous.status, 401, path);
      assert.deepEqual(anonymous.body, {
        error: { code: 'UNAUTHENTICATED', message: 'Bạn cần đăng nhập.' },
      });
      for (const name of ['linh', 'mai', 'superadmin']) {
        const res = await server.request(method, path, { body, token: tokenFor(name) });
        assert.equal(res.status, 403, `${name} ${path}`);
        assert.deepEqual(res.body, {
          error: { code: 'FORBIDDEN', message: 'Bạn không có quyền thực hiện thao tác này.' },
        });
      }
    }
  });

  test('availability: a query parameter other than mode is refused on both endpoints', async () => {
    const list = await server.request('GET', '/api/availability/resources?sort=name', {
      token: tokenFor('thao'),
    });
    assert.equal(list.status, 400);
    assert.deepEqual(list.body, {
      error: {
        code: 'VALIDATION_FAILED',
        message: INVALID,
        details: { fields: { sort: UNSUPPORTED } },
      },
    });
    const run = await check({ items: GOOD }, { path: '/api/availability/check?debug=1' });
    assert.equal(run.status, 400);
    assert.deepEqual(fieldsOf(run), { debug: UNSUPPORTED });
  });

  test('availability: a free time answers available, and mode is accepted on the check', async () => {
    const res = await check({ items: GOOD }, { path: '/api/availability/check?mode=slow' });
    assert.equal(res.status, 200);
    assert.deepEqual(res.body, {
      available: true,
      clashes: [],
      outsideHours: [],
      suggestion: null,
    });
  });

  test('availability: items missing, empty, not a list or more than 10', async () => {
    for (const body of [{}, { items: [] }, { items: 'x' }]) {
      const res = await check(body);
      assert.equal(res.status, 400);
      assert.equal(res.body.error.message, INVALID);
      assert.deepEqual(
        fieldsOf(res),
        { items: 'Nhập ít nhất một khung giờ.' },
        JSON.stringify(body),
      );
    }
    const many = await check({ items: Array.from({ length: 11 }, () => GOOD[0]) });
    assert.deepEqual(fieldsOf(many), { items: 'Tối đa 10 khung giờ.' });
  });

  test('availability: the messages of the resources of an item', async () => {
    const at = (resources) => [item(resources, on24('13:00'), on24('14:00'))];
    assert.deepEqual(fieldsOf(await check({ items: at([]) })), {
      'items[0].resources': 'Chọn ít nhất một người hoặc phòng.',
    });
    assert.deepEqual(
      fieldsOf(await check({ items: [{ start: on24('13:00'), end: on24('14:00') }] })),
      { 'items[0].resources': 'Chọn ít nhất một người hoặc phòng.' },
    );
    for (const resources of [
      ['staff:mai', 'staff:mai'],
      ['staff:a', 'staff:b', 'staff:c', 'staff:d', 'staff:e', 'room:f'],
      ['Mai'],
      ['staff:Mai'],
      [5],
    ]) {
      assert.deepEqual(
        fieldsOf(await check({ items: at(resources) })),
        { 'items[0].resources': 'Danh sách người và phòng không hợp lệ.' },
        JSON.stringify(resources),
      );
    }
  });

  test('availability: the messages of the times of an item', async () => {
    const bad = await check({
      items: [
        { resources: ['staff:mai'] },
        item(['staff:mai'], '2026-10-24 13:00', '2026-10-24T14:00:00Z'),
        item(['staff:mai'], on24('13:00'), on24('13:00')),
        item(['staff:mai'], on24('14:00'), on24('13:00')),
      ],
    });
    assert.equal(bad.status, 400);
    assert.deepEqual(fieldsOf(bad), {
      'items[0].start': 'Giờ không đúng định dạng.',
      'items[0].end': 'Giờ không đúng định dạng.',
      'items[1].start': 'Giờ không đúng định dạng.',
      'items[1].end': 'Giờ không đúng định dạng.',
      'items[2].end': 'Giờ kết thúc phải sau giờ bắt đầu.',
      'items[3].end': 'Giờ kết thúc phải sau giờ bắt đầu.',
    });
  });

  test('availability: a field not in the contract is refused, at the top and inside an item', async () => {
    const res = await check({
      items: [{ ...GOOD[0], label: 'Trang điểm' }],
      excludeBookingId: 'GS-1022',
    });
    assert.equal(res.status, 400);
    assert.deepEqual(fieldsOf(res), {
      excludeBookingId: UNSUPPORTED,
      'items[0].label': UNSUPPORTED,
    });
  });

  test('availability: a body that is not valid JSON gets its own message', async () => {
    const res = await server.request('POST', '/api/availability/check', {
      token: tokenFor('thao'),
      rawBody: '{"items": [',
      headers: { 'Content-Type': 'application/json' },
    });
    assert.equal(res.status, 400);
    assert.equal(res.body.error.message, 'Nội dung gửi lên không phải JSON hợp lệ.');
  });

  test('availability: a resource that does not exist is 404 naming it', async () => {
    const res = await check({ items: [item(['staff:linh'], on24('13:00'), on24('14:00'))] });
    assert.equal(res.status, 404);
    assert.deepEqual(res.body, {
      error: {
        code: 'NOT_FOUND',
        message: 'Không tìm thấy người hoặc phòng này.',
        details: { resource: 'staff:linh' },
      },
    });
  });
});
