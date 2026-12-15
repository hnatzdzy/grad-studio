import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { cp, mkdtemp, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import bcrypt from 'bcryptjs';
import { migrate } from '../src/db.js';
import { SEED_FILES } from '../db/seed/index.js';
import { createTestDb, resetDb } from './helpers/index.js';

const migrations = fileURLToPath(new URL('../db/migrations/', import.meta.url));
// The calendar migrations after 017 (018, 019, then 020 and later); 100 belongs to another feature.
const afterGoogleSignIn = /^0(1[89]|[2-9]\d)/;
const after019 = /^0[2-9]\d/;
let db, oldSchema, through019;

async function copyMigrations(dir, keep) {
  for (const name of await readdir(migrations))
    if (name.endsWith('.sql') && keep(name)) await cp(join(migrations, name), join(dir, name));
}

async function seedDemo() {
  const client = await db.connect();
  try {
    await client.query('BEGIN');
    const passwordHash = await bcrypt.hash('demo1234', 4);
    for (const file of SEED_FILES) await file.insert(client, { passwordHash, uploadDir: null });
    await client.query('COMMIT');
  } finally {
    client.release();
  }
}

// A demo database that ran the studio invitations (014–016) and Google sign-in (017).
before(async () => {
  db = createTestDb();
  await resetDb(db);
  oldSchema = await mkdtemp(join(tmpdir(), 'gs-calendar-'));
  await copyMigrations(oldSchema, (name) => !afterGoogleSignIn.test(name));
  through019 = await mkdtemp(join(tmpdir(), 'gs-calendar-019-'));
  await copyMigrations(through019, (name) => !after019.test(name));
  await migrate(db, oldSchema);
  await seedDemo();
  const owner = (await db.query("SELECT id FROM users WHERE role='superadmin' LIMIT 1")).rows[0].id;
  await db.query(
    "INSERT INTO calendar_connection(owner_id,studio,ciphertext) VALUES($1,'studio@example.test','sealed')",
    [owner],
  );
  await db.query(
    "INSERT INTO calendar_outbox(booking_code,studio,recipient,status) VALUES('GS-1020','studio@example.test','linh@gradstudio.test','sent')",
  );
});
after(async () => {
  await db?.end();
  if (oldSchema) await rm(oldSchema, { recursive: true, force: true });
  if (through019) await rm(through019, { recursive: true, force: true });
});

test('Upgrading after 014–017 keeps the studio invitation history and stops the old triggers', async () => {
  assert.deepEqual(
    await migrate(db, through019),
    (await readdir(migrations)).filter((n) => /^01[89]/.test(n)),
  );
  const history = await db.query('SELECT booking_code,status FROM legacy_studio_invitations');
  assert.deepEqual(history.rows, [{ booking_code: 'GS-1020', status: 'sent' }]);
  assert.equal((await db.query('SELECT 1 FROM legacy_studio_calendar')).rowCount, 1);
  await db.query("UPDATE bookings SET status='Đã đặt lịch', booked_at=now() WHERE code='GS-1023'");
  await db.query(
    "UPDATE booking_items SET start_at=start_at+interval '1 hour', end_at=end_at+interval '1 hour' WHERE booking_code='GS-1020'",
  );
  assert.equal((await db.query('SELECT 1 FROM legacy_studio_invitations')).rowCount, 1);
  assert.equal(
    (await db.query('SELECT 1 FROM calendar_events')).rowCount,
    0,
    'nobody is connected',
  );
  const names = (
    await db.query('SELECT tgname FROM pg_trigger WHERE NOT tgisinternal ORDER BY tgname')
  ).rows.map((r) => r.tgname);
  assert.ok(!names.includes('calendar_status') && !names.includes('calendar_schedule'));
});

test('Migration 019 remembers the calendar of a connection made under 018', async () => {
  await resetDb(db);
  const upTo018 = await mkdtemp(join(tmpdir(), 'gs-calendar-018-'));
  try {
    await copyMigrations(upTo018, (name) => !name.startsWith('019') && !after019.test(name));
    await migrate(db, upTo018);
    await seedDemo();
    const linh = (await db.query("SELECT id FROM users WHERE email='linh@gradstudio.test'")).rows[0]
      .id;
    await db.query(
      "INSERT INTO calendar_links(user_id,calendar_id,ciphertext) VALUES($1,'cal-old@group.calendar.google.com','sealed')",
      [linh],
    );
    await db.query(
      "INSERT INTO calendar_links(user_id) SELECT id FROM users WHERE email='customer2@gradstudio.test'",
    );
    assert.deepEqual(await migrate(db, through019), ['019-calendar-known-calendars.sql']);
    const { rows } = await db.query(
      'SELECT user_id, calendar_id, known_calendars FROM calendar_links ORDER BY user_id',
    );
    const byUser = Object.fromEntries(rows.map((r) => [r.user_id, r.known_calendars]));
    assert.deepEqual(byUser[linh], ['cal-old@group.calendar.google.com']);
    assert.equal(rows.length, 2);
    assert.deepEqual(
      rows.filter((r) => r.user_id !== linh).map((r) => r.known_calendars),
      [[]],
    );
    await db.query('SELECT ciphertext FROM calendar_consents LIMIT 1');
  } finally {
    await rm(upTo018, { recursive: true, force: true });
  }
});

test('Migration 020 lets a session be skipped and keeps every calendar row', async () => {
  await resetDb(db);
  await migrate(db, through019);
  await seedDemo();
  const bookings = (await db.query('SELECT code, customer_id FROM bookings ORDER BY code LIMIT 3'))
    .rows;
  for (const [i, b] of bookings.entries())
    await db.query(
      'INSERT INTO calendar_events(booking_code,user_id,revision,status) VALUES($1,$2,$3,$4)',
      [b.code, b.customer_id, 3 + i, ['synced', 'error', 'removed'][i]],
    );
  const rows = 'SELECT booking_code, revision, status, attempts FROM calendar_events ORDER BY 1';
  const before = (await db.query(rows)).rows;
  await assert.rejects(db.query("UPDATE calendar_events SET status='skipped' WHERE revision=3"), {
    code: '23514',
  });
  assert.deepEqual(await migrate(db), ['020-calendar-skipped-sessions.sql']);
  assert.deepEqual((await db.query(rows)).rows, before);
  await db.query("UPDATE calendar_events SET status='skipped' WHERE revision=3");
  await assert.rejects(db.query("UPDATE calendar_events SET status='other' WHERE revision=4"), {
    code: '23514',
  });
  assert.deepEqual(await migrate(db), []);
});
