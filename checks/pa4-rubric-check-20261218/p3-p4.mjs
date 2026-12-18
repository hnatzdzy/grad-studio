// Parts 3 (JWT: edited payload, role on sign-up) and 4 (seed twice gives the same state).
import { Buffer } from 'node:buffer';
import console from 'node:console';
import { freshDb, seed, sql, start, stop, login, req } from './lib.mjs';

const out = [];
const log = (...a) => {
  const s = a.join(' ');
  out.push(s);
  console.info(s);
};

// ---------- part 4
async function dump(db) {
  const tables = (
    await sql(
      db,
      "select table_name from information_schema.tables where table_schema='public' and table_type='BASE TABLE' order by 1",
    )
  ).map((r) => r.table_name);
  const d = {};
  for (const t of tables) {
    const cols = (
      await sql(
        db,
        "select column_name from information_schema.columns where table_schema='public' and table_name=$1 order by ordinal_position",
        [t],
      )
    ).map((r) => r.column_name);
    const keep = cols.filter((c) => !/password_hash|^applied_at$/.test(c));
    if (!keep.length) continue;
    const rows = await sql(db, `select ${keep.map((c) => `"${c}"`).join(',')} from "${t}"`);
    d[t] = rows.map((r) => JSON.stringify(r)).sort();
  }
  const seqs = await sql(
    db,
    "select sequencename, last_value from pg_sequences where schemaname='public' order by 1",
  );
  d.__sequences = seqs.map((r) => JSON.stringify(r));
  return d;
}
await freshDb('c1_seed');
seed('c1_seed');
const a = await dump('c1_seed');
seed('c1_seed');
const b = await dump('c1_seed');
const diffs = [];
for (const t of new Set([...Object.keys(a), ...Object.keys(b)])) {
  const x = JSON.stringify(a[t]);
  const y = JSON.stringify(b[t]);
  if (x !== y) diffs.push(`${t}: ${a[t]?.length ?? 0} rows → ${b[t]?.length ?? 0} rows`);
}
const rowCount = Object.entries(a)
  .filter(([k]) => k !== '__sequences')
  .reduce((n, [, v]) => n + v.length, 0);
log(
  `P4 seed twice: ${Object.keys(a).length - 1} tables, ${rowCount} rows; differences: ${diffs.length ? diffs.join('; ') : 'none'}`,
);
const pw = await sql(
  'c1_seed',
  "select count(*)::int n from users where password_hash like '%demo1234%' or password_hash not like '$2%'",
);
log(`P4 users whose hash contains demo1234 or is not bcrypt: ${pw[0].n}`);

// ---------- part 3
await freshDb('c1_jwt');
seed('c1_jwt');
const s = await start('c1_jwt');
log(`P3 server ready: ${s.ok} in ${s.ms} ms`);
const t = await login('linh@gradstudio.test');
const [h, p, sig] = t.split('.');
const payload = JSON.parse(Buffer.from(p, 'base64url').toString());
log(`P3 Linh token payload keys: ${Object.keys(payload).join(', ')}; role=${payload.role}`);
const ok = await req('GET', '/api/bookings', { token: t });
log(`P3 genuine token GET /api/bookings → ${ok.status}`);
for (const [label, change] of [
  ['role admin', { role: 'admin' }],
  ['role superadmin', { role: 'superadmin' }],
  ['exp +1 year', { exp: payload.exp + 365 * 86400 }],
  ['sub of Thảo', { sub: 'u-thao', id: 'u-thao', userId: 'u-thao' }],
]) {
  const edited = `${h}.${Buffer.from(JSON.stringify({ ...payload, ...change })).toString('base64url')}.${sig}`;
  for (const path of ['/api/admin/bookings', '/api/auth/me']) {
    const r = await req('GET', path, { token: edited });
    log(
      `P3 edited payload (${label}), signature kept: GET ${path} → ${r.status} ${r.json?.error?.code ?? ''}`,
    );
  }
}
const reg = await req('POST', '/api/auth/register', {
  body: {
    name: 'Thử Role',
    email: 'role.c1@example.test',
    phone: '0912345670',
    password: 'kyyeu2026',
    role: 'admin',
  },
});
log(
  `P3 register with role "admin" → ${reg.status} ${reg.json?.error?.code ?? ''} ${JSON.stringify(reg.json?.error?.details ?? reg.json)}`,
);
const stored = await sql('c1_jwt', "select role from users where email='role.c1@example.test'");
log(
  `P3 stored rows for that e-mail: ${stored.length ? stored.map((r) => r.role).join(',') : 'none'}`,
);
const reg2 = await req('POST', '/api/auth/register', {
  body: {
    name: 'Thử Role',
    email: 'role2.c1@example.test',
    phone: '0912345671',
    password: 'kyyeu2026',
  },
});
const stored2 = await sql('c1_jwt', "select role from users where email='role2.c1@example.test'");
log(
  `P3 register without role → ${reg2.status}, stored role ${stored2.map((r) => r.role).join(',')}`,
);
await stop();
