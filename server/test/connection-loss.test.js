// A database connection that dies while a request holds it fails that request, not the server.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import net from 'node:net';
import { after, before, test } from 'node:test';
import { setTimeout as sleep } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { seed } from '../db/seed/index.js';
import { inTransaction } from '../src/db.js';
import { gatewayEnv } from './helpers/f7.js';
import { createTestDb, resetDb, startTestServer, tokenFor } from './helpers/index.js';

let admin;
let db;
let server;

// Ends the session of `client` as a restart of PostgreSQL does, and lets the news arrive.
async function drop(client) {
  const { rows } = await client.query('SELECT pg_backend_pid() AS pid');
  await admin.query('SELECT pg_terminate_backend($1)', [rows[0].pid]);
  await sleep(200);
}

before(async () => {
  admin = createTestDb();
  await resetDb(admin);
  db = createTestDb();
  server = await startTestServer({
    db,
    mount(app) {
      app.get('/api/test/alive', async (_req, res) => {
        res.json((await db.query('SELECT 1 AS ok')).rows[0]);
      });
    },
  });
});
after(async () => {
  await server?.close();
  await db?.end();
  await admin?.end();
});

// In a process of its own: the test runner would survive the unhandled error that ends a server.
test('npm start survives a connection lost while a booking is being saved', async (t) => {
  await seed(admin);
  const free = net.createServer().listen(0, '127.0.0.1');
  await once(free, 'listening');
  const { port } = free.address();
  free.close();
  await once(free, 'close');
  const child = spawn(process.execPath, ['src/index.js'], {
    cwd: fileURLToPath(new URL('..', import.meta.url)),
    env: { ...process.env, ...gatewayEnv, PORT: String(port), APP_NOW: '2026-10-23T14:00' },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  t.after(() => child.kill());
  let stderr = '';
  child.stderr.on('data', (chunk) => (stderr += chunk));
  await once(child.stdout, 'data');

  // Another session holds GS-1024, so the deposit waits inside its transaction.
  const holder = await admin.connect();
  await holder.query('BEGIN');
  await holder.query("SELECT 1 FROM bookings WHERE code = 'GS-1024' FOR UPDATE");
  const saving = fetch(`http://127.0.0.1:${port}/api/payments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenFor('linh')}` },
    body: JSON.stringify({ bookingCode: 'GS-1024', type: 'deposit' }),
  }).then(
    async (res) => ({ status: res.status, body: await res.json() }),
    (err) => ({ status: 0, body: String(err.cause ?? err) }),
  );
  let ended = 0;
  while (!ended) {
    await sleep(20);
    const { rows } = await admin.query(
      `SELECT pg_terminate_backend(pid) FROM pg_stat_activity
       WHERE datname = current_database() AND wait_event_type = 'Lock'`,
    );
    ended = rows.length;
  }
  const answer = await saving;
  await holder.query('ROLLBACK');
  holder.release();
  assert.equal(answer.status, 500, `${JSON.stringify(answer.body)}\n${stderr}`);
  assert.equal(answer.body.error.code, 'INTERNAL');
  const next = await fetch(`http://127.0.0.1:${port}/api/catalogue`);
  assert.equal(next.status, 200);
  assert.equal(child.exitCode, null);
});

test('the lost connection does not go back to the pool', async () => {
  await assert.rejects(inTransaction(db, async (q) => drop(q)));
  assert.equal(db.totalCount, db.idleCount);
  const { rows } = await db.query('SELECT 1 AS ok');
  assert.equal(rows[0].ok, 1);
});

test('the first error of a transaction is the one reported, not the failed ROLLBACK', async () => {
  const cause = new Error('the work failed');
  await assert.rejects(
    inTransaction(db, async (q) => {
      await drop(q);
      throw cause;
    }),
    (err) => err === cause,
  );
});

test('a client taken from the pool directly, as the calendar worker does, does not stop the server', async () => {
  const client = await db.connect();
  await drop(client);
  await assert.rejects(client.query('SELECT 1'));
  client.release();
  assert.equal((await server.request('GET', '/api/test/alive')).status, 200);
});
