// Seed an empty database, then dump every row of every table (in table order, rows sorted as text)
// and every sequence, so two versions of the seed can be compared exactly. Usage: node seeddump.mjs <out>
import console from 'node:console';
import process from 'node:process';
import fs from 'node:fs';
const { createDb } = await import('/app/server/src/db.js');
const { seed } = await import('/app/server/db/seed/index.js');
const db = createDb('postgres://postgres@gs-c1-pg:5432/c1_seeddump');
await db.query('DROP SCHEMA IF EXISTS public CASCADE; CREATE SCHEMA public');
await seed(db, { uploadDir: '/tmp/up-' + process.argv[2] });
const out = {};
const tables = (
  await db.query(
    "SELECT table_name FROM information_schema.tables WHERE table_schema='public' AND table_name<>'schema_migrations' ORDER BY 1",
  )
).rows.map((r) => r.table_name);
for (const t of tables)
  out[t] = (await db.query(`SELECT * FROM "${t}"`)).rows
    .map(({ password_hash: _h, ...r }) => JSON.stringify(r))
    .sort();
for (const { sequence_name: n } of (
  await db.query(
    "SELECT sequence_name FROM information_schema.sequences WHERE sequence_schema='public' ORDER BY 1",
  )
).rows)
  out['seq ' + n] = (await db.query(`SELECT last_value, is_called FROM "${n}"`)).rows[0];
// Insertion order matters for serial ids and seq; keep the physical order of the serial tables too.
for (const [t, k] of [
  ['messages', 'seq'],
  ['booking_items', 'id'],
  ['extras', 'id'],
]) {
  const c = (
    await db.query(
      `SELECT column_name FROM information_schema.columns WHERE table_name=$1 AND column_name=$2`,
      [t, k],
    )
  ).rows.length;
  if (c)
    out['order ' + t] = (await db.query(`SELECT * FROM "${t}" ORDER BY "${k}"`)).rows.map((r) =>
      JSON.stringify(r),
    );
}
fs.writeFileSync(process.argv[2], JSON.stringify(out, null, 1));
console.info(
  'tables',
  tables.length,
  'rows',
  tables.reduce((n, t) => n + out[t].length, 0),
);
await db.end();
