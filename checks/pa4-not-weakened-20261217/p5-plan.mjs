// Part 5 plan, run on the host in the repository: for each id the first commit (in main's history)
// whose server/test adds a test titled with that id, and the files; for each test file at the
// final commit, the commit that first added it. Writes p5-plan.json.
import console from 'node:console';
import process from 'node:process';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';

const FINAL = '686d4eb9';
const git = (...a) => execFileSync('git', a, { encoding: 'utf8', maxBuffer: 1 << 28 }).trim();
const ids = ['R1', 'R2', 'R3', 'R4', 'R5', 'R6', 'R7', 'R8', 'R9', 'S1', 'S2', 'S3', 'S4', 'S5'];
const titled = (id) => new RegExp(`\\btest\\(\\s*['"\`]${id}[ :]`);
const plan = { final: FINAL, firsts: {}, files: {} };
for (const id of ids) {
  const commits = git(
    'log',
    FINAL,
    '--reverse',
    '--format=%H',
    '-G',
    `test\\(\\s*['"\`]${id}[ :]`,
    '--',
    'server/test',
  )
    .split('\n')
    .filter(Boolean);
  for (const c of commits) {
    const changed = git('show', '--name-only', '--format=', c, '--', 'server/test')
      .split('\n')
      .filter((f) => f.endsWith('.test.js'));
    const withId = changed.filter((f) => {
      try {
        return titled(id).test(git('show', `${c}:${f}`));
      } catch {
        return false;
      }
    });
    // the first commit where a test with this id appears in a file (not only moved)
    const parentHas = withId.filter((f) => {
      try {
        return titled(id).test(git('show', `${c}^:${f}`));
      } catch {
        return false;
      }
    });
    if (withId.length && parentHas.length < withId.length) {
      plan.firsts[id] = {
        commit: c,
        files: withId.filter((f) => !parentHas.includes(f)),
        srcChanged: git('show', '--name-only', '--format=', c, '--', 'server/src')
          .split('\n')
          .filter(Boolean).length,
      };
      break;
    }
  }
}
for (const f of git('ls-tree', '-r', '--name-only', FINAL, 'server/test')
  .split('\n')
  .filter((x) => x.endsWith('.test.js'))) {
  plan.files[f] = git('log', FINAL, '--diff-filter=A', '--format=%H', '--', f)
    .split('\n')
    .filter(Boolean)
    .pop();
}
fs.writeFileSync(process.argv[2], JSON.stringify(plan, null, 1));
for (const [id, v] of Object.entries(plan.firsts))
  console.info(id, v.commit.slice(0, 8), 'src files in commit:', v.srcChanged, v.files.join(' '));
console.info('test files:', Object.keys(plan.files).length);
