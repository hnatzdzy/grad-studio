// Every file of docs/api/ with the course checker, each on a fresh seed and a fresh server, as the
// marking procedure does. Usage: STRICT=1 node contract-all.mjs <label>
import console from 'node:console';
import process from 'node:process';
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
import { freshDb, seed, start, stop, BASE } from './lib.mjs';

const label = process.argv[2] ?? 'run';
const strict = !!process.env.STRICT;
const files = fs
  .readdirSync('/app/docs/api')
  .filter((f) => f.endsWith('.md'))
  .sort();
const lines = [];
let pass = 0;
for (const f of files) {
  const db = `c1_ct_${f.replace(/\W/g, '_').toLowerCase()}`.slice(0, 60);
  await freshDb(db);
  seed(db);
  const s = await start(db);
  const r = spawnSync(
    'node',
    [
      '/app/docs/requires/contract-check.mjs',
      '--base',
      BASE,
      '--repo',
      '/app',
      '--only',
      f,
      ...(strict ? ['--strict-values'] : []),
    ],
    { encoding: 'utf8' },
  );
  await stop();
  const out = (r.stdout || '') + (r.stderr || '');
  const sum =
    out
      .trim()
      .split('\n')
      .filter((l) => /examples? answered/.test(l))
      .pop() ?? '(no summary)';
  if (r.status === 0) pass += 1;
  const fails = out.split('\n').filter((l) => l.startsWith('FAIL'));
  lines.push(`${f.padEnd(28)} exit=${r.status} ready=${(s.ms / 1000).toFixed(1)}s ${sum}`);
  for (const x of fails) lines.push('    ' + x.slice(0, 200));
  console.info(lines.slice(-1 - fails.length).join('\n'));
}
lines.push(`FILES pass=${pass} fail=${files.length - pass}`);
console.info(lines.at(-1));
fs.writeFileSync(`/c1/contract-${label}${strict ? '-strict' : ''}.txt`, lines.join('\n') + '\n');
