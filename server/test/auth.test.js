import { after, before, beforeEach, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { seed } from '../db/seed/index.js';
import { seededTestDb, startTestServer, testJwtSecret, tokenFor } from './helpers/index.js';

const INVALID = 'Dữ liệu chưa hợp lệ.';
const WRONG_CREDENTIALS = {
  error: { code: 'UNAUTHENTICATED', message: 'Email hoặc mật khẩu không đúng.' },
};
const SIGN_IN_FIRST = { error: { code: 'UNAUTHENTICATED', message: 'Bạn cần đăng nhập.' } };

const NEW_CUSTOMER = {
  name: 'Nguyễn Minh An',
  email: 'an.auth@example.test',
  phone: '0912345678',
  password: 'kyyeu2026',
};

describe('auth', () => {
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

  const login = (body) => server.request('POST', '/api/auth/login', { body });
  const register = (body) => server.request('POST', '/api/auth/register', { body });
  const fieldsOf = (res) => res.body.error.details.fields;

  describe('POST /api/auth/login', () => {
    test('auth: linh signs in with demo1234 and gets a token that expires within 24 hours', async () => {
      const res = await login({ email: 'linh@gradstudio.test', password: 'demo1234' });
      assert.equal(res.status, 200);
      assert.deepEqual(res.body.user, { id: 'u-linh', name: 'Nguyễn Thùy Linh', role: 'customer' });
      const claims = jwt.verify(res.body.token, testJwtSecret, { algorithms: ['HS256'] });
      assert.equal(claims.sub, 'u-linh');
      assert.equal(claims.role, 'customer');
      assert.ok(claims.exp - claims.iat <= 24 * 60 * 60, 'expires within 24 hours');
      const me = await server.request('GET', '/api/auth/me', { token: res.body.token });
      assert.equal(me.status, 200);
    });

    test('auth: each of the seven demo accounts signs in with its role', async () => {
      const roles = {
        linh: 'customer',
        customer2: 'customer',
        thao: 'admin',
        mai: 'staff',
        tuan: 'staff',
        staff3: 'staff',
        superadmin: 'superadmin',
      };
      for (const [name, role] of Object.entries(roles)) {
        const res = await login({ email: `${name}@gradstudio.test`, password: 'demo1234' });
        assert.equal(res.status, 200, name);
        assert.deepEqual([res.body.user.id, res.body.user.role], [`u-${name}`, role]);
      }
    });

    test('auth: a wrong password and an e-mail that does not exist get exactly the same 401', async () => {
      const wrong = await login({ email: 'linh@gradstudio.test', password: 'wrong-password' });
      const nobody = await login({ email: 'nobody@gradstudio.test', password: 'demo1234' });
      assert.equal(wrong.status, 401);
      assert.equal(nobody.status, 401);
      assert.deepEqual(wrong.body, WRONG_CREDENTIALS);
      assert.deepEqual(nobody.body, WRONG_CREDENTIALS);
    });

    test('auth: a locked Admin gets the same 401 as a wrong password', async () => {
      const res = await login({ email: 'khoi@gradstudio.test', password: 'demo1234' });
      assert.equal(res.status, 401);
      assert.deepEqual(res.body, WRONG_CREDENTIALS);
    });

    test('auth: a successful sign-in records last_login_at; a failed one does not', async () => {
      await login({ email: 'thao@gradstudio.test', password: 'nope-1234' });
      const before = await db.query("SELECT last_login_at FROM users WHERE id = 'u-thao'");
      assert.equal(before.rows[0].last_login_at, null);
      await login({ email: 'thao@gradstudio.test', password: 'demo1234' });
      const after = await db.query("SELECT last_login_at FROM users WHERE id = 'u-thao'");
      assert.ok(after.rows[0].last_login_at instanceof Date);
    });

    test('auth: a body that breaks the limits gets one message per field', async () => {
      const example = await login({ email: 'khong-phai-email', password: '' });
      assert.equal(example.status, 400);
      assert.deepEqual(example.body, {
        error: {
          code: 'VALIDATION_FAILED',
          message: INVALID,
          details: {
            fields: { email: 'E-mail không đúng định dạng.', password: 'Nhập mật khẩu.' },
          },
        },
      });
      assert.deepEqual(fieldsOf(await login({})), {
        email: 'Nhập e-mail.',
        password: 'Nhập mật khẩu.',
      });
      const long = await login({ email: `${'a'.repeat(250)}@x.vn`, password: 'p'.repeat(101) });
      assert.deepEqual(fieldsOf(long), {
        email: 'E-mail tối đa 254 ký tự.',
        password: 'Mật khẩu tối đa 100 ký tự.',
      });
      const extra = await login({
        email: 'linh@gradstudio.test',
        password: 'demo1234',
        role: 'admin',
      });
      assert.deepEqual(fieldsOf(extra), { role: 'Trường này không được hỗ trợ.' });
    });

    test('auth: a body that is not valid JSON is refused with its own message', async () => {
      const res = await server.request('POST', '/api/auth/login', {
        rawBody: '{"email": ',
        headers: { 'Content-Type': 'application/json' },
      });
      assert.equal(res.status, 400);
      assert.equal(res.body.error.message, 'Nội dung gửi lên không phải JSON hợp lệ.');
    });
  });

  describe('POST /api/auth/register', () => {
    test('auth: a new customer is created, stored with a bcrypt hash, and can sign in', async () => {
      const res = await register(NEW_CUSTOMER);
      assert.equal(res.status, 201);
      assert.deepEqual(Object.keys(res.body), ['user']);
      assert.deepEqual(Object.keys(res.body.user).sort(), ['id', 'name', 'role']);
      assert.equal(res.body.user.name, 'Nguyễn Minh An');
      assert.equal(res.body.user.role, 'customer');

      const { rows } = await db.query('SELECT * FROM users WHERE id = $1', [res.body.user.id]);
      assert.equal(rows[0].email, 'an.auth@example.test');
      assert.equal(rows[0].phone, '0912345678');
      assert.equal(rows[0].role, 'customer');
      assert.notEqual(rows[0].password_hash, 'kyyeu2026');
      assert.ok(await bcrypt.compare('kyyeu2026', rows[0].password_hash));

      const signedIn = await login({ email: 'an.auth@example.test', password: 'kyyeu2026' });
      assert.equal(signedIn.status, 200);
      assert.deepEqual(signedIn.body.user, res.body.user);
    });

    test('auth: names, e-mails and phones are trimmed and the e-mail is stored lower case', async () => {
      const res = await register({
        name: '  Trần Bình  ',
        email: '  Binh.Tran@Example.TEST ',
        phone: ' 0987654321 ',
        password: 'matkhau99',
      });
      assert.equal(res.status, 201);
      assert.equal(res.body.user.name, 'Trần Bình');
      const { rows } = await db.query('SELECT email, phone FROM users WHERE id = $1', [
        res.body.user.id,
      ]);
      assert.deepEqual(rows[0], { email: 'binh.tran@example.test', phone: '0987654321' });
    });

    test('auth: an e-mail already used, whatever its case, is refused', async () => {
      assert.equal((await register(NEW_CUSTOMER)).status, 201);
      const again = await register({
        name: 'Khách khác',
        email: 'AN.AUTH@example.test',
        phone: '0987654321',
        password: 'kyyeu2026',
      });
      assert.equal(again.status, 400);
      assert.deepEqual(fieldsOf(again), { email: 'E-mail này đã được dùng.' });
      const demo = await register({ ...NEW_CUSTOMER, email: 'THAO@gradstudio.test' });
      assert.deepEqual(fieldsOf(demo), { email: 'E-mail này đã được dùng.' });
    });

    test('auth: the role never comes from the body, and nothing is created when it is sent', async () => {
      const res = await register({
        ...NEW_CUSTOMER,
        email: 'not-created@example.test',
        role: 'admin',
      });
      assert.equal(res.status, 400);
      assert.deepEqual(fieldsOf(res), { role: 'Trường này không được hỗ trợ.' });
      for (const field of ['id', 'token', 'confirm', 'constructor', 'toString']) {
        const refused = await register({ ...NEW_CUSTOMER, [field]: 'x' });
        assert.deepEqual(fieldsOf(refused), { [field]: 'Trường này không được hỗ trợ.' }, field);
      }
      const { rowCount } = await db.query("SELECT 1 FROM users WHERE email LIKE '%example.test'");
      assert.equal(rowCount, 0);
    });

    test('auth: every field message of the register table', async () => {
      assert.deepEqual(fieldsOf(await register({})), {
        name: 'Nhập họ và tên.',
        email: 'Nhập e-mail.',
        phone: 'Nhập số điện thoại.',
        password: 'Nhập mật khẩu.',
      });
      assert.deepEqual(
        fieldsOf(await register({ name: '   ', email: '  ', phone: ' ', password: '' })),
        {
          name: 'Nhập họ và tên.',
          email: 'Nhập e-mail.',
          phone: 'Nhập số điện thoại.',
          password: 'Nhập mật khẩu.',
        },
      );
      assert.deepEqual(
        fieldsOf(
          await register({
            name: 'x'.repeat(101),
            email: `${'a'.repeat(250)}@x.vn`,
            phone: '091234567',
            password: 'short1',
          }),
        ),
        {
          name: 'Họ và tên tối đa 100 ký tự.',
          email: 'E-mail tối đa 254 ký tự.',
          phone: 'Số điện thoại gồm 10 chữ số, bắt đầu bằng 0.',
          password: 'Mật khẩu phải từ 8 đến 100 ký tự.',
        },
      );
      assert.deepEqual(
        fieldsOf(
          await register({
            name: 'An',
            email: 'khong-phai-email',
            phone: '1912345678',
            password: 'chicochu',
          }),
        ),
        {
          email: 'E-mail không đúng định dạng.',
          phone: 'Số điện thoại gồm 10 chữ số, bắt đầu bằng 0.',
          password: 'Mật khẩu cần có cả chữ và số.',
        },
      );
      assert.deepEqual(fieldsOf(await register({ ...NEW_CUSTOMER, password: '12345678' })), {
        password: 'Mật khẩu cần có cả chữ và số.',
      });
      assert.deepEqual(fieldsOf(await register({ ...NEW_CUSTOMER, name: 5, phone: 912345678 })), {
        name: 'Nhập họ và tên.',
        phone: 'Nhập số điện thoại.',
      });
    });

    test('auth: a body that is not an object, not JSON, only spaces or too large is refused', async () => {
      const array = await server.request('POST', '/api/auth/register', {
        rawBody: '[]',
        headers: { 'Content-Type': 'application/json' },
      });
      assert.equal(array.status, 400);
      assert.equal(array.body.error.message, INVALID);
      for (const rawBody of ['{"name":', '   ']) {
        const res = await server.request('POST', '/api/auth/register', {
          rawBody,
          headers: { 'Content-Type': 'application/json' },
        });
        assert.equal(res.status, 400, JSON.stringify(rawBody));
        assert.equal(res.body.error.message, 'Nội dung gửi lên không phải JSON hợp lệ.');
      }
      const large = await register({ ...NEW_CUSTOMER, name: 'x'.repeat(200 * 1024) });
      assert.equal(large.status, 400);
      assert.equal(large.body.error.message, 'Nội dung gửi lên quá lớn.');
    });
  });

  describe('GET /api/auth/me', () => {
    test('auth: me answers who the token belongs to', async () => {
      const res = await server.request('GET', '/api/auth/me', { token: tokenFor('linh') });
      assert.equal(res.status, 200);
      assert.deepEqual(res.body, {
        user: { id: 'u-linh', name: 'Nguyễn Thùy Linh', role: 'customer' },
      });
      const admin = await server.request('GET', '/api/auth/me', { token: tokenFor('superadmin') });
      assert.deepEqual(admin.body.user, {
        id: 'u-superadmin',
        name: 'Quản trị hệ thống',
        role: 'superadmin',
      });
    });

    test('auth: no token, an unknown token, a locked account or an account that is gone get the same 401', async () => {
      const gone = jwt.sign({ sub: 'u-nobody', role: 'customer' }, testJwtSecret, {
        expiresIn: '1h',
      });
      const locked = jwt.sign({ sub: 'u-khoi', role: 'admin' }, testJwtSecret, { expiresIn: '1h' });
      for (const [label, headers] of [
        ['no token', {}],
        ['not a token', { Authorization: 'Bearer not-a-real-token' }],
        ['account gone', { Authorization: `Bearer ${gone}` }],
        ['locked Admin', { Authorization: `Bearer ${locked}` }],
      ]) {
        const res = await server.request('GET', '/api/auth/me', { headers });
        assert.equal(res.status, 401, label);
        assert.deepEqual(res.body, SIGN_IN_FIRST, label);
      }
    });
  });
});
