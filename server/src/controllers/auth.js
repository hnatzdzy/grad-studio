// Parses the requests of docs/api/auth.md, with the field messages of its tables, and shapes the
// answers. The rules live in services/auth.js.
import { validationFailed } from '../errors.js';
import * as auth from '../services/auth.js';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE = /^0[0-9]{9}$/;
const UNSUPPORTED = 'Trường này không được hỗ trợ.';

const isText = (value) => typeof value === 'string';
const isPlainObject = (value) =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

// The body must be a JSON object; every key not in `allowed` is refused, whatever its name.
function readBody(req, allowed) {
  if (req.is('json') === false) {
    throw validationFailed({}, 'Nội dung gửi lên không phải JSON hợp lệ.');
  }
  const body = req.body ?? {};
  if (!isPlainObject(body)) throw validationFailed({});
  const fields = {};
  for (const key of Object.keys(body)) {
    if (!allowed.includes(key)) fields[key] = UNSUPPORTED;
  }
  return { body, fields };
}

const ctxOf = (req) => ({
  db: req.app.locals.db,
  now: req.app.locals.now,
  config: req.app.locals.config,
});

/** POST /api/auth/login */
export async function login(req, res) {
  const { body, fields } = readBody(req, ['email', 'password']);
  const { email, password } = body;
  if (!isText(email) || email === '') fields.email = 'Nhập e-mail.';
  else if (email.length > 254) fields.email = 'E-mail tối đa 254 ký tự.';
  else if (!EMAIL.test(email)) fields.email = 'E-mail không đúng định dạng.';
  if (!isText(password) || password === '') fields.password = 'Nhập mật khẩu.';
  else if (password.length > 100) fields.password = 'Mật khẩu tối đa 100 ký tự.';
  if (Object.keys(fields).length > 0) throw validationFailed(fields);

  res.json(await auth.signIn(ctxOf(req), { email, password }));
}

/** POST /api/auth/register */
export async function register(req, res) {
  const { body, fields } = readBody(req, ['name', 'email', 'phone', 'password']);
  const name = isText(body.name) ? body.name.trim() : '';
  const email = isText(body.email) ? body.email.trim() : '';
  const phone = isText(body.phone) ? body.phone.trim() : '';
  const { password } = body;

  if (name === '') fields.name = 'Nhập họ và tên.';
  else if (name.length > 100) fields.name = 'Họ và tên tối đa 100 ký tự.';
  if (email === '') fields.email = 'Nhập e-mail.';
  else if (email.length > 254) fields.email = 'E-mail tối đa 254 ký tự.';
  else if (!EMAIL.test(email)) fields.email = 'E-mail không đúng định dạng.';
  if (phone === '') fields.phone = 'Nhập số điện thoại.';
  else if (!PHONE.test(phone)) fields.phone = 'Số điện thoại gồm 10 chữ số, bắt đầu bằng 0.';
  if (!isText(password) || password === '') fields.password = 'Nhập mật khẩu.';
  else if (password.length < 8 || password.length > 100) {
    fields.password = 'Mật khẩu phải từ 8 đến 100 ký tự.';
  } else if (!/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
    fields.password = 'Mật khẩu cần có cả chữ và số.';
  }
  if (Object.keys(fields).length > 0) throw validationFailed(fields);

  const user = await auth.register(ctxOf(req), {
    name,
    email: email.toLowerCase(),
    phone,
    password,
  });
  res.status(201).json({ user });
}

/** GET /api/auth/me */
export async function me(req, res) {
  res.json({ user: await auth.currentUser(ctxOf(req), req.user.id) });
}
