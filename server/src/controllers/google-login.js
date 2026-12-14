import { validationFailed } from '../errors.js';
import { begin, authenticate } from '../services/google-login.js';

const path = '/api/auth/google';
function validate(req, res) {
  res.set('Cache-Control', 'private, no-store');
  if (Object.keys(req.query).length || req.get('sec-fetch-site') === 'cross-site')
    throw validationFailed();
}
export async function challenge(req, res) {
  validate(req, res);
  if (
    req.body !== undefined ||
    Number(req.get('content-length')) > 0 ||
    req.get('transfer-encoding')
  )
    throw validationFailed();
  const { data, browser } = await begin(req.app.locals);
  if (browser)
    res.cookie('googleLogin', browser, {
      path,
      httpOnly: true,
      sameSite: 'lax',
      secure: req.secure,
      maxAge: 600000,
    });
  res.json(data);
}
function parse(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw validationFailed();
  const fields = Object.create(null);
  for (const field of Object.keys(body)) {
    if (!['credential', 'name', 'phone', 'password'].includes(field))
      fields[field] = 'Trường này không được hỗ trợ.';
  }
  const { credential, password, name, phone } = body;
  if (typeof credential !== 'string' || !credential || credential.length > 8192)
    fields.credential = 'Thiếu thông tin đăng nhập Google.';
  const profile = name !== undefined || phone !== undefined;
  if (profile) {
    if (typeof name !== 'string' || !name.trim() || name.trim().length > 100 || name.includes('\0'))
      fields.name = 'Nhập họ và tên tối đa 100 ký tự.';
    if (typeof phone !== 'string' || !/^0[0-9]{9}$/.test(phone.trim()))
      fields.phone = 'Số điện thoại gồm 10 chữ số, bắt đầu bằng 0.';
  }
  if (
    password !== undefined &&
    (profile || typeof password !== 'string' || !password || password.length > 100)
  )
    fields.password = 'Mật khẩu không hợp lệ.';
  if (Object.keys(fields).length) throw validationFailed(fields);
  return { credential, name: name?.trim(), phone: phone?.trim(), password };
}
export async function login(req, res) {
  validate(req, res);
  const input = parse(req.body);
  const browser = req.get('cookie')?.match(/(?:^|; *)googleLogin=([\w-]{43})(?:;|$)/)?.[1];
  const result = await authenticate(req.app.locals, browser, input);
  if (!result.step) res.clearCookie('googleLogin', { path });
  res.status(result.step ? 202 : 200).json(result);
}
