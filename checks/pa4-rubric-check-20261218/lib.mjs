// Shared helpers for the check-1 scripts. Runs inside node:22-slim on the internal network gs-c1,
// with the clean copy of main at /app and this folder at /c1.
import process from 'node:process';
import { spawn, spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';

const { fetch, setTimeout } = globalThis;
const require = createRequire('/app/server/package.json');
const pg = require('pg');
export const PORT = 3101;
export const BASE = `http://127.0.0.1:${PORT}`;
export const dbUrl = (name) => `postgres://postgres@gs-c1-pg:5432/${name}`;
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export async function freshDb(name) {
  const c = new pg.Client({ connectionString: dbUrl('postgres') });
  await c.connect();
  await c.query(`DROP DATABASE IF EXISTS "${name}" WITH (FORCE)`);
  await c.query(`CREATE DATABASE "${name}"`);
  await c.end();
}

export async function sql(name, text, params = []) {
  const c = new pg.Client({ connectionString: dbUrl(name) });
  await c.connect();
  try {
    return (await c.query(text, params)).rows;
  } finally {
    await c.end();
  }
}

export function seed(name, cwd = '/app/server') {
  const r = spawnSync('npm', ['run', 'seed'], {
    cwd,
    env: { ...process.env, DATABASE_URL: dbUrl(name) },
    encoding: 'utf8',
  });
  if (r.status !== 0) throw new Error(`seed failed: ${r.stderr || r.stdout}`);
}

let child = null;
export async function start(name, extraEnv = {}, cwd = '/app/server') {
  child = spawn('node', ['--env-file-if-exists=.env', 'src/index.js'], {
    cwd,
    env: { ...process.env, DATABASE_URL: dbUrl(name), ...extraEnv },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let log = '';
  child.stdout.on('data', (d) => (log += d));
  child.stderr.on('data', (d) => (log += d));
  const t0 = Date.now();
  while (Date.now() - t0 < 30000) {
    if (child.exitCode !== null) return { ok: false, log, ms: Date.now() - t0 };
    try {
      await fetch(`${BASE}/api/catalogue`);
      return { ok: true, log, ms: Date.now() - t0 };
    } catch {
      await sleep(150);
    }
  }
  return { ok: false, log, ms: Date.now() - t0 };
}

export async function stop() {
  if (!child) return;
  const c = child;
  child = null;
  if (c.exitCode === null) {
    c.kill('SIGTERM');
    for (let i = 0; i < 50 && c.exitCode === null; i++) await sleep(100);
    if (c.exitCode === null) c.kill('SIGKILL');
  }
}

export async function login(email, password = 'demo1234') {
  const r = await fetch(`${BASE}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  const j = await r.json();
  return j.token;
}

export async function req(method, path, { token, body, raw, headers = {} } = {}) {
  const h = { ...headers };
  if (token) h.Authorization = `Bearer ${token}`;
  let payload;
  if (raw !== undefined) {
    h['Content-Type'] = 'application/json';
    payload = raw;
  } else if (body !== undefined) {
    h['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }
  const r = await fetch(`${BASE}${path}`, { method, headers: h, body: payload });
  const text = await r.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    /* not JSON */
  }
  return { status: r.status, json, text, headers: r.headers };
}
