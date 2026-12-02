import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { after, before, test } from 'node:test';

let mock;
let origin;
const valid = {
  name: 'Nguyễn Minh An',
  email: 'auth.customer@example.test',
  phone: '0912345678',
  password: 'kyyeu2026',
};

before(async () => {
  mock = spawn(process.execPath, ['mock/server.mjs'], {
    cwd: new URL('../../', import.meta.url),
    env: { ...process.env, PORT: '0', MOCK_MODE: 'normal' },
    stdio: ['ignore', 'pipe', 'pipe'],
    windowsHide: true,
  });
  origin = await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(Error('Mock startup timed out')), 15000);
    let output = '';
    mock.on('error', reject);
    mock.stdout.on('data', (chunk) => {
      output += chunk;
      const match = output.match(/http:\/\/localhost:\d+/);
      if (match) {
        clearTimeout(timer);
        resolve(match[0]);
      }
    });
    mock.stderr.on('data', (chunk) => reject(Error(String(chunk))));
  });
});
after(async () => {
  if (mock && mock.exitCode === null) {
    const exited = once(mock, 'exit');
    mock.kill();
    await exited;
  }
});

async function call(path, body, token) {
  const response = await fetch(origin + '/api' + path, {
    method: body === undefined ? 'GET' : 'POST',
    headers: {
      ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { status: response.status, data: await response.json() };
}

test('registration creates a customer usable by existing login, me and booking APIs', async () => {
  const result = await call('/auth/register', {
    ...valid,
    name: `  ${valid.name}  `,
    email: `  ${valid.email.toUpperCase()}  `,
    phone: ` ${valid.phone} `,
  });
  assert.equal(result.status, 201);
  assert.match(result.data.user.id, /^u-customer-/);
  assert.deepEqual(Object.keys(result.data).sort(), ['user']);
  assert.deepEqual(result.data.user, {
    id: result.data.user.id,
    name: valid.name,
    role: 'customer',
  });
  const login = await call('/auth/login', { email: valid.email, password: valid.password });
  assert.equal(login.status, 200);
  assert.deepEqual(login.data.user, result.data.user);
  assert.deepEqual(
    (await call('/auth/me', undefined, login.data.token)).data.user,
    result.data.user,
  );
  const bookings = await call('/bookings', undefined, login.data.token);
  assert.equal(bookings.status, 200);
  assert.deepEqual(bookings.data.bookings, []);
  assert.equal((await call('/admin/accounts', undefined, login.data.token)).status, 403);
  assert.equal((await call('/auth/me', undefined, 'expired-token')).status, 401);
});

test('duplicate e-mail is rejected across all roles, ignoring case, without changing credentials', async () => {
  for (const email of [
    valid.email,
    'THAO@gradstudio.test',
    'TUAN@gradstudio.test',
    'SUPERADMIN@gradstudio.test',
  ]) {
    const r = await call('/auth/register', { ...valid, email });
    assert.equal(r.status, 400);
    assert.equal(r.data.error.code, 'VALIDATION_FAILED');
    assert.deepEqual(r.data.error.details.fields, { email: 'E-mail này đã được dùng.' });
  }
  const r = await call('/auth/login', { email: valid.email, password: 'wrong-password' });
  assert.equal(r.status, 401);
});

test('invalid registration fields and privilege injection never create an account', async () => {
  const cases = [
    ['name', ' ', 'Nhập họ và tên.'],
    ['name', 'a'.repeat(101), 'Họ và tên tối đa 100 ký tự.'],
    ['email', 'not-email', 'E-mail không đúng định dạng.'],
    ['email', 'a'.repeat(250) + '@test.test', 'E-mail tối đa 254 ký tự.'],
    ['phone', '1912345678', 'Số điện thoại gồm 10 chữ số, bắt đầu bằng 0.'],
    ['phone', 912345678, 'Nhập số điện thoại.'],
    ['password', '', 'Nhập mật khẩu.'],
    ['password', 'ab12', 'Mật khẩu phải từ 8 đến 100 ký tự.'],
    ['password', 'a1'.repeat(51), 'Mật khẩu phải từ 8 đến 100 ký tự.'],
    ['password', 'abcdefgh', 'Mật khẩu cần có cả chữ và số.'],
    ['password', '12345678', 'Mật khẩu cần có cả chữ và số.'],
    ['role', 'superadmin', 'Trường này không được hỗ trợ.'],
    ['__proto__', 'admin', 'Trường này không được hỗ trợ.'],
    ['id', 'u-thao', 'Trường này không được hỗ trợ.'],
    ['confirm', valid.password, 'Trường này không được hỗ trợ.'],
  ];
  for (const [key, value, message] of cases) {
    const input = { ...valid, email: 'invalid-registration@example.test', [key]: value };
    const r = await call('/auth/register', input, 'token-u-superadmin');
    assert.equal(r.status, 400, key);
    assert.equal(r.data.error.details.fields[key], message, key);
  }
  assert.equal(
    (
      await call('/auth/login', {
        email: 'invalid-registration@example.test',
        password: valid.password,
      })
    ).status,
    401,
  );
  for (const body of [null, [], 'text', {}]) {
    const r = await call('/auth/register', body);
    assert.equal(r.status, 400);
    assert.deepEqual(Object.keys(r.data.error.details.fields).sort(), [
      'email',
      'name',
      'password',
      'phone',
    ]);
  }
  const malformed = await fetch(origin + '/api/auth/register', { method: 'POST', body: ' \t\n' });
  assert.equal(malformed.status, 400);
  assert.equal((await malformed.json()).error.message, 'Nội dung gửi lên không phải JSON hợp lệ.');
});

test('simultaneous registration of one address creates only one customer', async () => {
  const input = { ...valid, email: 'concurrent.auth@example.test' };
  const results = await Promise.all([call('/auth/register', input), call('/auth/register', input)]);
  assert.deepEqual(results.map((r) => r.status).sort(), [201, 400]);
  assert.equal(results.find((r) => r.status === 201).data.user.role, 'customer');
});

test('error creates nothing, empty keeps the object and slow delays registration', async () => {
  const input = { ...valid, email: 'error.auth@example.test' };
  assert.equal((await call('/auth/register?mode=error', input)).status, 500);
  assert.equal(
    (await call('/auth/login', { email: input.email, password: input.password })).status,
    401,
  );
  const empty = await call('/auth/register?mode=empty', {
    ...valid,
    email: 'empty.auth@example.test',
  });
  assert.equal(empty.status, 201);
  assert.equal(empty.data.user.role, 'customer');
  const start = Date.now();
  const slow = await call('/auth/register?mode=slow', {
    ...valid,
    email: 'slow.auth@example.test',
  });
  assert.equal(slow.status, 201);
  assert.ok(Date.now() - start >= 1800);
});

test('the existing demo roles and generic credential failure remain unchanged', async () => {
  for (const [name, role] of [
    ['linh', 'customer'],
    ['thao', 'admin'],
    ['mai', 'staff'],
    ['tuan', 'staff'],
    ['superadmin', 'superadmin'],
  ]) {
    const r = await call('/auth/login', { email: name + '@gradstudio.test', password: 'demo1234' });
    assert.equal(r.status, 200);
    assert.equal(r.data.user.role, role);
    assert.equal((await call('/auth/me', undefined, r.data.token)).data.user.id, r.data.user.id);
  }
  const wrong = await call('/auth/login', { email: valid.email, password: 'wrong-password' });
  const absent = await call('/auth/login', {
    email: 'absent@example.test',
    password: 'wrong-password',
  });
  assert.deepEqual(wrong, absent);
});
