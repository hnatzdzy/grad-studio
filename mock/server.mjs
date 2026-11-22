// GradStudio mock API for PA#3. Node built-in modules only (AGENTS.md §2).
// Every endpoint here is written in docs/api/ first; the examples there are the spec.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3001;
const MODES = ['normal', 'slow', 'error', 'empty'];
const DELAY_MS = { normal: 150, slow: 2000, error: 150, empty: 150 };
const MAX_BODY_BYTES = 1_000_000;
const defaultMode = MODES.includes(process.env.MOCK_MODE) ? process.env.MOCK_MODE : 'normal';

// mock/data/*.json, read once at start from the folder next to this file.
// The mock keeps every change in memory, so a restart starts over.
function loadData() {
  const dir = path.join(here, 'data');
  const data = {};
  if (!fs.existsSync(dir)) return data;
  for (const file of fs.readdirSync(dir)) {
    if (!file.endsWith('.json')) continue;
    data[path.basename(file, '.json')] = JSON.parse(fs.readFileSync(path.join(dir, file), 'utf8'));
  }
  return data;
}

const data = loadData();

// --- Answers ---

function apiError(status, code, message, details) {
  const error = { code, message };
  if (details) error.details = details;
  return { status, body: { error } };
}

const unauthenticated = () => apiError(401, 'UNAUTHENTICATED', 'Bạn cần đăng nhập.');
const forbidden = () => apiError(403, 'FORBIDDEN', 'Bạn không có quyền thực hiện thao tác này.');
const internal = () => apiError(500, 'INTERNAL', 'Có lỗi xảy ra, vui lòng thử lại.');
const notFound = () => apiError(404, 'NOT_FOUND', 'Không tìm thấy đường dẫn này.');

// Mode `empty`: every list in an answer becomes [], also lists inside objects.
function emptyLists(value) {
  if (Array.isArray(value)) return [];
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, emptyLists(item)]));
  }
  return value;
}

// --- Who is asking ---

// The mock's token is `token-<user id>`, so it still works after a restart.
function userFromRequest(req) {
  const match = /^Bearer (\S+)$/.exec(req.headers.authorization || '');
  if (!match || !match[1].startsWith('token-')) return null;
  const id = match[1].slice('token-'.length);
  return (data.users?.users || []).find((user) => user.id === id) || null;
}

// --- Routes ---
// One entry per endpoint of docs/api/: method, path, the roles that may call it
// (`null` = anyone) and a handler that returns { status, body }.
const routes = [];

/// auth.md: sign in and the current user.
const ALL_ROLES = ['customer', 'staff', 'admin', 'superadmin'];
const EMAIL_FORM = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const UNKNOWN_FIELD = 'Trường này không được hỗ trợ.';

const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
const publicUser = ({ id, name, role }) => ({ id, name, role });

function validationFailed(fields) {
  return apiError(400, 'VALIDATION_FAILED', 'Dữ liệu chưa hợp lệ.', { fields });
}

// A field that is missing, empty or not a string counts as missing.
function loginFields(body) {
  const fields = {};
  const { email, password } = body;
  if (typeof email !== 'string' || email === '') fields.email = 'Nhập e-mail.';
  else if (email.length > 254) fields.email = 'E-mail tối đa 254 ký tự.';
  else if (!EMAIL_FORM.test(email)) fields.email = 'E-mail không đúng định dạng.';
  if (typeof password !== 'string' || password === '') fields.password = 'Nhập mật khẩu.';
  else if (password.length > 100) fields.password = 'Mật khẩu tối đa 100 ký tự.';
  for (const key of Object.keys(body)) {
    if (key !== 'email' && key !== 'password') fields[key] = UNKNOWN_FIELD;
  }
  return fields;
}

routes.push({
  method: 'POST',
  path: '/api/auth/login',
  roles: null,
  handler({ body }) {
    if (!isObject(body)) {
      return validationFailed({ email: 'Nhập e-mail.', password: 'Nhập mật khẩu.' });
    }
    const fields = loginFields(body);
    if (Object.keys(fields).length > 0) return validationFailed(fields);
    const user = (data.users?.users || []).find(
      (u) => u.email === body.email.toLowerCase() && u.password === body.password,
    );
    // The same answer for a wrong password and for an e-mail that does not exist.
    if (!user) return apiError(401, 'UNAUTHENTICATED', 'Email hoặc mật khẩu không đúng.');
    return { status: 200, body: { token: `token-${user.id}`, user: publicUser(user) } };
  },
});

routes.push({
  method: 'GET',
  path: '/api/auth/me',
  roles: ALL_ROLES,
  handler: ({ user }) => ({ status: 200, body: { user: publicUser(user) } }),
});

// --- Server ---

function modeOf(url) {
  const asked = url.searchParams.get('mode');
  return MODES.includes(asked) ? asked : defaultMode;
}

function readBody(req) {
  return new Promise((resolve) => {
    const chunks = [];
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size <= MAX_BODY_BYTES) chunks.push(chunk);
    });
    req.on('end', () =>
      resolve({ text: Buffer.concat(chunks).toString('utf8'), tooLarge: size > MAX_BODY_BYTES }),
    );
    req.on('error', () => resolve({ text: '', tooLarge: false }));
  });
}

function respond(req, url, mode, raw) {
  const isSignIn = req.method === 'POST' && url.pathname === '/api/auth/login';
  if (mode === 'error' && !isSignIn) return internal();

  const route = routes.find((r) => r.method === req.method && r.path === url.pathname);
  if (!route) return notFound();

  let user = null;
  if (route.roles) {
    user = userFromRequest(req);
    if (!user) return unauthenticated();
    if (!route.roles.includes(user.role)) return forbidden();
  }

  let body;
  if (raw.tooLarge) {
    return apiError(400, 'VALIDATION_FAILED', 'Nội dung gửi lên quá lớn.');
  }
  if (raw.text.trim() !== '') {
    try {
      body = JSON.parse(raw.text);
    } catch {
      return apiError(400, 'VALIDATION_FAILED', 'Nội dung gửi lên không phải JSON hợp lệ.');
    }
  }

  let result;
  try {
    result = route.handler({ user, body, url });
  } catch {
    return internal();
  }
  if (mode === 'empty' && result.status < 400) return { ...result, body: emptyLists(result.body) };
  return result;
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  const mode = modeOf(url);
  const raw = await readBody(req);
  await new Promise((resolve) => setTimeout(resolve, DELAY_MS[mode]));
  const { status, body } = respond(req, url, mode, raw);
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(body));
  console.info(`${req.method} ${url.pathname} ${status}`);
});

server.listen(PORT, () => {
  console.info(`GradStudio mock on http://localhost:${PORT} (mode ${defaultMode})`);
});
