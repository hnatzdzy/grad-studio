// Part 5 runner, inside node:22-slim on gs-c1. Runs test files with a TAP reporter on a fresh
// database and reports, per id or per file, the passing and failing tests with the first error line.
// Usage: node p5-run.mjs <serverDir> <label> <idOrAll> <file> [file …]
import console from 'node:console';
import process from 'node:process';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import { freshDb, dbUrl } from './lib.mjs';

const [dir, label, id, ...files] = process.argv.slice(2);
const db = `c1_p5_${label.replace(/[^a-z0-9]/gi, '_').toLowerCase()}`.slice(0, 60);
await freshDb(db);
const r = spawnSync(
  'node',
  ['--env-file-if-exists=.env', '--test', '--test-concurrency=1', '--test-reporter=tap', ...files],
  {
    cwd: dir,
    env: { ...process.env, DATABASE_URL: dbUrl(db) },
    encoding: 'utf8',
    maxBuffer: 1 << 28,
    timeout: 540000,
  },
);
const tap = r.stdout || '';
fs.writeFileSync(`/c1/p5-logs/${label}.tap`, tap + '\n--- stderr\n' + (r.stderr || ''));
// leaf tests: "ok N - title" / "not ok N - title" followed by a YAML block with type: 'test'
const lines = tap.split('\n');
const tests = [];
for (let i = 0; i < lines.length; i++) {
  const m = lines[i].match(/^\s*(not ok|ok) \d+ - (.*)$/);
  if (!m) continue;
  let j = i + 1;
  let type = '';
  let err = '';
  while (
    j < lines.length &&
    !/^\s*(not ok|ok) \d+ - /.test(lines[j]) &&
    !/^\s*# Subtest/.test(lines[j])
  ) {
    const t = lines[j].match(/type: '(\w+)'/);
    if (t) type = t[1];
    const e = lines[j].match(/^\s*error: \|?-?\s*(.*)$/);
    if (e && !err) err = e[1] || (lines[j + 1] ?? '').trim();
    j++;
  }
  if (type === 'test') tests.push({ ok: m[1] === 'ok', title: m[2], err });
}
const pick =
  id === 'all'
    ? tests
    : tests.filter((t) => t.title.startsWith(`${id} `) || t.title.startsWith(`${id}:`));
const failed = pick.filter((t) => !t.ok);
console.info(
  `${label} | ${id} | tests ${pick.length}, fail ${failed.length}, exit ${r.status}${r.signal ? ' ' + r.signal : ''}`,
);
for (const t of failed.slice(0, 40))
  console.info(`   ✗ ${t.title.slice(0, 140)} :: ${t.err.slice(0, 200)}`);
if (!tests.length)
  console.info(
    `   (no tests parsed) ${(r.stderr || '').trim().split('\n').slice(-3).join(' | ').slice(0, 300)}`,
  );
