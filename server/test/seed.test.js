import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import bcrypt from 'bcryptjs';
import { seed } from '../db/seed/index.js';
import { createTestDb, resetDb, startTestServer } from './helpers/index.js';

// Every row of every table and the state of every sequence, in a stable order. The password hash
// is left out: bcrypt salts each hash, so it differs between two seeds by design.
async function dump(db) {
  const tables = (
    await db.query(
      "SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' AND table_name <> 'schema_migrations' ORDER BY 1",
    )
  ).rows.map((r) => r.table_name);
  const state = {};
  for (const table of tables) {
    const { rows } = await db.query(`SELECT * FROM "${table}"`);
    state[table] = rows.map(({ password_hash: _hash, ...row }) => JSON.stringify(row)).sort();
  }
  const sequences = (
    await db.query(
      "SELECT sequence_name FROM information_schema.sequences WHERE sequence_schema = 'public' ORDER BY 1",
    )
  ).rows.map((r) => r.sequence_name);
  for (const name of sequences) {
    const { rows } = await db.query(`SELECT last_value, is_called FROM "${name}"`);
    state[`sequence ${name}`] = rows[0];
  }
  return state;
}

describe('seed', () => {
  let db;
  let uploadDir;
  before(async () => {
    db = createTestDb();
    uploadDir = await mkdtemp(join(tmpdir(), 'gradstudio-seed-'));
    await resetDb(db);
    await seed(db, { uploadDir });
  });
  after(() => db.end());

  test('seed: a seeded database seeded again ends in the same state as an empty one seeded once', async () => {
    const once = await dump(db);
    // Changes the API could have made in between: a new account, a paid deposit, a new message.
    await db.query(
      "INSERT INTO users (id, email, password_hash, name, role) VALUES ('u-1', 'new@gradstudio.test', '$2a$10$abcdefghijklmnopqrstuv', 'Mới', 'customer')",
    );
    await db.query(
      "UPDATE bookings SET status = 'Đã đặt lịch', booked_at = now() WHERE code = 'GS-1024'",
    );
    await db.query("SELECT nextval('payment_number_seq')");
    await seed(db, { uploadDir });
    assert.deepEqual(await dump(db), once);
  });

  test('seed: no password is stored as text; every hash is bcrypt and matches demo1234', async () => {
    const columns = (
      await db.query(
        "SELECT column_name FROM information_schema.columns WHERE table_name = 'users'",
      )
    ).rows.map((r) => r.column_name);
    assert.ok(!columns.includes('password'));
    const { rows } = await db.query('SELECT id, password_hash FROM users');
    assert.ok(rows.length >= 7);
    for (const { id, password_hash: hash } of rows) {
      assert.notEqual(hash, 'demo1234', id);
      assert.match(hash, /^\$2[aby]\$10\$/, id);
      assert.ok(await bcrypt.compare('demo1234', hash), id);
    }
  });

  test('seed: the seven demo accounts of FRONTEND.md §3 exist with their roles', async () => {
    const { rows } = await db.query('SELECT id, email, role, status FROM users ORDER BY id');
    const byId = Object.fromEntries(rows.map((r) => [r.id, r]));
    const expected = {
      'u-linh': 'customer',
      'u-customer2': 'customer',
      'u-thao': 'admin',
      'u-mai': 'staff',
      'u-tuan': 'staff',
      'u-staff3': 'staff',
      'u-superadmin': 'superadmin',
    };
    for (const [id, role] of Object.entries(expected)) {
      assert.equal(byId[id]?.role, role, id);
      assert.equal(byId[id].email, `${id.slice(2)}@gradstudio.test`);
      assert.equal(byId[id].status, 'active');
    }
  });

  test('seed: GS-1024 tells the story: Premium, 1.800.000đ, 540.000đ deposit, Mai 13:00 then Tuấn in Phòng B 14:00', async () => {
    const { rows } = await db.query("SELECT * FROM bookings WHERE code = 'GS-1024'");
    const b = rows[0];
    assert.equal(b.customer_id, 'u-linh');
    assert.equal(b.created_by, 'u-thao');
    assert.equal(b.conversation_id, 'conv-linh-1024');
    assert.equal(b.package_name, 'Gói Tốt nghiệp Premium');
    assert.equal(b.shoot_type, 'Tốt nghiệp cá nhân');
    assert.deepEqual(
      [b.price, b.deposit, b.remaining, b.edited_photos],
      [1800000, 540000, 1260000, 30],
    );
    assert.equal(b.status, 'Chờ cọc 30%');
    const items = await db.query(
      `SELECT i.label, i.start_at, i.end_at, array_agg(r.resource ORDER BY r.resource) AS resources
       FROM booking_items i JOIN booking_item_resources r ON r.item_id = i.id
       WHERE i.booking_code = 'GS-1024' GROUP BY i.id ORDER BY i.position`,
    );
    assert.deepEqual(
      items.rows.map((i) => [
        i.label,
        i.start_at.toISOString(),
        i.end_at.toISOString(),
        i.resources,
      ]),
      [
        ['Trang điểm', '2026-10-24T06:00:00.000Z', '2026-10-24T07:00:00.000Z', ['staff:mai']],
        [
          'Chụp ảnh',
          '2026-10-24T07:00:00.000Z',
          '2026-10-24T09:00:00.000Z',
          ['room:phong-b', 'staff:tuan'],
        ],
      ],
    );
    const assigned = await db.query(
      "SELECT job_type, user_id FROM booking_assignments WHERE booking_code = 'GS-1024' ORDER BY job_type",
    );
    assert.deepEqual(assigned.rows, [
      { job_type: 'edit', user_id: 'u-tuan' },
      { job_type: 'makeup', user_id: 'u-mai' },
      { job_type: 'shoot', user_id: 'u-tuan' },
    ]);
    // Waiting for the deposit: no job and no reminder yet (reminders.md).
    assert.equal((await db.query("SELECT 1 FROM jobs WHERE booking_code = 'GS-1024'")).rowCount, 0);
    assert.equal(
      (await db.query("SELECT 1 FROM reminders WHERE booking_code = 'GS-1024'")).rowCount,
      0,
    );
  });

  test('seed: Mai is busy 08:00–12:00 on 24/10/2026 and the reminder setting is 24 hours', async () => {
    const busy = await db.query(
      "SELECT start_at, end_at FROM busy_blocks WHERE resource = 'staff:mai'",
    );
    assert.deepEqual(
      busy.rows.map((r) => [r.start_at.toISOString(), r.end_at.toISOString()]),
      [['2026-10-24T01:00:00.000Z', '2026-10-24T05:00:00.000Z']],
    );
    const settings = await db.query('SELECT reminder_lead_hours FROM settings');
    assert.equal(settings.rows[0].reminder_lead_hours, 24);
  });

  test('seed: one conversation is agreed with no booking yet, one has a proposal not answered', async () => {
    const { rows } = await db.query(
      `SELECT c.id, c.status, p.status AS proposal, b.code
       FROM conversations c LEFT JOIN proposals p ON p.id = c.current_proposal_id
       LEFT JOIN bookings b ON b.conversation_id = c.id
       WHERE c.id IN ('conv-offer-accepted', 'conv-linh-pending') ORDER BY c.id`,
    );
    assert.deepEqual(rows, [
      { id: 'conv-linh-pending', status: 'Đang tư vấn', proposal: 'pending', code: null },
      { id: 'conv-offer-accepted', status: 'Đã chốt lịch', proposal: 'accepted', code: null },
    ]);
  });

  test('seed: customer2 has a conversation of their own and staff3 has nothing on GS-1024', async () => {
    const own = await db.query("SELECT id FROM conversations WHERE customer_id = 'u-customer2'");
    assert.ok(own.rowCount >= 1);
    const staff3 = await db.query(
      `SELECT 1 FROM booking_assignments WHERE user_id = 'u-staff3'
       UNION ALL SELECT 1 FROM jobs WHERE user_id = 'u-staff3'`,
    );
    assert.equal(staff3.rowCount, 0);
  });

  test('seed: staff jobs, preview photos with their files, and reminders exist', async () => {
    const jobs = await db.query(
      "SELECT id, status FROM jobs WHERE booking_code = 'GS-1020' ORDER BY id",
    );
    assert.deepEqual(jobs.rows, [
      { id: 'job-GS-1020-edit', status: 'Chưa bắt đầu' },
      { id: 'job-GS-1020-makeup', status: 'Hoàn thành' },
      { id: 'job-GS-1020-shoot', status: 'Hoàn thành' },
    ]);
    const previews = await db.query('SELECT file_name FROM previews ORDER BY id');
    assert.equal(previews.rowCount, 19);
    const perBooking = await db.query(
      'SELECT booking_code, count(*)::int AS n FROM previews GROUP BY booking_code ORDER BY booking_code',
    );
    assert.deepEqual(perBooking.rows, [
      { booking_code: 'GS-1019', n: 4 },
      { booking_code: 'GS-1020', n: 12 },
      { booking_code: 'GS-1022', n: 3 },
    ]);
    const files = await readdir(uploadDir);
    for (const { file_name: name } of previews.rows) assert.ok(files.includes(name), name);
    const reminders = await db.query(
      'SELECT booking_code, email_status FROM reminders ORDER BY id',
    );
    assert.deepEqual(reminders.rows, [
      { booking_code: 'GS-1022', email_status: 'Đã gửi' },
      { booking_code: 'GS-1020', email_status: 'Đã gửi' },
      { booking_code: 'GS-1019', email_status: 'Đã gửi' },
    ]);
  });

  test('seed: every booked or completed booking has the reminder its deposit set, for its earliest milestone (R4)', async () => {
    const { rows } = await db.query(
      `SELECT b.code, b.status,
              (SELECT count(*)::int FROM reminders r WHERE r.booking_code = b.code AND r.replaced_at IS NULL) AS reminders,
              (SELECT min(start_at) FROM booking_items i WHERE i.booking_code = b.code) AS earliest,
              (SELECT r.milestone_at FROM reminders r WHERE r.booking_code = b.code AND r.replaced_at IS NULL) AS milestone_at,
              (SELECT r.send_at FROM reminders r WHERE r.booking_code = b.code AND r.replaced_at IS NULL) AS send_at,
              (SELECT r.sent_at FROM reminders r WHERE r.booking_code = b.code AND r.replaced_at IS NULL) AS sent_at
         FROM bookings b WHERE b.status IN ('Đã đặt lịch', 'Hoàn thành') ORDER BY b.code`,
    );
    assert.deepEqual(
      rows.map((r) => r.code),
      ['GS-1019', 'GS-1020', 'GS-1022'],
    );
    for (const r of rows) {
      assert.equal(r.reminders, 1, `${r.code} has one reminder`);
      assert.deepEqual(r.milestone_at, r.earliest, `${r.code} is about its earliest milestone`);
      assert.ok(r.send_at <= r.milestone_at, `${r.code} is sent before its milestone`);
      assert.ok(r.sent_at, `${r.code} was sent, its shoot is over on 23/10`);
    }
    // Sent 24 hours before the make-up at 08:30, as GS-1020's is (the default lead, inside the window).
    const gs1019 = rows.find((r) => r.code === 'GS-1019');
    assert.equal(gs1019.milestone_at.toISOString(), '2026-10-10T01:30:00.000Z');
    assert.equal(gs1019.send_at.toISOString(), '2026-10-09T01:30:00.000Z');
  });

  test("seed: Phúc's account lists the reminder of GS-1019 over HTTP (R4, R9)", async () => {
    const server = await startTestServer({ db });
    try {
      const login = await server.request('POST', '/api/auth/login', {
        body: { email: 'phuc@gradstudio.test', password: 'demo1234' },
      });
      assert.equal(login.status, 200, login.text);
      const res = await server.request('GET', '/api/reminders', { token: login.body.token });
      assert.equal(res.status, 200, res.text);
      assert.deepEqual(res.body.reminders, [
        {
          id: 'rem-9019',
          bookingCode: 'GS-1019',
          milestone: 'Trang điểm 08:30 ngày 10/10/2026',
          sendAt: '2026-10-09T08:30:00+07:00',
          channels: ['email', 'account'],
          emailStatus: 'Đã gửi',
        },
      ]);
    } finally {
      await server.close();
    }
  });

  test('seed: no reminder is waiting to be sent for a shoot that is already over', async () => {
    // With APP_NOW on 23/10, npm run reminders must find nothing to send for 17/10 or 22/10.
    const { rows } = await db.query(
      `SELECT r.id FROM reminders r WHERE r.email_status = 'Chưa gửi' AND r.replaced_at IS NULL
         AND r.milestone_at <= '2026-10-23T14:00:00+07:00'`,
    );
    assert.deepEqual(rows, []);
    const sent = await db.query(
      'SELECT send_at, sent_at, created_at FROM reminders WHERE send_at < created_at',
    );
    assert.deepEqual(sent.rows, [], 'no reminder is due before it was made');
  });
});
