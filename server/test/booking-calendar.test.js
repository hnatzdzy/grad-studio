import { before, beforeEach, after, test } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { seed } from '../db/seed/index.js';
import { seededTestDb, startTestServer, tokenFor, setBookingState } from './helpers/index.js';

let db;
let server;
const path = (code) => `/api/bookings/${code}/calendar`;
const now = () => new Date('2026-10-23T14:00:00+07:00');
before(async () => {
  db = await seededTestDb();
  server = await startTestServer({ db, now });
});
after(async () => {
  await server?.close();
  await db?.end();
});
beforeEach(async () => {
  await seed(db);
});
const read = (code = 'GS-1020', token = tokenFor('linh')) =>
  server.request('GET', path(code), { token });
const unfold = (text) => text.replace(/\r\n[ \t]/g, '');
const events = (text) =>
  unfold(text)
    .split('BEGIN:VEVENT\r\n')
    .slice(1)
    .map((s) => s.split('END:VEVENT')[0]);
const field = (event, name) =>
  event
    .split('\r\n')
    .find((line) => line.startsWith(name + ':'))
    ?.slice(name.length + 1);
async function snapshot() {
  const values = [];
  for (const table of [
    'bookings',
    'booking_items',
    'booking_item_resources',
    'payments',
    'jobs',
    'reminders',
    'previews',
    'photo_selections',
    'selection_photos',
    'conversations',
    'proposals',
  ]) {
    // Fixed test-owned identifiers, never request data.
    values.push([table, (await db.query(`SELECT * FROM ${table} ORDER BY 1`)).rows]);
  }
  return values;
}

test('Calendar requires a valid owner session and customer role, with a successful owner control', async () => {
  const expired = tokenFor('linh', { expiresIn: -1 });
  for (const token of [
    undefined,
    'invalid',
    expired,
    tokenFor('thao'),
    tokenFor('mai'),
    tokenFor('tuan'),
    tokenFor('superadmin'),
    tokenFor('customer2'),
  ]) {
    const r = await server.request('GET', path('GS-1020'), { token });
    const unauthenticated = !token || token === 'invalid' || token === expired;
    assert.equal(r.status, unauthenticated ? 401 : 403, r.text);
    assert.equal(r.body.error.code, unauthenticated ? 'UNAUTHENTICATED' : 'FORBIDDEN');
  }
  assert.equal((await read()).status, 200);
});
test('Calendar exports both GS-1024 milestones at the exact Vietnam instants', async () => {
  await setBookingState(db, 'GS-1024', 'Đã đặt lịch', { now });
  const r = await read('GS-1024');
  assert.equal(r.status, 200, r.text);
  assert.match(r.headers.get('content-type'), /^text\/calendar; charset=utf-8$/i);
  assert.equal(r.headers.get('content-disposition'), 'attachment; filename="GS-1024.ics"');
  assert.equal(r.headers.get('cache-control'), 'private, no-store');
  assert.equal(r.headers.get('x-content-type-options'), 'nosniff');
  assert.match(r.text, /^BEGIN:VCALENDAR\r\nVERSION:2.0\r\n/);
  assert.ok(r.text.endsWith('END:VCALENDAR\r\n'));
  assert.ok(unfold(r.text).includes('PRODID:'));
  const e = events(r.text);
  assert.equal(e.length, 2);
  assert.deepEqual(
    e.map((x) => [field(x, 'DTSTART'), field(x, 'DTEND')]),
    [
      ['20261024T060000Z', '20261024T070000Z'],
      ['20261024T070000Z', '20261024T090000Z'],
    ],
  );
  assert.deepEqual(
    e.map((x) => field(x, 'SUMMARY')),
    ['GS-1024: Trang điểm', 'GS-1024: Chụp ảnh'],
  );
  assert.equal(field(e[1], 'LOCATION'), 'Phòng B');
  for (const [position, x] of e.entries()) {
    assert.equal(field(x, 'UID'), `GS-1024-m${position}@gradstudio.local`);
    assert.equal(field(x, 'DTSTAMP'), '20261023T070000Z');
  }
});
test('Calendar refuses every other persisted status and incomplete schedule data', async () => {
  for (const status of ['Chờ cọc 30%', 'Đã hủy', 'Hoàn thành']) {
    await setBookingState(db, 'GS-1024', status, { now });
    const r = await read('GS-1024');
    assert.equal(r.status, 409, r.text);
    assert.equal(r.body.error.code, 'INVALID_STATUS');
    assert.ok(!r.headers.has('content-disposition'));
  }
  await db.query("DELETE FROM booking_items WHERE booking_code = 'GS-1020'");
  assert.equal((await read()).status, 409);
});
test('Calendar without makeup exports one shoot, preserving its milestone UID', async () => {
  const before = events((await read()).text);
  await db.query("DELETE FROM booking_items WHERE booking_code = 'GS-1020' AND position = 0");
  await db.query("UPDATE bookings SET makeup_required = false WHERE code = 'GS-1020'");
  const r = await read();
  assert.equal(r.status, 200, r.text);
  const e = events(r.text);
  assert.equal(e.length, 1);
  assert.equal(field(e[0], 'SUMMARY'), 'GS-1020: Chụp ảnh');
  assert.equal(field(e[0], 'UID'), field(before[1], 'UID'));
});
test('Calendar reads one snapshot, follows committed schedule edits and never changes database records', async () => {
  const original = await snapshot();
  const first = await read();
  assert.equal(first.status, 200, first.text);
  assert.deepEqual(await snapshot(), original);
  const q = await db.connect();
  try {
    await q.query('BEGIN');
    await q.query(
      "UPDATE booking_items SET start_at = start_at + interval '2 hours', end_at = end_at + interval '2 hours' WHERE booking_code = 'GS-1020'",
    );
    const pending = await read();
    assert.deepEqual(
      events(pending.text),
      events(first.text),
      'uncommitted edits are not exported',
    );
    await q.query('COMMIT');
  } finally {
    await q.query('ROLLBACK');
    q.release();
  }
  const moved = await read();
  assert.equal(moved.status, 200);
  const prior = events(first.text),
    current = events(moved.text);
  assert.deepEqual(
    current.map((e) => field(e, 'UID')),
    prior.map((e) => field(e, 'UID')),
  );
  assert.equal(field(current[0], 'DTSTART'), '20261017T033000Z');
  const afterEdit = await snapshot();
  await Promise.all([read(), read()]);
  assert.deepEqual(await snapshot(), afterEdit);
});
test('Calendar escapes text and folds UTF-8 octets without property injection or private data', async () => {
  const room = 'Phòng, B; \\ ' + 'Ánh sáng tốt '.repeat(25) + '\r\nBEGIN:VEVENT\nX-TEST:injected';
  await db.query("UPDATE resources SET name = $1 WHERE key = 'room:phong-b'", [room]);
  const r = await read();
  assert.equal(r.status, 200, r.text);
  assert.equal(events(r.text).length, 2);
  assert.ok(unfold(r.text).includes('Phòng\\, B\\; \\\\ '));
  assert.ok(unfold(r.text).includes('\\nBEGIN:VEVENT\\nX-TEST:injected'));
  for (const line of r.text.split('\r\n')) assert.ok(Buffer.byteLength(line, 'utf8') <= 75, line);
  assert.equal(r.text.replaceAll('\r\n', '').includes('\n'), false);
  assert.ok(!r.text.includes('\uFFFD'));
  for (const forbidden of [
    'linh@',
    'u-linh',
    '540000',
    'Bearer ',
    'finalFileUrl',
    'mailto:',
    'ATTENDEE:',
    'ORGANIZER:',
  ])
    assert.ok(!r.text.includes(forbidden), forbidden);
});
test('Calendar validates codes, queries and real GET bodies without weakening authentication', async () => {
  for (const suffix of [
    'bad/calendar',
    'GS-1020/calendar?unknown=1',
    'GS-1020/calendar?unknown=1&unknown=2',
    '%ZZ/calendar',
  ]) {
    const r = await server.request('GET', '/api/bookings/' + suffix, { token: tokenFor('linh') });
    assert.equal(r.status, 400, r.text);
    assert.equal(r.body.error.code, 'VALIDATION_FAILED');
  }
  const missing = await read('GS-99999');
  assert.equal(missing.status, 404);
  assert.equal(missing.body.error.code, 'NOT_FOUND');
  const body = await new Promise((resolve, reject) => {
    const req = http.request(
      server.url + path('GS-1020'),
      {
        method: 'GET',
        headers: {
          Authorization: 'Bearer ' + tokenFor('linh'),
          'Content-Type': 'application/json',
          'Content-Length': 2,
        },
      },
      (res) => {
        let text = '';
        res.setEncoding('utf8');
        res.on('data', (s) => (text += s));
        res.on('end', () => resolve({ status: res.statusCode, body: JSON.parse(text) }));
      },
    );
    req.on('error', reject);
    req.end('{}');
  });
  assert.equal(body.status, 400);
  assert.equal(body.body.error.code, 'VALIDATION_FAILED');
  assert.equal((await read()).status, 200);
});

for (const count of [1, 3, 10]) {
  test(`Calendar exports the exact ${count} stored milestones of a confirmed booking`, async () => {
    await db.query("DELETE FROM booking_items WHERE booking_code = 'GS-1020'");
    const expected = [];
    for (let position = 0; position < count; position++) {
      const label =
        ['Trang điểm và làm tóc', 'Chụp ảnh gia đình', 'Chụp ngoại cảnh'][position] ??
        `Mốc ${position}`;
      const start = new Date(Date.UTC(2026, 9, 17, position, 10));
      const end = new Date(Date.UTC(2026, 9, 17, position, 40));
      await db.query(
        "INSERT INTO booking_items (booking_code, position, label, start_at, end_at) VALUES ('GS-1020', $1, $2, $3, $4)",
        [position, label, start, end],
      );
      const hour = String(position).padStart(2, '0');
      expected.push([
        `GS-1020-m${position}@gradstudio.local`,
        `GS-1020: ${label}`,
        `20261017T${hour}1000Z`,
        `20261017T${hour}4000Z`,
      ]);
    }
    const response = await read();
    assert.equal(response.status, 200, response.text);
    assert.deepEqual(
      events(response.text).map((event) =>
        ['UID', 'SUMMARY', 'DTSTART', 'DTEND'].map((key) => field(event, key)),
      ),
      expected,
    );
    await db.query(
      "UPDATE booking_items SET label = 'Lịch mới', start_at = start_at + interval '1 day', end_at = end_at + interval '1 day' WHERE booking_code = 'GS-1020'",
    );
    const revised = await read();
    assert.equal(revised.status, 200, revised.text);
    assert.deepEqual(
      events(revised.text).map((event) => field(event, 'UID')),
      expected.map(([uid]) => uid),
    );
  });
}
