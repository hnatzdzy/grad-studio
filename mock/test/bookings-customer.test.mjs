import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import http from 'node:http';
import readline from 'node:readline';
import { test } from 'node:test';

const href = (file) => new URL(file, import.meta.url).href;
const assignments = { makeup: 'u-mai', shoot: 'u-tuan', edit: 'u-tuan' };

async function startMock(t) {
  const script = [
    `const { data } = await import(${JSON.stringify(href('../schedule.mjs'))});`,
    "data.users.users.push({id:'u-f7-other',name:'Khách khác',email:'other@harness.test',password:'x',role:'customer'});",
    `await import(${JSON.stringify(href('../server.mjs'))});`,
  ].join('\n');
  const server = spawn(process.execPath, ['--input-type=module', '--eval', script], {
    env: { ...process.env, PORT: '0', MOCK_MODE: 'normal' },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  const exited = once(server, 'exit');
  t.after(async () => {
    if (server.exitCode === null) server.kill();
    await exited;
  });
  let stderr = '';
  server.stderr.on('data', (b) => (stderr += b));
  const lines = readline.createInterface({ input: server.stdout });
  const ready = new Promise((resolve) => {
    lines.on('line', (line) => {
      const found = /http:\/\/localhost:\d+/.exec(line);
      if (found) resolve(found[0]);
    });
  });
  const origin = await Promise.race([
    ready,
    exited.then(() => {
      throw Error('Mock stopped before startup: ' + stderr);
    }),
  ]);
  async function send(method, path, { as = 'u-linh', body, raw } = {}) {
    const headers = { ...(as ? { Authorization: 'Bearer token-' + as } : {}) };
    const content = raw ?? (body === undefined ? undefined : JSON.stringify(body));
    if (content !== undefined) {
      headers['Content-Type'] = 'application/json';
      headers['Content-Length'] = Buffer.byteLength(content);
    }
    // node:http permits explicit GET bodies so the contract's refusal is exercised too.
    return new Promise((resolve, reject) => {
      const req = http.request(origin + '/api' + path, { method, headers }, (res) => {
        const chunks = [];
        res.on('data', (chunk) => chunks.push(chunk));
        res.on('end', () => {
          try {
            resolve({ status: res.statusCode, json: JSON.parse(Buffer.concat(chunks)) });
          } catch (error) {
            reject(error);
          }
        });
      });
      req.on('error', reject);
      req.end(content);
    });
  }
  async function call(method, path, options = {}, expected = 200) {
    const response = await send(method, path, options);
    assert.equal(response.status, expected, `${method} ${path}: ${JSON.stringify(response.json)}`);
    return response.json;
  }
  return {
    send,
    call,
    list: async (query = '', as = 'u-linh') =>
      (await call('GET', '/bookings' + query, { as })).bookings,
    detail: async (code, query = '') => (await call('GET', '/bookings/' + code + query)).booking,
    create: async () =>
      (
        await call(
          'POST',
          '/admin/bookings',
          { as: 'u-thao', body: { conversationId: 'conv-linh-1024', assignments } },
          201,
        )
      ).booking,
    pay: async (type = 'deposit') =>
      (await call('POST', '/payments', { body: { bookingCode: 'GS-1024', type } }, 201)).payment,
  };
}

test('customer list and detail use the Admin booking snapshot and only the caller records', async (t) => {
  const api = await startMock(t);
  const before = await api.list();
  assert.deepEqual(
    before.map((b) => b.code),
    ['GS-1020'],
  );
  const historical = await api.detail('GS-1020');
  const admin = (await api.call('GET', '/admin/bookings/GS-1020', { as: 'u-thao' })).booking;
  assert.deepEqual(historical, admin);
  assert.deepEqual(before[0], historical);
  assert.equal(historical.price, 690000);
  assert.equal(historical.package, 'Chân dung CV');
  assert.equal(historical.editedPhotos, 10);
  assert.equal(historical.makeupRequired, true);
  assert.deepEqual(historical.progress, {
    shootStatus: 'Hoàn thành',
    editStatus: 'Chưa bắt đầu',
    previewsUploaded: true,
    editing: null,
  });
  assert.equal(historical.resourceDetails.find((r) => r.id === 'staff:tuan').name, 'Tuấn');
  assert.deepEqual(
    historical.resourceDetails.map((r) => r.id),
    [...new Set(historical.items.flatMap((item) => item.resources))],
  );
  assert.equal(historical.payments[0].amount, 207000);
  assert.ok(!Object.hasOwn(historical, 'jobs'));
  assert.ok(!Object.hasOwn(historical, 'photosChosen'));
  assert.ok(historical.payments.every((p) => p.bookingCode === historical.code && p.expiresAt));

  await api.create();
  const list = await api.list();
  assert.deepEqual(
    list.map((b) => b.code),
    ['GS-1024', 'GS-1020'],
  );
  assert.ok(list.every((b) => b.customerId === 'u-linh'));
  assert.deepEqual(list[0], await api.detail('GS-1024'));
  assert.deepEqual(await api.list('', 'u-f7-other'), []);
  await api.call('GET', '/bookings/GS-1020', { as: 'u-f7-other' }, 403);
});

test('customer booking routes reject missing tokens, wrong roles and foreign bookings', async (t) => {
  const api = await startMock(t);
  for (const path of ['/bookings', '/bookings/GS-1020']) {
    for (const as of [null, 'u-unknown']) {
      const answer = await api.send('GET', path, { as });
      assert.equal(answer.status, 401);
      assert.equal(answer.json.error.code, 'UNAUTHENTICATED');
    }
    for (const as of ['u-thao', 'u-mai', 'u-tuan', 'u-superadmin']) {
      const answer = await api.send('GET', path, { as });
      assert.equal(answer.status, 403);
      assert.equal(answer.json.error.code, 'FORBIDDEN');
      assert.ok(!Object.hasOwn(answer.json, 'booking'));
    }
  }
  await api.call('GET', '/bookings/GS-1022', {}, 403);
  await api.call('GET', '/bookings/GS-9999', {}, 404);
  assert.deepEqual(
    (await api.list()).map((b) => b.code),
    ['GS-1020'],
  );
});

test('GET input validation covers decoded codes, unknown queries and all nonempty bodies', async (t) => {
  const api = await startMock(t);
  const before = await api.detail('GS-1020');
  for (const path of ['/bookings', '/bookings/GS-1020']) {
    for (const body of [{}, [], null, { customerId: 'u-f7-other' }]) {
      const answer = await api.send('GET', path, { body });
      assert.equal(answer.status, 400);
      assert.equal(answer.json.error.details.fields.body, 'Không gửi nội dung cho thao tác này.');
    }
    const broken = await api.send('GET', path, { raw: '{' });
    assert.equal(broken.status, 400);
    assert.equal(broken.json.error.message, 'Nội dung gửi lên không phải JSON hợp lệ.');
    const query = await api.send('GET', path + '?owner=u-f7-other&limit=1');
    assert.equal(query.status, 400);
    assert.deepEqual(query.json.error.details.fields, {
      owner: 'Trường này không được hỗ trợ.',
      limit: 'Trường này không được hỗ trợ.',
    });
  }
  for (const code of ['no-code', 'GS-1', '%ZZ', '%20GS-1020']) {
    const answer = await api.send('GET', '/bookings/' + code);
    assert.equal(answer.status, 400);
    assert.equal(answer.json.error.details.fields.code, 'Mã booking không đúng định dạng.');
  }
  assert.deepEqual(await api.detail('GS%2D1020'), before);
  assert.deepEqual(await api.detail('GS-1020'), before);
});

test('deposit failure and retry update the same payment history and earliest-milestone reminder', async (t) => {
  const api = await startMock(t);
  const created = await api.create();
  assert.equal(created.status, 'Chờ cọc 30%');
  assert.deepEqual((await api.detail('GS-1024')).payments, []);
  const first = await api.pay();
  assert.equal(first.amount, 540000);
  assert.equal(Date.parse(first.expiresAt) - Date.parse(first.createdAt), 15 * 60000);
  await api.call(
    'POST',
    '/payments/' + first.id + '/result',
    { body: { outcome: 'failure' } },
    402,
  );
  assert.equal((await api.detail('GS-1024')).status, 'Chờ cọc 30%');
  const second = await api.pay();
  await api.call('POST', '/payments/' + second.id + '/result', { body: { outcome: 'success' } });
  const booking = await api.detail('GS-1024');
  assert.equal(booking.status, 'Đã đặt lịch');
  assert.deepEqual(
    booking.payments.map((p) => p.status),
    ['Thất bại', 'Đã thanh toán'],
  );
  assert.equal(booking.remaining, 1260000);
  const { reminders } = await api.call('GET', '/reminders');
  const reminder = reminders.find((r) => r.bookingCode === 'GS-1024');
  assert.equal(reminder.sendAt, '2026-10-23T13:00:00+07:00');
  assert.match(reminder.milestone, /Trang điểm 13:00/);
  assert.deepEqual(reminder.channels, ['email', 'account']);
  assert.equal(reminder.emailStatus, 'Chưa gửi');
  assert.equal(reminders[0].bookingCode, 'GS-1020');
  assert.deepEqual((await api.call('GET', '/reminders', { as: 'u-f7-other' })).reminders, []);
});

test('a slot taken while paying retains one deposit without confirming the appointment', async (t) => {
  const api = await startMock(t);
  const booking = await api.create();
  const pending = await api.pay();
  await api.call('PATCH', '/admin/bookings/GS-1023/schedule', {
    as: 'u-thao',
    body: { items: booking.items.map(({ label: _label, ...item }) => item) },
  });
  const outcome = await api.call(
    'POST',
    '/payments/' + pending.id + '/result',
    { body: { outcome: 'success' } },
    409,
  );
  assert.equal(outcome.error.code, 'SLOT_CLASH');
  const read = await api.detail('GS-1024');
  assert.equal(read.status, 'Chờ cọc 30%');
  assert.equal(read.payments.length, 1);
  assert.equal(read.payments[0].status, 'Đã thanh toán');
  assert.equal(read.payments[0].amount, 540000);
  const { reminders } = await api.call('GET', '/reminders');
  assert.ok(!reminders.some((r) => r.bookingCode === 'GS-1024'));
  await api.call('POST', '/payments', { body: { bookingCode: 'GS-1024', type: 'deposit' } }, 409);
});

test('remaining payment is the same saved-selection flow and receipt becomes visible on F7', async (t) => {
  const api = await startMock(t);
  await api.call('PUT', '/bookings/GS-1020/selection', {
    body: { photoIds: ['ph-GS-1020-001'] },
  });
  const { payment, redirectUrl } = await api.call(
    'POST',
    '/payments',
    { body: { bookingCode: 'GS-1020', type: 'remaining' } },
    201,
  );
  assert.equal(payment.amount, 483000);
  assert.equal(redirectUrl, '/thanh-toan-thu/' + payment.id);
  await api.call('POST', '/payments/' + payment.id + '/result', { body: { outcome: 'success' } });
  await api.call('PATCH', '/staff/jobs/job-GS-1020-edit', {
    as: 'u-tuan',
    body: { status: 'Hoàn thành' },
  });
  await api.call('PUT', '/admin/bookings/GS-1020/final-link', {
    as: 'u-thao',
    body: { finalFileUrl: 'https://drive.example.com/gs-1020' },
  });
  await api.call('POST', '/bookings/GS-1020/receive');
  const detail = await api.detail('GS-1020');
  assert.equal(detail.status, 'Hoàn thành');
  assert.equal(detail.finalFileUrl, 'https://drive.example.com/gs-1020');
  assert.equal(detail.payments.filter((p) => p.type === 'remaining')[0].status, 'Đã thanh toán');
  assert.equal((await api.list())[0].status, 'Hoàn thành');
});

test('cancelled bookings remain visible without active reminders', async (t) => {
  const api = await startMock(t);
  await api.create();
  await api.call('POST', '/admin/bookings/GS-1024/cancel', { as: 'u-thao' });
  assert.equal((await api.detail('GS-1024')).status, 'Đã hủy');
  assert.equal((await api.list())[0].status, 'Đã hủy');
  assert.ok(
    !(await api.call('GET', '/reminders')).reminders.some((r) => r.bookingCode === 'GS-1024'),
  );
});

test('slow, error with Retry and empty modes preserve stored booking data', async (t) => {
  const api = await startMock(t);
  const before = await api.detail('GS-1020');
  assert.deepEqual(await api.list('?mode=empty'), []);
  const empty = await api.detail('GS-1020', '?mode=empty');
  assert.equal(empty.code, before.code);
  assert.equal(empty.price, before.price);
  assert.deepEqual(empty.items, []);
  assert.deepEqual(empty.payments, []);
  for (const path of ['/bookings?mode=error', '/bookings/GS-1020?mode=error']) {
    const answer = await api.send('GET', path);
    assert.equal(answer.status, 500);
    assert.equal(answer.json.error.code, 'INTERNAL');
  }
  assert.deepEqual(await api.detail('GS-1020'), before);
  const started = Date.now();
  assert.deepEqual(await api.detail('GS-1020', '?mode=slow'), before);
  assert.ok(Date.now() - started >= 1900);
  assert.deepEqual((await api.list())[0], before);
});

for (const path of ['/bookings', '/bookings/GS-1020']) {
  for (const [name, raw] of [
    ['spaces', '   '],
    ['tabs and newlines', '\t\r\n'],
  ]) {
    test(`GET booking body: ${path} rejects JSON containing only ${name}`, async (t) => {
      const api = await startMock(t);
      const answer = await api.send('GET', path, { raw });
      assert.equal(answer.status, 400);
      assert.deepEqual(answer.json, {
        error: {
          code: 'VALIDATION_FAILED',
          message: 'Nội dung gửi lên không phải JSON hợp lệ.',
        },
      });
    });
  }
}

test('GET booking body: empty bodies, explicit JSON and auth priority retain their behavior', async (t) => {
  const api = await startMock(t);
  const before = await api.detail('GS-1020');
  for (const path of ['/bookings', '/bookings/GS-1020']) {
    const empty = await api.call('GET', path, { raw: '' });
    const absent = await api.call('GET', path);
    assert.deepEqual(empty, absent);
    for (const raw of ['{}', 'null', '[]', '"text"', '0', 'false']) {
      const explicit = await api.send('GET', path, { raw });
      assert.equal(explicit.status, 400);
      assert.equal(explicit.json.error.message, 'Dữ liệu chưa hợp lệ.');
      assert.equal(explicit.json.error.details.fields.body, 'Không gửi nội dung cho thao tác này.');
    }
    for (const raw of ['   ', '\t\r\n']) {
      for (const [as, status, code] of [
        [null, 401, 'UNAUTHENTICATED'],
        ['u-not-a-user', 401, 'UNAUTHENTICATED'],
        ['u-thao', 403, 'FORBIDDEN'],
        ['u-mai', 403, 'FORBIDDEN'],
        ['u-tuan', 403, 'FORBIDDEN'],
        ['u-superadmin', 403, 'FORBIDDEN'],
      ]) {
        const answer = await api.send('GET', path, { raw, as });
        assert.equal(answer.status, status);
        assert.equal(answer.json.error.code, code);
      }
    }
  }
  assert.deepEqual(await api.detail('GS-1020'), before);
  assert.deepEqual(await api.list(), [before]);
});
