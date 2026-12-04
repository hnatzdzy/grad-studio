import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import { createServer } from 'node:net';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { seededTestDb } from './helpers/index.js';

const SERVER_DIR = fileURLToPath(new URL('..', import.meta.url));
const ENTRY = join(SERVER_DIR, 'src', 'index.js');

async function sourceFiles(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = await Promise.all(
    entries.map((e) => (e.isDirectory() ? sourceFiles(join(dir, e.name)) : [join(dir, e.name)])),
  );
  return files.flat().filter((f) => f.endsWith('.js'));
}

const freePort = () =>
  new Promise((resolve) => {
    const probe = createServer().listen(0, '127.0.0.1', () => {
      const { port } = probe.address();
      probe.close(() => resolve(port));
    });
  });

describe('S2 secret in the code', () => {
  let db;
  before(async () => {
    db = await seededTestDb();
  });
  after(() => db.end());

  test('S2 without JWT_SECRET the server stops with a message instead of starting', () => {
    const env = { PATH: process.env.PATH, DATABASE_URL: process.env.DATABASE_URL, PORT: '0' };
    const run = spawnSync(process.execPath, [ENTRY], { env, encoding: 'utf8', timeout: 20000 });
    assert.equal(run.status, 1);
    assert.match(run.stderr, /JWT_SECRET/);
    assert.doesNotMatch(run.stdout, /listening/);
  });

  test('S2 with a JWT_SECRET the same server starts and signs a demo account in', async () => {
    const port = await freePort();
    const env = {
      PATH: process.env.PATH,
      DATABASE_URL: process.env.DATABASE_URL,
      JWT_SECRET: randomBytes(32).toString('hex'),
      PORT: String(port),
    };
    const child = spawn(process.execPath, [ENTRY], { env, stdio: ['ignore', 'pipe', 'pipe'] });
    try {
      await new Promise((resolve, reject) => {
        const timer = setTimeout(
          () => reject(new Error('the server did not start in 15 s')),
          15000,
        );
        child.stdout.on('data', (chunk) => {
          if (String(chunk).includes('listening')) {
            clearTimeout(timer);
            resolve();
          }
        });
        child.on('exit', (code) => reject(new Error(`the server exited with ${code}`)));
      });
      const res = await fetch(`http://127.0.0.1:${port}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'linh@gradstudio.test', password: 'demo1234' }),
      });
      assert.equal(res.status, 200);
    } finally {
      child.kill();
    }
  });

  test('S2 only src/config.js reads process.env, and no value falls back to a literal', async () => {
    for (const file of await sourceFiles(join(SERVER_DIR, 'src'))) {
      const text = await readFile(file, 'utf8');
      if (!file.endsWith(join('src', 'config.js'))) {
        assert.doesNotMatch(text, /process\.env/, file);
      }
      assert.doesNotMatch(
        text,
        /env\.[A-Z_]+\s*(\|\||\?\?)\s*['"`]/,
        `${file}: a literal fallback`,
      );
    }
  });

  test('S2 .env.example lists every variable src/config.js reads', async () => {
    const config = await readFile(join(SERVER_DIR, 'src', 'config.js'), 'utf8');
    const read = new Set([...config.matchAll(/env\.([A-Z_]+)/g)].map((m) => m[1]));
    for (const name of config.matchAll(/'([A-Z_]+)'/g)) {
      if (name[1].includes('_') || name[1] === 'PORT') read.add(name[1]);
    }
    const example = await readFile(join(SERVER_DIR, '.env.example'), 'utf8');
    const listed = new Set([...example.matchAll(/^([A-Z_]+)=/gm)].map((m) => m[1]));
    for (const name of read) assert.ok(listed.has(name), `${name} is missing from .env.example`);
  });
});
