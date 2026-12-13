// Minimal HTTP fixture for the non-JSON gate probe. No database, no gateway, no npm package.
// One process serves one scenario (SCENARIO env); PORT=0 picks a free port, printed as JSON.
import http from 'node:http';
import { ICS, ICS_WRONG, JPEG, OTHER_JPEG } from './fixture-data.mjs';
import { URL } from 'node:url';
import process from 'node:process';
import console from 'node:console';

const scenario = process.env.SCENARIO || 'base';

const json = (res, status, body, type = 'application/json; charset=utf-8') => {
  res.writeHead(status, { 'Content-Type': type });
  res.end(typeof body === 'string' ? body : JSON.stringify(body));
};
const error = (res, status, code, message) =>
  json(res, status, { error: { code, message, details: {} } });
const who = (req) => {
  const m = /^Bearer token-(\S+)$/.exec(req.headers.authorization || '');
  return m ? m[1] : null;
};

const booking = () => {
  const b = {
    code: 'GS-1024',
    status: 'Đã đặt lịch',
    price: 1800000,
    deposit: 540000,
    remaining: 1260000,
  };
  if (scenario === 'json-amount') b.deposit = 54000;
  if (scenario === 'json-missing') delete b.remaining;
  if (scenario === 'json-extra') b.internalNote = 'x';
  return { booking: b };
};

function preview(res) {
  const headers = { 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' };
  if (scenario === 'jpeg-404') return error(res, 404, 'NOT_FOUND', 'Không tìm thấy ảnh này.');
  if (scenario === 'jpeg-hang') return; // never answers
  if (scenario === 'jpeg-empty') {
    res.writeHead(200, { ...headers, 'Content-Type': 'image/jpeg' });
    return res.end();
  }
  if (scenario === 'jpeg-html') {
    res.writeHead(200, { ...headers, 'Content-Type': 'text/html; charset=utf-8' });
    return res.end('<!doctype html><title>x</title><p>not an image</p>');
  }
  if (scenario === 'jpeg-json')
    return json(res, 200, { photo: { photoId: 'ph-GS-1020-001', url: '/x.jpg' } });
  const type = scenario === 'jpeg-wrong-ctype' ? 'application/octet-stream' : 'image/jpeg';
  res.writeHead(200, { ...headers, 'Content-Type': type });
  res.end(scenario === 'jpeg-other-bytes' ? OTHER_JPEG : JPEG);
}

function calendar(req, res) {
  if (!who(req)) return error(res, 401, 'UNAUTHENTICATED', 'Bạn cần đăng nhập.');
  if (scenario === 'ics-404') return error(res, 404, 'NOT_FOUND', 'Không tìm thấy booking này.');
  const headers = {
    'Content-Disposition': 'attachment; filename="GS-1020.ics"',
    'Cache-Control': 'private, no-store',
    'X-Content-Type-Options': 'nosniff',
  };
  if (scenario === 'ics-empty') {
    res.writeHead(200, { ...headers, 'Content-Type': 'text/calendar; charset=utf-8' });
    return res.end();
  }
  if (scenario === 'ics-json') return json(res, 200, { calendar: { code: 'GS-1020' } });
  const type =
    scenario === 'ics-wrong-ctype' ? 'text/plain; charset=utf-8' : 'text/calendar; charset=utf-8';
  res.writeHead(200, { ...headers, 'Content-Type': type });
  res.end(scenario === 'ics-wrong-content' ? ICS_WRONG : ICS);
}

function receipt(res) {
  res.writeHead(200, { 'Content-Type': 'application/pdf' });
  res.end('%PDF-1.4\n%probe receipt\n');
}

const server = http.createServer((req, res) => {
  let raw = '';
  req.on('data', (c) => (raw += c));
  req.on('end', () => {
    const url = new URL(req.url, 'http://x');
    const p = url.pathname;
    if (req.method === 'POST' && p === '/api/auth/login') {
      let body;
      try {
        body = JSON.parse(raw);
      } catch {
        return error(res, 400, 'VALIDATION_FAILED', 'JSON không hợp lệ.');
      }
      const users = { 'linh@gradstudio.test': 'u-linh', 'customer2@gradstudio.test': 'u-c2' };
      const id = body.password === 'demo-pass' ? users[body.email] : undefined;
      if (!id) return error(res, 401, 'INVALID_CREDENTIALS', 'Sai e-mail hoặc mật khẩu.');
      return json(res, 200, { token: `token-${id}`, user: { id, role: 'customer' } });
    }
    if (req.method === 'GET' && p === '/api/bookings/GS-1024') {
      const user = who(req);
      if (!user) return error(res, 401, 'UNAUTHENTICATED', 'Bạn cần đăng nhập.');
      if (user !== 'u-linh') {
        if (scenario === 'perm-200') return json(res, 200, booking());
        if (scenario === 'perm-code')
          return error(res, 403, 'NOT_FOUND', 'Bạn không có quyền thực hiện thao tác này.');
        return error(res, 403, 'FORBIDDEN', 'Bạn không có quyền thực hiện thao tác này.');
      }
      if (scenario === 'json-status') return json(res, 202, booking());
      if (scenario === 'json-html')
        return json(res, 200, '<!doctype html><title>500</title>', 'text/html; charset=utf-8');
      if (scenario === 'json-text') return json(res, 200, 'OK', 'text/plain; charset=utf-8');
      if (scenario === 'json-wrong-ctype')
        return json(res, 200, JSON.stringify(booking()), 'text/html; charset=utf-8');
      return json(res, 200, booking());
    }
    if (req.method === 'GET' && p === '/api/previews/ph-GS-1020-001') {
      if (who(req) !== 'u-linh') return error(res, 404, 'NOT_FOUND', 'Không tìm thấy ảnh này.');
      return preview(res);
    }
    if (req.method === 'GET' && p === '/api/bookings/GS-1020/calendar') return calendar(req, res);
    if (req.method === 'GET' && p === '/api/receipts/GS-1024') return receipt(res);
    return error(res, 404, 'NOT_FOUND', 'Không tìm thấy.');
  });
});

server.listen(Number(process.env.PORT || 0), '127.0.0.1', () => {
  console.info(JSON.stringify({ port: server.address().port, scenario }));
});
process.on('SIGTERM', () => server.close(() => process.exit(0)));
