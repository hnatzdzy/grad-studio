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
