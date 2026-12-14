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
let db, oldSchema;

// A demo database that ran the studio invitations (014–016) and Google sign-in (017).
before(async () => {
  db = createTestDb();
  await resetDb(db);
  oldSchema = await mkdtemp(join(tmpdir(), 'gs-calendar-'));
  for (const name of await readdir(migrations))
    if (name.endsWith('.sql') && !name.startsWith('018'))
      await cp(join(migrations, name), join(oldSchema, name));
  await migrate(db, oldSchema);
  const client = await db.connect();
  try {
    await client.query('BEGIN');
    const passwordHash = await bcrypt.hash('demo1234', 4);
    for (const file of SEED_FILES) await file.insert(client, { passwordHash, uploadDir: null });
    await client.query('COMMIT');
  } finally {
    client.release();
  }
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
});

test('Upgrading after 014–017 keeps the studio invitation history and stops the old triggers', async () => {
  assert.deepEqual(
    await migrate(db),
    (await readdir(migrations)).filter((n) => n.startsWith('018')),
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
