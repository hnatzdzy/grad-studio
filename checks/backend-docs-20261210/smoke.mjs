// Destructive documentation smoke check; use a disposable PostgreSQL database only.
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { once } from 'node:events';
import { copyFile, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { performance } from 'node:perf_hooks';
import { fileURLToPath, URL } from 'node:url';
import { setTimeout } from 'node:timers/promises';
import process from 'node:process';
import console from 'node:console';

const { fetch } = globalThis;
const root = fileURLToPath(new URL('../../', import.meta.url));
assert.ok(new URL(process.env.DATABASE_URL).pathname.endsWith('_test'));
const temporary = await mkdtemp(join(tmpdir(), 'gradstudio-docs-'));
const env = {
  ...process.env,
  PORT: '43819',
  JWT_SECRET: randomBytes(32).toString('hex'),
  UPLOAD_DIR: join(temporary, 'uploads'),
  APP_NOW: '2026-10-23T14:00',
};
const commands = [];
const checks = [];
let server;
function command(args, options = {}) {
  const result = spawnSync('npm', args, {
    cwd: join(root, 'server'),
    env,
    encoding: 'utf8',
    timeout: 30000,
    ...options,
  });
  assert.equal(result.status, 0, result.stderr || result.error?.message);
  commands.push({ args, exit: result.status, stdout: result.stdout.trim() });
}
async function request(method, path, expected, token, body) {
  const response = await fetch(`http://127.0.0.1:${env.PORT}${path}`, {
    method,
    headers: {
      ...(token && { Authorization: `Bearer ${token}` }),
      ...(body && { 'Content-Type': 'application/json' }),
    },
    ...(body && { body: JSON.stringify(body) }),
  });
  const data = await response.json();
  assert.equal(response.status, expected, `${method} ${path}: ${JSON.stringify(data)}`);
  checks.push({ method, path, status: response.status });
  return data;
}
try {
  await copyFile(join(root, 'server/.env.example'), join(temporary, '.env'));
  command(['run', 'seed']);
  command(['run', 'migrate']);
  command(['run', 'seed']);
  command(['run', 'migrate']);
  const started = performance.now();
  server = spawn('npm', ['start'], {
    cwd: join(root, 'server'),
    env,
    stdio: 'pipe',
    detached: true,
  });
  let output = '';
  server.stdout.on('data', (chunk) => (output += chunk));
  server.stderr.on('data', (chunk) => (output += chunk));
  while (!output.includes('GradStudio server listening')) {
    assert.ok(performance.now() - started < 30000, output);
    assert.equal(server.exitCode, null, output);
    await setTimeout(25);
  }
  const startupMs = Math.round(performance.now() - started);
  const tokens = {};
  for (const user of ['linh', 'customer2', 'thao', 'superadmin']) {
    const data = await request('POST', '/api/auth/login', 200, null, {
      email: `${user}@gradstudio.test`,
      password: 'demo1234',
    });
    assert.equal(typeof data.token, 'string');
    tokens[user] = data.token;
  }
  await request('GET', '/api/auth/me', 401);
  await request('GET', '/api/auth/me', 200, tokens.linh);
  const booking = await request('GET', '/api/bookings/GS-1024', 200, tokens.linh);
  assert.equal(booking.booking.code, 'GS-1024');
  await request('GET', '/api/bookings/GS-1024', 403, tokens.customer2);
  await request('GET', '/api/bookings/GS-1024?mode=error', 200, tokens.linh);
  const availability = await request('POST', '/api/availability/check', 200, tokens.thao, {
    items: [
      {
        resources: ['staff:mai'],
        start: '2026-10-24T13:00:00+07:00',
        end: '2026-10-24T14:00:00+07:00',
      },
      {
        resources: ['staff:tuan', 'room:phong-b'],
        start: '2026-10-24T14:00:00+07:00',
        end: '2026-10-24T16:00:00+07:00',
      },
    ],
  });
  assert.equal(availability.available, true);
  await request('GET', '/api/admin/accounts', 200, tokens.superadmin);
  await request('GET', '/api/admin/settings', 200, tokens.superadmin);
  await request('GET', '/api/admin/settings', 403, tokens.thao);
  await request('GET', '/api/admin/notifications', 200, tokens.thao);
  await request('GET', '/api/admin/notifications', 403, tokens.superadmin);
  await request('GET', '/api/payments/providers', 200, tokens.linh);
  await request('GET', '/api/reminders', 200, tokens.linh);
  await request('GET', '/api/bookings/%ZZ', 400, tokens.linh);
  console.info(JSON.stringify({ node: process.version, startupMs, commands, checks }, null, 2));
} finally {
  // npm's child must receive the signal too; this diagnostic runs on Linux Node 22.
  if (server) {
    const closed = once(server, 'close');
    process.kill(-server.pid, 'SIGTERM');
    await closed;
  }
  await rm(temporary, { recursive: true, force: true });
}
