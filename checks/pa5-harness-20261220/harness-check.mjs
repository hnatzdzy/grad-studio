// PA#5 checks of HARNESS.md, read-only, git and Node built-ins only:
//  1. every commit id HARNESS.md names exists and a fresh clone has it (reachable from a branch
//     of origin, a tag or HEAD, the branch to be pushed);
//  2. the rules file timeline has a row for every commit that changed AGENTS.md;
//  3. the history of every branch holds no secret (see secret-scan.mjs, run separately).
//
//   node checks/pa5-harness-20261220/harness-check.mjs [repository root]
import console from 'node:console';
import process from 'node:process';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const root = process.argv[2] || '.';
const git = (args, input) =>
  execFileSync('git', ['-C', root, ...args], { encoding: 'utf8', input, maxBuffer: 1 << 28 });
const text = readFileSync(join(root, 'HARNESS.md'), 'utf8');

// 1. Commit ids: 7 to 40 hexadecimal characters with at least one digit and one letter, so
// that run ids (digits only) and English words are left out.
const ids = [
  ...new Set(
    [...text.matchAll(/(?<![0-9a-z/#])([0-9a-f]{7,40})(?![0-9a-z])/g)]
      .map((m) => m[1])
      .filter((id) => /\d/.test(id) && /[a-f]/.test(id)),
  ),
];
const answers = git(['cat-file', '--batch-check'], ids.join('\n') + '\n')
  .trim()
  .split('\n');
const reachable = new Set(
  git(['rev-list', '--remotes=origin', '--tags', 'HEAD']).trim().split('\n'),
);
const missing = [];
const notReachable = [];
const notCommit = [];
answers.forEach((answer, i) => {
  const [full, type] = answer.split(' ');
  if (type === 'missing' || type === 'ambiguous' || !type) missing.push(ids[i]);
  else if (type !== 'commit') notCommit.push(`${ids[i]} (${type})`);
  else if (!reachable.has(full)) notReachable.push(ids[i]);
});
console.log(`1. ids named in HARNESS.md: ${ids.length}`);
console.log(
  `   commits a fresh clone has: ${ids.length - missing.length - notReachable.length - notCommit.length}`,
);
console.log(`   not found: ${missing.length} ${missing.join(' ')}`);
console.log(
  `   commits not reachable from origin, tags or HEAD: ${notReachable.length} ${notReachable.join(' ')}`,
);
console.log(`   other objects: ${notCommit.length} ${notCommit.join(' ')}`);

// 2. The timeline: the table under "## 4. Rules file timeline".
const section = text.split('\n## 4. Rules file timeline')[1]?.split('\n## ')[0] ?? '';
const rows = section.split('\n').filter((l) => /^\| 20\d\d-/.test(l));
const cited = rows.flatMap((r) => (r.split('|')[2] ?? '').split(',').map((s) => s.trim()));
const changes = git(['log', '--follow', '--format=%H %h %ad', '--date=short', '--', 'AGENTS.md'])
  .trim()
  .split('\n')
  .map((l) => l.split(' '));
const absent = changes.filter(([full]) => !cited.some((c) => c && full.startsWith(c)));
console.log(`2. commits that changed AGENTS.md: ${changes.length}; timeline rows: ${rows.length}`);
console.log(
  `   commits without a row: ${absent.length} ${absent.map(([, h, d]) => `${h} (${d})`).join(' ')}`,
);

process.exitCode = missing.length || notReachable.length || absent.length ? 1 : 0;
