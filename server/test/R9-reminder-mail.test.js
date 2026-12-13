import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { once } from 'node:events';
import net from 'node:net';
import { createInterface } from 'node:readline';
import { after, before, beforeEach, test } from 'node:test';
import { promisify } from 'node:util';
import { seed } from '../db/seed/index.js';
import { makeNow } from '../src/clock.js';
import { scheduleReminders } from '../src/services/reminder-schedule.js';
import { seededTestDb, setBookingState, startTestServer, tokenFor } from './helpers/index.js';

const exec = promisify(execFile);
const code = 'GS-1024';
const recipient = 'linh@gradstudio.test';
const storyTime = '2026-10-23T14:00';
const now = makeNow('2026-10-23T12:00');

// Record the SMTP envelope and only count mail accepted after the final DATA reply.
async function startMailbox(t) {
  const box = { messages: [], rejected: [], rejectData: false };
  const sockets = new Set();
  const server = net.createServer((socket) => {
    sockets.add(socket);
    socket.on('close', () => sockets.delete(socket));
    socket.write('220 localhost ready\r\n');
    let recipients = [];
    let data = null;
    const lines = createInterface({ input: socket, crlfDelay: Infinity });
    lines.on('line', (line) => {
      if (data !== null) {
        if (line !== '.') {
          data.push(line.replace(/^\.\./, '.'));
          return;
        }
        const mail = { recipients, data: data.join('\r\n') };
        if (box.rejectData) box.rejected.push(mail);
        else box.messages.push(mail);
        data = null;
        recipients = [];
        socket.write(box.rejectData ? '451 temporary mail error\r\n' : '250 accepted\r\n');
      } else if (/^(EHLO|HELO) /i.test(line)) {
        socket.write('250-localhost\r\n250 8BITMIME\r\n');
      } else if (/^MAIL FROM:/i.test(line) || /^RSET$/i.test(line)) {
        recipients = [];
        socket.write('250 OK\r\n');
      } else if (/^RCPT TO:/i.test(line)) {
        recipients.push(line.match(/^RCPT TO:\s*<([^>]+)>/i)?.[1]);
        socket.write('250 OK\r\n');
      } else if (/^DATA$/i.test(line)) {
        data = [];
        socket.write('354 end with a dot\r\n');
      } else if (/^QUIT$/i.test(line)) {
        socket.end('221 bye\r\n');
      } else {
        socket.write('502 unsupported command\r\n');
      }
    });
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(async () => {
    for (const socket of sockets) socket.destroy();
    await new Promise((resolve) => server.close(resolve));
  });
  box.port = server.address().port;
  return box;
}

// Compare what the reader sees, including UTF-8 sent as quoted-printable or base64.
function decodeText(text, encoding) {
  if (/^(base64|b)$/i.test(encoding)) return Buffer.from(text, 'base64').toString();
  if (!/^(quoted-printable|q)$/i.test(encoding)) return text;
  const bytes = text
    .replace(/=\r\n/g, '')
    .replace(/=([\da-f]{2})/gi, (_, hex) => String.fromCharCode(parseInt(hex, 16)));
  return Buffer.from(bytes, 'latin1').toString();
}

function mailText(raw) {
  const split = raw.indexOf('\r\n\r\n');
  assert.notEqual(split, -1, 'mail has headers and a body');
  const headers = raw.slice(0, split).replace(/\r\n[ \t]+/g, ' ');
  const body = raw.slice(split + 4);
  const subject = (headers.match(/^Subject:\s*(.*)$/im)?.[1] ?? '').replace(
    /=\?utf-8\?([bq])\?([^?]+)\?=/gi,
    (_, encoding, value) =>
      decodeText(/^q$/i.test(encoding) ? value.replaceAll('_', ' ') : value, encoding),
  );
  const boundary = headers.match(
    /^Content-Type:\s*multipart\/.*?boundary=(?:"([^"]+)"|([^;\s]+))/im,
  );
  if (boundary) {
    const parts = body.split('--' + (boundary[1] ?? boundary[2])).slice(1, -1);
    return [subject, ...parts.map((part) => mailText(part.replace(/^\r\n/, '')))].join('\n');
  }
  const encoding = headers.match(/^Content-Transfer-Encoding:\s*(\S+)/im)?.[1];
  return subject + '\n' + decodeText(body, encoding);
}

async function runReminders(box, at = storyTime) {
  const windows = process.platform === 'win32';
  try {
    await exec(
      windows ? 'cmd.exe' : 'npm',
      windows ? ['/d', '/c', 'npm.cmd run reminders'] : ['run', 'reminders'],
      {
        cwd: new URL('../', import.meta.url),
        windowsHide: true,
        timeout: 15000,
        env: {
          ...process.env,
          APP_NOW: at,
          SMTP_HOST: '127.0.0.1',
          SMTP_PORT: String(box.port),
          SMTP_USER: '',
          SMTP_PASS: '',
          MAIL_FROM: 'studio@example.test',
        },
      },
    );
  } catch (error) {
    // The rubric specifies the stored status, but leaves the CLI exit code on SMTP failure open.
    if (!box.rejectData || !box.rejected.length || error.killed || typeof error.code !== 'number')
      throw error;
  }
}

let db;
let app;
let reminder;
before(async () => {
  db = await seededTestDb();
  app = await startTestServer({ db });
});
after(async () => {
  await app?.close();
  await db?.end();
});

beforeEach(async () => {
  await seed(db);
  await setBookingState(db, code, 'Đã đặt lịch', { now });
  reminder = await scheduleReminders({ db, now }, { code });
  assert.equal(reminder.sendAt, '2026-10-23T13:00:00+07:00');
  assert.equal(reminder.emailStatus, 'Chưa gửi');
});

async function accountRow(customerId) {
  const { rows } = await db.query(
    `SELECT r.email_status, r.sent_at
       FROM reminders r JOIN bookings b ON b.code = r.booking_code
      WHERE r.id = $1 AND b.customer_id = $2
        AND r.replaced_at IS NULL AND 'account' = ANY(r.channels)`,
    [reminder.id, customerId],
  );
  assert.equal(rows.length, 1, 'same live reminder in the customer account channel');
  return rows[0];
}

test('R9 sends GS-1024 to Linh with its time and place exactly when due', async (t) => {
  const box = await startMailbox(t);
  await runReminders(box, '2026-10-23T13:00');
  assert.equal(box.messages.length, 1);
  const [mail] = box.messages;
  assert.deepEqual(mail.recipients, [recipient]);
  const text = mailText(mail.data);
  assert.match(text, /\bGS-1024\b/);
  assert.match(text, /\b13:00\b/);
  assert.match(text, /24\/10\/2026/);
  assert.match(text, /Phòng B/i);
  assert.doesNotMatch(text, /[·•|]/);
});

test('R9 leaves a future reminder pending', async (t) => {
  const box = await startMailbox(t);
  await runReminders(box, '2026-10-23T12:59');
  assert.equal(box.messages.length, 0);
  assert.equal((await accountRow('u-linh')).email_status, 'Chưa gửi');
  await runReminders(box, '2026-10-23T13:00');
  assert.equal(box.messages.length, 1);
  assert.deepEqual(box.messages[0].recipients, [recipient]);
});

test('R9 sends an overdue reminder on the next run (PO 30)', async (t) => {
  const box = await startMailbox(t);
  await runReminders(box);
  assert.equal(box.messages.length, 1);
  assert.deepEqual(box.messages[0].recipients, [recipient]);
  assert.match(mailText(box.messages[0].data), /\bGS-1024\b/);
});

test('R9 running reminders twice delivers only one copy', async (t) => {
  const box = await startMailbox(t);
  await runReminders(box);
  assert.equal(box.messages.length, 1);
  await runReminders(box);
  assert.equal(box.messages.length, 1);
});

test('R9 sends no mail for a cancelled booking with a due reminder', async (t) => {
  const box = await startMailbox(t);
  await setBookingState(db, code, 'Đã hủy', { now });
  await setBookingState(db, 'GS-1023', 'Đã đặt lịch', { now });
  await scheduleReminders({ db, now }, { code: 'GS-1023' });
  const { rows } = await db.query('SELECT email FROM users WHERE id = $1', ['u-an']);
  await runReminders(box);
  assert.equal(box.messages.length, 1);
  const [mail] = box.messages;
  assert.deepEqual(mail.recipients, [rows[0].email]);
  const text = mailText(mail.data);
  assert.match(text, /\bGS-1023\b/);
  assert.doesNotMatch(text, /\bGS-1024\b/);
});

test('R9 a rescheduled booking whose reminder was sent gets exactly one new reminder (PO 30)', async (t) => {
  const box = await startMailbox(t);
  await runReminders(box);
  assert.equal(box.messages.length, 1);

  await db.query(
    "UPDATE booking_items SET start_at = start_at + interval '24 hours', end_at = end_at + interval '24 hours' WHERE booking_code = $1",
    [code],
  );
  await scheduleReminders({ db, now }, { code });
  const afterNewReminder = '2026-10-24T14:00';
  await runReminders(box, afterNewReminder);
  assert.equal(box.messages.length, 2);
  assert.match(mailText(box.messages[1].data), /25\/10\/2026/);
  await runReminders(box, afterNewReminder);
  assert.equal(box.messages.length, 2);
});

test('R9 records delivery on the same reminder in Linh’s account', async (t) => {
  const me = await app.request('GET', '/api/auth/me', { token: tokenFor('linh') });
  assert.equal(me.status, 200);
  assert.equal(me.body.user.id, 'u-linh');
  const box = await startMailbox(t);
  await runReminders(box);
  assert.equal(box.messages.length, 1);
  const row = await accountRow(me.body.user.id);
  assert.equal(row.email_status, 'Đã gửi');
  assert.ok(row.sent_at);
});

test('R9 records SMTP failure and retries that reminder on the next run', async (t) => {
  const box = await startMailbox(t);
  box.rejectData = true;
  await runReminders(box);
  assert.ok(box.rejected.length > 0, 'SMTP rejected the delivery to Linh');
  assert.deepEqual(box.rejected[0].recipients, [recipient]);
  assert.equal(box.messages.length, 0);
  assert.deepEqual(await accountRow('u-linh'), { email_status: 'Gửi lỗi', sent_at: null });

  box.rejectData = false;
  await runReminders(box);
  assert.equal(box.messages.length, 1);
  assert.deepEqual(box.messages[0].recipients, [recipient]);
  assert.match(mailText(box.messages[0].data), /\bGS-1024\b/);
  assert.equal((await accountRow('u-linh')).email_status, 'Đã gửi');
});

// PA4 10b integration coverage. Reuse this file's real SMTP receiver and npm CLI runner.
// Only the starting fixture uses SQL/shared setup: the cancellation and move under test must
// happen through Admin HTTP, with a success assertion before any mail check.
async function adminReminderPair(t) {
  const previousClock = app.app.locals.now;
  app.app.locals.now = now;
  t.after(() => {
    app.app.locals.now = previousClock;
  });
  await setBookingState(db, 'GS-1023', 'Đã đặt lịch', { now });
  // An's independent starting appointment is 25 October; Linh's remains 24 October.
  await db.query(
    "UPDATE booking_items SET start_at = start_at + interval '2 days', end_at = end_at + interval '2 days' WHERE booking_code = $1",
    ['GS-1023'],
  );
  const other = await scheduleReminders({ db, now }, { code: 'GS-1023' });
  assert.equal(other.sendAt, '2026-10-24T13:00:00+07:00');
  const an = (await db.query('SELECT email FROM users WHERE id = $1', ['u-an'])).rows[0].email;
  return { other, an };
}

async function storedReminder(id) {
  return (await db.query('SELECT * FROM reminders WHERE id = $1', [id])).rows[0];
}

test('R9 Admin HTTP cancellation sends zero mail at the cancelled deadline while another booking still delivers', async (t) => {
  const { other, an } = await adminReminderPair(t);
  const box = await startMailbox(t);
  const cancelled = await app.request('POST', '/api/admin/bookings/GS-1024/cancel', {
    token: tokenFor('thao'),
  });
  assert.equal(cancelled.status, 200, cancelled.text);
  assert.equal(cancelled.body.booking.status, 'Đã hủy');
  const removed = await storedReminder(reminder.id);
  assert.ok(removed.replaced_at, 'HTTP cancellation removes the pending reminder');
  assert.equal(removed.sent_at, null);

  await runReminders(box, '2026-10-23T13:00');
  assert.equal(box.messages.length, 0, 'cancelled booking sends no email at its deadline');
  await runReminders(box, '2026-10-24T13:00');
  assert.equal(
    box.messages.length,
    1,
    'SMTP and CLI still deliver the independent eligible booking',
  );
  assert.deepEqual(box.messages[0].recipients, [an]);
  const text = mailText(box.messages[0].data);
  assert.match(text, /\bGS-1023\b/);
  assert.doesNotMatch(text, /\bGS-1024\b/);
  assert.equal((await storedReminder(other.id)).email_status, 'Đã gửi');
  assert.equal((await storedReminder(reminder.id)).sent_at, null);
  await runReminders(box, '2026-10-24T13:00');
  assert.equal(box.messages.length, 1);
});

test('R9 Admin HTTP reschedule replaces the old reminder and sends the new makeup time exactly once', async (t) => {
  const { other, an } = await adminReminderPair(t);
  const box = await startMailbox(t);
  const cancelled = await app.request('POST', '/api/admin/bookings/GS-1024/cancel', {
    token: tokenFor('thao'),
  });
  assert.equal(cancelled.status, 200, cancelled.text);
  assert.equal(cancelled.body.booking.status, 'Đã hủy');
  const items = [
    {
      resources: ['staff:mai'],
      start: '2026-10-26T10:00:00+07:00',
      end: '2026-10-26T11:00:00+07:00',
    },
    {
      resources: ['staff:tuan', 'room:phong-b'],
      start: '2026-10-26T11:00:00+07:00',
      end: '2026-10-26T13:00:00+07:00',
    },
  ];
  const moved = await app.request('PATCH', '/api/admin/bookings/GS-1023/schedule', {
    token: tokenFor('thao'),
    body: { items },
  });
  assert.equal(moved.status, 200, moved.text);
  assert.equal(moved.body.booking.status, 'Đã đặt lịch');
  assert.deepEqual(
    moved.body.booking.items.map(({ resources, start, end }) => ({ resources, start, end })),
    items,
  );
  const current = (
    await db.query('SELECT * FROM reminders WHERE booking_code = $1 AND replaced_at IS NULL', [
      'GS-1023',
    ])
  ).rows;
  assert.equal(current.length, 1);
  const next = current[0];
  assert.notEqual(next.id, other.id);
  assert.equal(next.milestone_at.toISOString(), '2026-10-26T03:00:00.000Z');
  assert.equal(
    next.send_at.toISOString(),
    '2026-10-25T03:00:00.000Z',
    '24 hours before makeup, not the later shoot',
  );
  assert.equal(next.email_status, 'Chưa gửi');
  assert.equal(next.sent_at, null);
  assert.ok((await storedReminder(other.id)).replaced_at);

  for (const at of ['2026-10-23T13:00', '2026-10-24T13:00', '2026-10-25T09:59']) {
    await runReminders(box, at);
    assert.equal(box.messages.length, 0, `no cancelled, old-time or premature email at ${at}`);
    assert.equal((await storedReminder(next.id)).email_status, 'Chưa gửi');
  }
  await runReminders(box, '2026-10-25T10:00');
  assert.equal(box.messages.length, 1);
  assert.deepEqual(box.messages[0].recipients, [an]);
  const text = mailText(box.messages[0].data);
  assert.match(text, /\bGS-1023\b/);
  assert.match(text, /Trang điểm 10:00–11:00 ngày 26\/10\/2026/);
  assert.match(text, /Chụp ảnh 11:00–13:00 ngày 26\/10\/2026 tại Phòng B/);
  assert.doesNotMatch(text, /GS-1024|25\/10\/2026|Trang điểm 13:00|Chụp ảnh 14:00/);
  const sent = await storedReminder(next.id);
  assert.equal(sent.email_status, 'Đã gửi');
  assert.equal(sent.sent_at.toISOString(), '2026-10-25T03:00:00.000Z');
  await runReminders(box, '2026-10-25T10:00');
  assert.equal(box.messages.length, 1, 'running the real CLI again never duplicates delivery');
  assert.deepEqual(await storedReminder(next.id), sent);
  assert.equal((await storedReminder(other.id)).sent_at, null);
  assert.equal((await storedReminder(reminder.id)).sent_at, null);
});
