// Part 2: every http pair of BACKEND.md §5, one check (### R1 … ### S5) at a time, with the course
// checker docs/requires/contract-check.mjs, on a fresh seed and a fresh server before each check.
// Usage: node p2.mjs [R1 R2 …]  (default: all). Shell blocks (R9 commands, S2, S5 curl) are run by hand.
import console from 'node:console';
import process from 'node:process';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { freshDb, seed, start, stop, BASE } from './lib.mjs';

const REPO = '/app';
const text = fs.readFileSync(`${REPO}/BACKEND.md`, 'utf8');
const s5 = text.slice(text.indexOf('\n## 5. '), text.indexOf('\n## 6. '));
const parts = s5.split(/\n### /).slice(1);
const want = process.argv.slice(2);
const summary = [];
for (const part of parts) {
  const id = part.split('\n')[0].trim();
  if (want.length && !want.includes(id)) continue;
  // A repository view holding the contract (for the sign-in example and the endpoint table) and
  // this one check as its own file; the checker is the course's, unchanged.
  const view = `/tmp/view-${id}`;
  fs.rmSync(view, { recursive: true, force: true });
  fs.mkdirSync(`${view}/docs/api`, { recursive: true });
  for (const f of fs.readdirSync(`${REPO}/docs/api`)) {
    if (f.endsWith('.md')) fs.copyFileSync(`${REPO}/docs/api/${f}`, `${view}/docs/api/${f}`);
  }
  for (const f of ['BACKEND.md', 'FRONTEND.md']) fs.copyFileSync(`${REPO}/${f}`, `${view}/${f}`);
  fs.symlinkSync(`${REPO}/mock`, `${view}/mock`);
  if (fs.existsSync(`${REPO}/checks`)) fs.symlinkSync(`${REPO}/checks`, `${view}/checks`);
  const file = `check-${id}.md`;
  fs.writeFileSync(
    `${view}/docs/api/${file}`,
    `# ${id}\n\n## Check\n\n${part.split('\n').slice(1).join('\n')}\n`,
  );
  const db = `c1_s5_${id.toLowerCase()}`;
  await freshDb(db);
  seed(db);
  const s = await start(db);
  if (!s.ok) {
    summary.push(`${id}: server did not start\n${s.log}`);
    continue;
  }
  const r = spawnSync(
    'node',
    [
      `${REPO}/docs/requires/contract-check.mjs`,
      '--base',
      BASE,
      '--repo',
      view,
      '--only',
      file,
      ...(process.env.STRICT ? ['--strict-values'] : []),
    ],
    {
      encoding: 'utf8',
    },
  );
  await stop();
  const outText = (r.stdout || '') + (r.stderr || '');
  fs.writeFileSync(
    path.join('/c1/p2-logs', `${id}${process.env.STRICT ? '-strict' : ''}.log`),
    outText,
  );
  const last = outText
    .trim()
    .split('\n')
    .filter((l) => /examples? (answered|passed)|^RESULT|\d+\/\d+/.test(l))
    .pop();
  const fails = outText.split('\n').filter((l) => l.startsWith('FAIL')).length;
  summary.push(`${id}: exit ${r.status}; ${fails} FAIL line(s); ${last ?? '(no summary line)'}`);
  console.info(summary.at(-1));
}
fs.writeFileSync(
  process.env.STRICT ? '/c1/p2-summary-strict.txt' : '/c1/p2-summary.txt',
  summary.join('\n') + '\n',
);
