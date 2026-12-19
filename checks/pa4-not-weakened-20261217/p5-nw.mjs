// Part 5, not weakened: each test file whose content changed since its first commit is run in that
// first form against the final code (a copy of /app/server in the container), one file at a time.
import console from 'node:console';
import process from 'node:process';
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';

const plan = JSON.parse(fs.readFileSync('/c1/p5-plan.json', 'utf8'));
fs.cpSync('/app', '/tmp/r', {
  recursive: true,
  filter: (s) => !s.startsWith('/app/screenshots') && !s.startsWith('/app/client'),
});
const changed = Object.keys(plan.files).filter((f) => {
  const name = f.split('/').pop();
  return fs.readFileSync(`/c1/first/${name}`, 'utf8') !== fs.readFileSync(`/app/${f}`, 'utf8');
});
console.info(`${changed.length} changed files`);
for (const f of changed) {
  const name = f.split('/').pop();
  const final = fs.readFileSync(`/tmp/r/server/test/${name}`);
  fs.copyFileSync(`/c1/first/${name}`, `/tmp/r/server/test/${name}`);
  const r = spawnSync(
    'node',
    [
      '/c1/p5-run.mjs',
      '/tmp/r/server',
      `nw-${name.replace('.test.js', '')}`,
      'all',
      `test/${name}`,
    ],
    { encoding: 'utf8', cwd: '/c1' },
  );
  process.stdout.write(
    `${plan.files[f].slice(0, 8)} ${r.stdout}${r.stderr ? r.stderr.slice(0, 300) : ''}`,
  );
  fs.writeFileSync(`/tmp/r/server/test/${name}`, final);
}
