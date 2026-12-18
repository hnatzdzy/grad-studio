// Part 1: validation of every POST, PUT and PATCH of docs/api/README.md, and 404 for a missing id.
// The valid request of each endpoint is the first example in its contract file answered 2xx; each
// changed request runs on its own copy of the seeded database (CREATE DATABASE … TEMPLATE) with a
// fresh server. FAIL = a rubric breach; NOTE = to read against the contract by hand.
import console from 'node:console';
import fs from 'node:fs';
import { start, stop, login, req, sql, dbUrl, seed, freshDb } from './lib.mjs';
import { createRequire } from 'node:module';

const pg = createRequire('/app/server/package.json')('pg');
const API = '/app/docs/api';
const readme = fs.readFileSync(`${API}/README.md`, 'utf8');
const endpoints = [
  ...readme.matchAll(/^\| (GET|POST|PUT|PATCH|DELETE) \| `([^`]+)` \| [^|]+\| \[([^\]]+)\]/gm),
].map((m) => ({ method: m[1], path: m[2], file: m[3] }));
const rx = (p) => new RegExp('^' + p.replace(/\{[^}]+\}/g, '[^/?]+') + '(\\?.*)?$');

function examples(file) {
  const text = fs.readFileSync(`${API}/${file}`, 'utf8');
  const blocks = [...text.matchAll(/```http\n([\s\S]*?)```/g)].map((m) => m[1]);
  const out = [];
  for (let i = 0; i < blocks.length - 1; i++) {
    const m = blocks[i].match(/^(GET|POST|PUT|PATCH|DELETE) (\S+) HTTP\/1\.1\n/);
    const s = blocks[i + 1].match(/^HTTP\/1\.1 (\d+)/);
    if (!m || !s) continue;
    const [head, ...rest] = blocks[i].split(/\n\n/);
    out.push({
      method: m[1],
      path: m[2],
      who: head.match(/\{\{token:(\w+)\}\}/)?.[1],
      ctype: head.match(/Content-Type: (\S+)/)?.[1],
      body: rest.join('\n\n').trim(),
      status: Number(s[1]),
    });
    i += 1;
  }
  return out;
}
function required(file, method, path) {
  const text = fs.readFileSync(`${API}/${file}`, 'utf8');
  const at = text.indexOf(`## ${method} ${path}`);
  if (at < 0) return null;
  const sec = text.slice(
    at,
    text.indexOf('\n## ', at + 3) > 0 ? text.indexOf('\n## ', at + 3) : undefined,
  );
  const rows = [...sec.matchAll(/^\| `([A-Za-z0-9_]+)` \| [^|]+\| (yes|no|Yes|No)[^|]*\|/gm)];
  return rows.length ? Object.fromEntries(rows.map((r) => [r[1], /yes/i.test(r[2])])) : null;
}

const TPL = 'c1_val_tpl';
await freshDb(TPL);
seed(TPL);
let n = 0;
async function onCopy(fn) {
  const db = `c1_val_${++n}`;
  const c = new pg.Client({ connectionString: dbUrl('postgres') });
  await c.connect();
  await c.query(`DROP DATABASE IF EXISTS "${db}" WITH (FORCE)`);
  await c.query(`CREATE DATABASE "${db}" TEMPLATE "${TPL}"`);
  await c.end();
  const s = await start(db);
  if (!s.ok) throw new Error(`server did not start: ${s.log}`);
  try {
    return await fn(db);
  } finally {
    await stop();
    const d = new pg.Client({ connectionString: dbUrl('postgres') });
    await d.connect();
    await d.query(`DROP DATABASE IF EXISTS "${db}" WITH (FORCE)`);
    await d.end();
  }
}
const MARK = 'zzC1Marker7731';
async function stored(db) {
  const tables = (
    await sql(
      db,
      "select table_name from information_schema.tables where table_schema='public' and table_type='BASE TABLE'",
    )
  ).map((r) => r.table_name);
  for (const t of tables) {
    const r = await sql(db, `select count(*)::int n from "${t}" x where x::text like '%${MARK}%'`);
    if (r[0].n) return t;
  }
  return null;
}
const named = (r, key) => {
  const d = r.json?.error?.details ?? {};
  return (
    JSON.stringify(d.fields ?? {}).includes(`"${key}`) ||
    d.field === key ||
    JSON.stringify(d).includes(`"${key}"`)
  );
};
const wrong = (v) =>
  typeof v === 'string'
    ? 12345
    : typeof v === 'number'
      ? 'abc'
      : typeof v === 'boolean'
        ? 'yes'
        : Array.isArray(v)
          ? 'x'
          : v === null
            ? 7
            : 'x';
const results = [];
const rec = (level, ep, what, r, extra = '') => {
  const line =
    `${level.padEnd(4)} ${ep.method} ${ep.path} | ${what} → ${r?.status ?? '-'} ${r?.json?.error?.code ?? ''} ${extra}`.trimEnd();
  results.push(line);
  console.info(line);
};
const tokens = {};
const tokenOf = async (who) =>
  who ? (tokens[who] ??= await login(`${who}@gradstudio.test`)) : undefined;

for (const ep of endpoints) {
  const ex = examples(ep.file).filter((e) => e.method === ep.method && rx(ep.path).test(e.path));
  const good = ex.find((e) => e.status >= 200 && e.status < 300) ?? ex[0];
  // ---- 404 for a missing id (any method)
  if (/\{(code|id|jobId|photoId|conversationId|packageId)\}/.test(ep.path) && good) {
    const ghost = good.path
      .replace(/GS-\d{4}/, 'GS-9999')
      .replace(/(job|conv|ph|pay|pkg|notif|n)-[A-Za-z0-9-]+/, '$1-khong-co-9999');
    if (ghost !== good.path) {
      await onCopy(async () => {
        tokens.__reset = true;
        for (const k of Object.keys(tokens)) delete tokens[k];
        const r = await req(ep.method, ghost, {
          token: await tokenOf(good.who),
          raw: good.body || undefined,
        });
        rec(
          r.status === 404 ? 'OK' : r.status >= 500 ? 'FAIL' : 'NOTE',
          ep,
          `missing id ${ghost}`,
          r,
        );
      });
    }
  }
  if (!['POST', 'PUT', 'PATCH'].includes(ep.method)) continue;
  if (!good) {
    rec('NOTE', ep, 'no example request in the contract', null);
    continue;
  }
  if (good.ctype && !/json/.test(good.ctype)) {
    rec('NOTE', ep, `body is ${good.ctype}; covered by S5`, null);
    continue;
  }
  let body = null;
  try {
    body = good.body ? JSON.parse(good.body) : null;
  } catch {
    rec('NOTE', ep, 'example body is not plain JSON (placeholders?)', null);
  }
  const req1 = required(ep.file, ep.method, ep.path);
  const cases = [['broken JSON', '{"a":']];
  if (body && typeof body === 'object' && !Array.isArray(body)) {
    cases.push([`unknown field`, JSON.stringify({ ...body, zzUnknown: MARK })]);
    for (const [k, v] of Object.entries(body)) {
      cases.push([`wrong type ${k}`, JSON.stringify({ ...body, [k]: wrong(v) }), k]);
      if (typeof v === 'string')
        cases.push([`too long ${k}`, JSON.stringify({ ...body, [k]: 'x'.repeat(10001) }), k]);
      if (typeof v === 'number') {
        cases.push([`negative ${k}`, JSON.stringify({ ...body, [k]: -1 }), k]);
        cases.push([`huge ${k}`, JSON.stringify({ ...body, [k]: 1e12 }), k]);
      }
      if (Array.isArray(v))
        cases.push([
          `huge list ${k}`,
          JSON.stringify({ ...body, [k]: Array.from({ length: 5000 }, () => v[0] ?? 'x') }),
          k,
        ]);
      const { [k]: _, ...without } = body;
      cases.push([
        `missing ${k}${req1 ? (req1[k] ? ' (required)' : ' (optional)') : ''}`,
        JSON.stringify(without),
        k,
        req1?.[k],
      ]);
    }
  }
  for (const [what, raw, key, isReq] of cases) {
    await onCopy(async (db) => {
      for (const k of Object.keys(tokens)) delete tokens[k];
      const r = await req(ep.method, good.path, { token: await tokenOf(good.who), raw });
      let level;
      let extra = '';
      if (r.status >= 500) level = 'FAIL';
      else if (what === 'broken JSON') level = r.status === 400 ? 'OK' : 'FAIL';
      else if (what === 'unknown field') {
        const t = r.status < 300 ? await stored(db) : null;
        if (t) {
          level = 'FAIL';
          extra = `stored in ${t}`;
        } else level = r.status === 400 || r.status < 300 ? 'OK' : 'NOTE';
      } else if (what.startsWith('missing')) {
        if (r.status < 300) level = isReq ? 'FAIL' : isReq === false ? 'OK' : 'NOTE';
        else if (r.status === 400) level = named(r, key) ? 'OK' : 'NOTE';
        else level = isReq === false ? 'NOTE' : 'NOTE';
      } else if (what.startsWith('wrong type')) {
        if (r.status < 300) level = 'FAIL';
        else if (r.status === 400) level = named(r, key) ? 'OK' : 'NOTE';
        else level = 'NOTE';
      } else {
        if (r.status < 300) level = 'NOTE';
        else if (r.status === 400) level = named(r, key) ? 'OK' : 'NOTE';
        else level = 'NOTE';
      }
      if (level !== 'OK' && !extra) extra = r.text.slice(0, 180).replace(/\s+/g, ' ');
      rec(level, ep, what, r, extra);
    });
  }
}
fs.writeFileSync('/c1/p1.log', results.join('\n') + '\n');
const count = (l) => results.filter((x) => x.startsWith(l)).length;
console.info(`TOTAL OK ${count('OK')} NOTE ${count('NOTE')} FAIL ${count('FAIL')}`);
