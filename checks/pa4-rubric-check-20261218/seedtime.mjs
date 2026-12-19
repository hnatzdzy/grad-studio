import console from 'node:console';
import { performance } from 'node:perf_hooks';
const { createDb } = await import('/app/server/src/db.js');
const { seed } = await import('/app/server/db/seed/index.js');
const db = createDb('postgres://postgres@gs-c1-pg:5432/c1_seedtime');
await seed(db, { uploadDir: '/tmp/up' });
const t = [];
for (let i = 0; i < 15; i++) {
  const s = performance.now();
  await seed(db, { uploadDir: '/tmp/up' });
  t.push(performance.now() - s);
}
t.sort((a, b) => a - b);
console.info(
  `reseed median ${t[7].toFixed(0)} ms, min ${t[0].toFixed(0)}, max ${t[14].toFixed(0)}`,
);
await db.end();
