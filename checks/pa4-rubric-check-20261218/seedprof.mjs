import console from 'node:console';
import { performance } from 'node:perf_hooks';
import bcrypt from 'bcryptjs';
const { createDb, migrate } = await import('/app/server/src/db.js');
const idx = await import('/app/server/db/seed/index.js');
const db = createDb('postgres://postgres@gs-c1-pg:5432/c1_seedtime');
await idx.seed(db, { uploadDir: '/tmp/up' });
const hash = await bcrypt.hash('demo1234', 10);
const N = 12;
const acc = {};
let mig = 0;
for (let i = 0; i < N; i++) {
  let s = performance.now();
  await migrate(db);
  mig += performance.now() - s;
  const client = await db.connect();
  await client.query('BEGIN');
  for (const f of [...idx.SEED_FILES].reverse()) {
    s = performance.now();
    await f.remove(client);
    const k = 'remove ' + (f.name ?? idx.SEED_FILES.indexOf(f));
    acc[k] = (acc[k] ?? 0) + performance.now() - s;
  }
  for (const f of idx.SEED_FILES) {
    s = performance.now();
    await f.insert(client, { passwordHash: hash, uploadDir: '/tmp/up' });
    const k = 'insert ' + idx.SEED_FILES.indexOf(f);
    acc[k] = (acc[k] ?? 0) + performance.now() - s;
  }
  s = performance.now();
  await client.query('COMMIT');
  acc.commit = (acc.commit ?? 0) + performance.now() - s;
  client.release();
}
console.info(`migrate ${(mig / N).toFixed(1)} ms per seed`);
const names = [
  'users',
  'catalogue',
  'schedule',
  'conversations',
  'bookings',
  'payments',
  'gallery',
  'reminders',
];
let tot = mig / N;
for (const [k, v] of Object.entries(acc).sort((a, b) => b[1] - a[1])) {
  const m = k.match(/(\d+)$/);
  console.info(`${(v / N).toFixed(1).padStart(7)} ms  ${m ? k.replace(/\d+$/, names[m[1]]) : k}`);
  tot += v / N;
}
console.info(`sum ${tot.toFixed(0)} ms`);
await db.end();
