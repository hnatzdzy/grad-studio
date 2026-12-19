// Part 2, the requests of BACKEND.md §5 that the checker cannot send: the request tables of R5, R6
// and S4, the curl lines of S4 and S5, the reminder commands of R9 (with Mailpit), S2 and S3.
// Each check on a fresh seed and a fresh server. Prints one line per request: OK or DIFF.
import { Buffer } from 'node:buffer';
import console from 'node:console';
import process from 'node:process';
import fs from 'node:fs';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { freshDb, seed, start, stop, login, req, sql, BASE, dbUrl } from './lib.mjs';
const { fetch, FormData, Blob } = globalThis;

const lines = [];
let diffs = 0;
const say = (s) => {
  lines.push(s);
  console.info(s);
};
const expect = (label, r, status, check = () => true) => {
  const ok = r.status === status && check(r);
  if (!ok) diffs += 1;
  say(
    `${ok ? 'OK  ' : 'DIFF'} ${label} → ${r.status} ${r.json?.error?.code ?? ''} ${r.json?.error?.message ?? ''}`.trimEnd() +
      (ok ? '' : `  (expected ${status}; body ${r.text.slice(0, 300)})`),
  );
};
const msg = (m) => (r) => r.json?.error?.message === m;
const UP = '/app/server/uploads';
const files = () => (fs.existsSync(UP) ? fs.readdirSync(UP).sort() : []);
const JPEG = '/app/mock/data/previews/ph-GS-1020-001.jpg';

async function fresh(id, env = {}) {
  await stop();
  const db = `c1_m_${id}`;
  await freshDb(db);
  fs.rmSync(UP, { recursive: true, force: true });
  seed(db);
  const s = await start(db, env);
  if (!s.ok) throw new Error(`${id}: server did not start\n${s.log}`);
  return db;
}
const tok = {};
async function tokens(...names) {
  for (const n of names) tok[n] = await login(`${n}@gradstudio.test`);
}
async function upload(jobId, token, parts) {
  const fd = new FormData();
  for (const [name, value, filename, type] of parts) {
    if (value instanceof Buffer) fd.append(name, new Blob([value], { type }), filename);
    else fd.append(name, value);
  }
  const h = token ? { Authorization: `Bearer ${token}` } : {};
  const r = await fetch(`${BASE}/api/staff/jobs/${jobId}/photos`, {
    method: 'POST',
    headers: h,
    body: fd,
  });
  const text = await r.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    /* */
  }
  return { status: r.status, json, text, headers: r.headers };
}
const jpeg = fs.readFileSync(JPEG);

// ---------------- R5 (after the three http pairs, which the checker sent)
{
  say('== R5 table');
  await fresh('r5');
  await tokens('linh', 'customer2', 'tuan', 'an');
  const ten = Array.from({ length: 10 }, (_, i) => `ph-GS-1020-${String(i + 1).padStart(3, '0')}`);
  expect(
    'Linh saves ten (the first pair, to reach the table state)',
    await req('PUT', '/api/bookings/GS-1020/selection', {
      token: tok.linh,
      body: { photoIds: ten },
    }),
    200,
  );
  const body = { photoIds: ['ph-GS-1020-001'] };
  expect(
    'customer2 PUT GS-1020 selection',
    await req('PUT', '/api/bookings/GS-1020/selection', { token: tok.customer2, body }),
    403,
    msg('Bạn không có quyền thực hiện thao tác này.'),
  );
  expect(
    'Tuấn PUT GS-1020 selection',
    await req('PUT', '/api/bookings/GS-1020/selection', { token: tok.tuan, body }),
    403,
    msg('Bạn không có quyền thực hiện thao tác này.'),
  );
  expect(
    'Linh PUT GS-1024 selection',
    await req('PUT', '/api/bookings/GS-1024/selection', { token: tok.linh, body }),
    409,
    msg('Chỉ chọn ảnh khi booking đang ở trạng thái Đã đặt lịch.'),
  );
  expect(
    'An PUT GS-1022 selection (70% paid)',
    await req('PUT', '/api/bookings/GS-1022/selection', {
      token: tok.an,
      body: { photoIds: ['ph-GS-1022-002'] },
    }),
    409,
    msg('Bạn đã thanh toán 70%, danh sách ảnh đã khóa.'),
  );
  expect(
    'An GET GS-1022 gallery keeps the paid choice',
    await req('GET', '/api/bookings/GS-1022/gallery', { token: tok.an }),
    200,
    (r) =>
      JSON.stringify((r.json?.gallery ?? r.json)?.selection?.photoIds) ===
        JSON.stringify(['ph-GS-1022-003', 'ph-GS-1022-001']) &&
      (r.json?.gallery ?? r.json)?.selection?.locked === true,
  );
}

// ---------------- R6, the whole sequence in order
{
  say('== R6 sequence');
  await fresh('r6');
  await tokens('linh', 'tuan', 'thao', 'an');
  expect(
    'Linh 70% on GS-1020 before the choice',
    await req('POST', '/api/payments', {
      token: tok.linh,
      body: { bookingCode: 'GS-1020', type: 'remaining' },
    }),
    409,
    msg('Chưa thể thanh toán phần còn lại ở bước này.'),
  );
  expect(
    'Linh receive GS-1020 before the 70%',
    await req('POST', '/api/bookings/GS-1020/receive', { token: tok.linh }),
    409,
    msg('Bạn cần thanh toán 70% trước khi nhận ảnh.'),
  );
  expect(
    'Linh receive GS-1024 (waiting for deposit)',
    await req('POST', '/api/bookings/GS-1024/receive', { token: tok.linh }),
    409,
    msg('Booking này không thể nhận ảnh.'),
  );
  expect(
    'Tuấn edit job GS-1020 Đang làm',
    await req('PATCH', '/api/staff/jobs/job-GS-1020-edit', {
      token: tok.tuan,
      body: { status: 'Đang làm' },
    }),
    409,
    msg('Chỉ bắt đầu chỉnh ảnh khi khách đã lưu ảnh chọn và trả đủ 70%.'),
  );
  expect(
    'Thảo final link GS-1020',
    await req('PUT', '/api/admin/bookings/GS-1020/final-link', {
      token: tok.thao,
      body: { finalFileUrl: 'https://files.example.org/GS-1020' },
    }),
    409,
    msg('Chỉ gắn link khi khách đã trả đủ và việc chỉnh ảnh đã hoàn thành.'),
  );
  expect(
    'Linh saves three photos',
    await req('PUT', '/api/bookings/GS-1020/selection', {
      token: tok.linh,
      body: { photoIds: ['ph-GS-1020-003', 'ph-GS-1020-001', 'ph-GS-1020-007'] },
    }),
    200,
    (r) => (r.json?.gallery ?? r.json)?.canPayRemaining === true,
  );
  const pay = await req('POST', '/api/payments', {
    token: tok.linh,
    body: { bookingCode: 'GS-1020', type: 'remaining' },
  });
  expect(
    'Linh 70% on GS-1020 after the choice',
    pay,
    201,
    (r) =>
      r.json?.payment?.amount === 483000 &&
      /sandbox\.vnpayment\.vn/.test(r.json?.redirectUrl ?? ''),
  );
  expect(
    'Tuấn shoot job GS-1020 back to Đang làm while paying',
    await req('PATCH', '/api/staff/jobs/job-GS-1020-shoot', {
      token: tok.tuan,
      body: { status: 'Đang làm' },
    }),
    409,
    (r) =>
      /^Khách đang thanh toán 70%/.test(r.json?.error?.message ?? '') &&
      r.json?.error?.details?.expiresAt === pay.json?.payment?.expiresAt,
  );
  expect(
    'Linh receive GS-1020 while paying',
    await req('POST', '/api/bookings/GS-1020/receive', { token: tok.linh }),
    409,
    msg('Bạn cần thanh toán 70% trước khi nhận ảnh.'),
  );
}

// ---------------- S4 tables, the curl upload and the state afterwards
{
  say('== S4');
  await fresh('s4');
  await tokens('customer2', 'staff3', 'linh', 'thao', 'superadmin');
  const before = files();
  const c2 = tok.customer2;
  expect(
    'customer2 POST deposit GS-1024',
    await req('POST', '/api/payments', {
      token: c2,
      body: { bookingCode: 'GS-1024', type: 'deposit' },
    }),
    403,
  );
  expect(
    'customer2 PUT GS-1024 selection',
    await req('PUT', '/api/bookings/GS-1024/selection', {
      token: c2,
      body: { photoIds: ['ph-GS-1020-001'] },
    }),
    403,
  );
  expect(
    'customer2 GET conv-linh-1024',
    await req('GET', '/api/conversations/conv-linh-1024', { token: c2 }),
    403,
  );
  expect(
    "customer2 GET Linh's preview",
    await req('GET', '/api/previews/ph-GS-1020-001', { token: c2 }),
    404,
    msg('Không tìm thấy ảnh này.'),
  );
  expect(
    'customer2 GET /api/bookings only their own',
    await req('GET', '/api/bookings', { token: c2 }),
    200,
    (r) => Array.isArray(r.json?.bookings) && r.json.bookings.length === 0,
  );
  const s3 = tok.staff3;
  expect(
    'staff3 PATCH job-GS-1024-shoot',
    await req('PATCH', '/api/staff/jobs/job-GS-1024-shoot', {
      token: s3,
      body: { status: 'Đang làm' },
    }),
    404,
    msg('Không tìm thấy việc này.'),
  );
  expect(
    'staff3 PATCH job-GS-1020-shoot',
    await req('PATCH', '/api/staff/jobs/job-GS-1020-shoot', {
      token: s3,
      body: { status: 'Đang làm' },
    }),
    403,
  );
  expect(
    'staff3 upload to job-GS-1020-shoot (the curl line)',
    await upload('job-GS-1020-shoot', s3, [['photo', jpeg, 'ph-GS-1020-001.jpg', 'image/jpeg']]),
    403,
    msg('Bạn không có quyền thực hiện thao tác này.'),
  );
  expect(
    'staff3 GET /api/staff/jobs only their own',
    await req('GET', '/api/staff/jobs', { token: s3 }),
    200,
    (r) => Array.isArray(r.json?.jobs) && r.json.jobs.length === 0,
  );
  const L = tok.linh;
  expect(
    'Linh POST /api/admin/bookings',
    await req('POST', '/api/admin/bookings', {
      token: L,
      body: {
        conversationId: 'conv-linh-pending',
        assignments: { makeup: 'u-mai', shoot: 'u-tuan', edit: 'u-tuan' },
      },
    }),
    403,
  );
  expect(
    'Linh PATCH GS-1024 schedule',
    await req('PATCH', '/api/admin/bookings/GS-1024/schedule', {
      token: L,
      body: { milestones: [] },
    }),
    403,
  );
  expect(
    'Linh POST GS-1024 cancel',
    await req('POST', '/api/admin/bookings/GS-1024/cancel', { token: L }),
    403,
  );
  expect(
    'Linh PUT GS-1020 final link',
    await req('PUT', '/api/admin/bookings/GS-1020/final-link', {
      token: L,
      body: { finalFileUrl: 'https://drive.example/gs1020' },
    }),
    403,
    msg('Bạn không có quyền thực hiện thao tác này.'),
  );
  expect(
    'Thảo POST /api/admin/accounts',
    await req('POST', '/api/admin/accounts', {
      token: tok.thao,
      body: { name: 'Admin Mới', email: 'moi@gradstudio.test', password: 'demo12345' },
    }),
    403,
  );
  expect(
    'Thảo PUT /api/admin/settings',
    await req('PUT', '/api/admin/settings', { token: tok.thao, body: { reminderLeadHours: 48 } }),
    403,
  );
  expect(
    'no token GET preview',
    await req('GET', '/api/previews/ph-GS-1020-001'),
    401,
    msg('Bạn cần đăng nhập.'),
  );
  const db = 'c1_m_s4';
  const st = await sql(
    db,
    "select status, final_link from bookings where code in ('GS-1024','GS-1020') order by code",
  );
  say(`     after: GS-1020 final_link=${st[0]?.final_link ?? null}; GS-1024 ${st[1]?.status}`);
  const set = await req('GET', '/api/admin/settings', { token: tok.superadmin });
  const acc = await req('GET', '/api/admin/accounts', { token: tok.superadmin });
  const emails = JSON.stringify(acc.json).match(/[a-z0-9.]+@gradstudio\.test/g) ?? [];
  const same = JSON.stringify(files()) === JSON.stringify(before);
  const ok =
    st[1]?.status === 'Chờ cọc 30%' &&
    !st[0]?.final_link &&
    set.json?.settings?.reminderLeadHours === 24 &&
    same &&
    !emails.includes('moi@gradstudio.test');
  if (!ok) diffs += 1;
  say(
    `${ok ? 'OK  ' : 'DIFF'} S4 afterwards: lead ${set.json?.settings?.reminderLeadHours}, admin accounts ${[...new Set(emails)].join(' ')}, UPLOAD_DIR unchanged ${same}`,
  );
}

// ---------------- S5 curl lines, the read-back and the table
{
  say('== S5');
  await fresh('s5');
  await tokens('tuan', 'mai', 'staff3', 'linh');
  const before = files();
  const over = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff]), Buffer.alloc(2097150)]);
  expect(
    'Tuấn 2 097 153 bytes',
    await upload('job-GS-1020-shoot', tok.tuan, [['photo', over, 'over.jpg', 'image/jpeg']]),
    413,
    (r) => r.json?.error?.code === 'FILE_TOO_LARGE' && r.json?.error?.details?.maxBytes === 2097152,
  );
  const html = Buffer.from('<!DOCTYPE html><title>x</title><script>alert(1)</script>\n');
  expect(
    'Tuấn HTML named photo.jpg as image/jpeg',
    await upload('job-GS-1020-shoot', tok.tuan, [['photo', html, 'photo.jpg', 'image/jpeg']]),
    400,
    (r) => r.json?.error?.details?.fields?.photo === 'Ảnh phải là JPEG hoặc PNG.',
  );
  const same1 = JSON.stringify(files()) === JSON.stringify(before);
  const prev1 = await sql(
    'c1_m_s5',
    "select count(*)::int n from previews where booking_code='GS-1020'",
  );
  say(
    `${same1 && prev1[0].n === 12 ? 'OK  ' : 'DIFF'} after the two refusals: ${files().length} files, GS-1020 ${prev1[0].n} previews`,
  );
  const evil = await upload('job-GS-1020-shoot', tok.tuan, [
    ['photo', jpeg, '../../index.js', 'text/html'],
  ]);
  expect(
    'Tuấn real JPEG named ../../index.js as text/html',
    evil,
    201,
    (r) => r.json?.photo?.photoId === 'ph-GS-1020-013',
  );
  const row = await sql(
    'c1_m_s5',
    "select file_name, content_type from previews where id='ph-GS-1020-013'",
  );
  const okName =
    /^[0-9a-f-]{36}\.jpg$/.test(row[0]?.file_name ?? '') &&
    row[0]?.content_type === 'image/jpeg' &&
    !fs.existsSync('/app/index.js.') &&
    fs.existsSync(`${UP}/${row[0]?.file_name}`);
  if (!okName) diffs += 1;
  say(
    `${okName ? 'OK  ' : 'DIFF'} stored as ${row[0]?.file_name} (${row[0]?.content_type}) inside UPLOAD_DIR`,
  );
  const rb = await fetch(`${BASE}/api/previews/ph-GS-1020-013`, {
    headers: { Authorization: `Bearer ${tok.linh}` },
  });
  const bytes = Buffer.from(await rb.arrayBuffer());
  const okRb =
    rb.status === 200 &&
    rb.headers.get('content-type') === 'image/jpeg' &&
    rb.headers.get('cache-control') === 'private, no-store' &&
    rb.headers.get('x-content-type-options') === 'nosniff' &&
    crypto.createHash('sha256').update(bytes).digest('hex') ===
      crypto.createHash('sha256').update(jpeg).digest('hex');
  if (!okRb) diffs += 1;
  say(
    `${okRb ? 'OK  ' : 'DIFF'} read-back ${rb.status} ${rb.headers.get('content-type')} ${bytes.length} bytes, ${rb.headers.get('cache-control')}, ${rb.headers.get('x-content-type-options')}`,
  );
  const exact = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff]), Buffer.alloc(2097149)]);
  expect(
    'Tuấn exactly 2 097 152 bytes',
    await upload('job-GS-1020-shoot', tok.tuan, [['photo', exact, 'exact.jpg', 'image/jpeg']]),
    201,
    (r) => r.json?.photo?.photoId === 'ph-GS-1020-014',
  );
  expect(
    'Tuấn photo + note=hello',
    await upload('job-GS-1020-shoot', tok.tuan, [
      ['photo', jpeg, 'a.jpg', 'image/jpeg'],
      ['note', 'hello'],
    ]),
    400,
    (r) => r.json?.error?.details?.fields?.note === 'Trường này không được hỗ trợ.',
  );
  expect(
    'Tuấn two photo files',
    await upload('job-GS-1020-shoot', tok.tuan, [
      ['photo', jpeg, 'a.jpg', 'image/jpeg'],
      ['photo', jpeg, 'b.jpg', 'image/jpeg'],
    ]),
    400,
    (r) => r.json?.error?.details?.fields?.photo === 'Mỗi lần chỉ đăng một ảnh.',
  );
  expect(
    'Mai to her makeup job',
    await upload('job-GS-1020-makeup', tok.mai, [['photo', jpeg, 'a.jpg', 'image/jpeg']]),
    403,
    msg('Chỉ người được giao việc chụp ảnh mới đăng được ảnh xem trước.'),
  );
  expect(
    'staff3 to job-GS-1020-shoot',
    await upload('job-GS-1020-shoot', tok.staff3, [['photo', jpeg, 'a.jpg', 'image/jpeg']]),
    403,
    msg('Bạn không có quyền thực hiện thao tác này.'),
  );
  expect(
    'Tuấn to job-GS-1022-shoot (70% paid)',
    await upload('job-GS-1022-shoot', tok.tuan, [['photo', jpeg, 'a.jpg', 'image/jpeg']]),
    409,
    msg('Khách đã trả đủ 70%, không thêm ảnh xem trước được nữa.'),
  );
  expect(
    'no token to job-GS-1020-shoot',
    await upload('job-GS-1020-shoot', null, [['photo', jpeg, 'a.jpg', 'image/jpeg']]),
    401,
    msg('Bạn cần đăng nhập.'),
  );
  const added = files().filter((f) => !before.includes(f));
  const okEnd = added.length === 2 && added.every((f) => /^[0-9a-f-]{36}\.jpg$/.test(f));
  if (!okEnd) diffs += 1;
  say(`${okEnd ? 'OK  ' : 'DIFF'} UPLOAD_DIR: ${before.length} seed files + ${added.length} new`);
}

// ---------------- R9 with the reminder commands and Mailpit
{
  say('== R9');
  const mail = async () => await (await fetch('http://gs-c1-mail:8025/api/v1/messages')).json();
  const reminders = (db, now) => {
    const r = spawnSync('npm', ['run', '-s', 'reminders'], {
      cwd: '/app/server',
      env: { ...process.env, DATABASE_URL: dbUrl(db), APP_NOW: now },
      encoding: 'utf8',
    });
    return (r.stdout.trim().split('\n').pop() ?? '') + (r.status ? ` exit ${r.status}` : '');
  };
  const text = fs.readFileSync('/app/BACKEND.md', 'utf8');
  const r9 = text.slice(text.indexOf('\n### R9'), text.indexOf('\n### S1'));
  const pairs = [
    ...r9.matchAll(
      /```http\n(PATCH|POST|GET) (\S+) HTTP\/1\.1\n([\s\S]*?)```\s*```http\nHTTP\/1\.1 (\d+)[^\n]*\n([\s\S]*?)```/g,
    ),
  ];
  say(`     ${pairs.length} http pairs in R9`);
  const send = async (p) => {
    const [, method, path, reqRest, status] = p;
    const who = reqRest.match(/\{\{token:(\w+)\}\}/)?.[1];
    const bodyText = reqRest.split(/\n\n/).slice(1).join('\n\n').trim();
    if (who && !tok[who]) await tokens(who);
    return expect(
      `${who} ${method} ${path}`,
      await req(method, path, { token: tok[who], raw: bodyText || undefined }),
      Number(status),
    );
  };
  let db = await fresh('r9a');
  for (const k of ['thao', 'an']) delete tok[k];
  await (await fetch('http://gs-c1-mail:8025/api/v1/messages', { method: 'DELETE' })).text();
  for (const p of pairs.slice(0, 4)) await send(p);
  for (const now of ['2026-10-24T13:00', '2026-10-25T09:59', '2026-10-25T10:00'])
    say(`     APP_NOW=${now} npm run reminders → ${reminders(db, now)}`);
  let m = await mail();
  const one =
    m.messages_count === 1 &&
    m.messages[0].To[0].Address === 'an@gradstudio.test' &&
    m.messages[0].Subject === 'Nhắc lịch booking GS-1023';
  if (!one) diffs += 1;
  say(
    `${one ? 'OK  ' : 'DIFF'} Mailpit: ${m.messages_count} message(s) ${m.messages.map((x) => `${x.To[0].Address} "${x.Subject}"`).join(', ')}`,
  );
  if (m.messages[0]) {
    const full = await (
      await fetch(`http://gs-c1-mail:8025/api/v1/message/${m.messages[0].ID}`)
    ).json();
    const want = [
      'Booking GS-1023',
      'Trang điểm 10:00–11:00 ngày 26/10/2026.',
      'Chụp ảnh 11:00–13:00 ngày 26/10/2026 tại Phòng B.',
    ];
    const has = want.every((w) => full.Text.includes(w));
    if (!has) diffs += 1;
    say(`${has ? 'OK  ' : 'DIFF'} mail body names the booking, the times and the place`);
  }
  await send(pairs[4]);
  const rem = await req('GET', '/api/reminders', { token: tok.an });
  const sent = rem.json?.reminders?.find((x) => x.id === 'rem-4')?.emailStatus;
  if (sent !== 'Đã gửi') diffs += 1;
  say(`${sent === 'Đã gửi' ? 'OK  ' : 'DIFF'} rem-4 emailStatus ${sent}`);
  say(`     APP_NOW=2026-10-25T10:00 again → ${reminders(db, '2026-10-25T10:00')}`);
  m = await mail();
  if (m.messages_count !== 1) diffs += 1;
  say(`${m.messages_count === 1 ? 'OK  ' : 'DIFF'} Mailpit still ${m.messages_count}`);
  db = await fresh('r9b');
  for (const k of ['thao', 'an']) delete tok[k];
  await (await fetch('http://gs-c1-mail:8025/api/v1/messages', { method: 'DELETE' })).text();
  for (const p of pairs.slice(5)) await send(p);
  say(`     APP_NOW=2026-10-24T13:00 npm run reminders → ${reminders(db, '2026-10-24T13:00')}`);
  m = await mail();
  if (m.messages_count !== 0) diffs += 1;
  say(
    `${m.messages_count === 0 ? 'OK  ' : 'DIFF'} Mailpit after the cancelled deadline: ${m.messages_count}`,
  );
}

// ---------------- S2 and S3
{
  say('== S2, S3');
  await stop();
  const r = spawnSync('node', ['src/index.js'], {
    cwd: '/app/server',
    env: { PATH: process.env.PATH, DATABASE_URL: dbUrl('c1_m_s4') },
    encoding: 'utf8',
    timeout: 15000,
  });
  const okS2 = r.status !== 0 && /JWT_SECRET/.test(r.stderr + r.stdout);
  if (!okS2) diffs += 1;
  say(
    `${okS2 ? 'OK  ' : 'DIFF'} S2 start without JWT_SECRET (no .env read): exit ${r.status}; ${(r.stderr + r.stdout).trim().split('\n')[0]}`,
  );
  await fresh('s3');
  for (const [method, extra] of [
    ['GET', {}],
    ['OPTIONS', { 'Access-Control-Request-Method': 'POST' }],
  ]) {
    const x = await fetch(`${BASE}/api/catalogue`, {
      method,
      headers: { Origin: 'http://attacker.example', ...extra },
    });
    const acao = x.headers.get('access-control-allow-origin');
    const okS3 = acao === null;
    if (!okS3) diffs += 1;
    say(
      `${okS3 ? 'OK  ' : 'DIFF'} S3 ${method} with Origin attacker → ${x.status}, Access-Control-Allow-Origin ${acao}`,
    );
  }
}
await stop();
say(`TOTAL DIFF ${diffs}`);
fs.writeFileSync('/c1/p2b.log', lines.join('\n') + '\n');
