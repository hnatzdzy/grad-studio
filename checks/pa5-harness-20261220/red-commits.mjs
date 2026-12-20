// Checks out each red and green commit that HARNESS.md section 2 names into a temporary worktree,
// runs that gate's command there and records the exit code. Run from the repository root:
//   node checks/pa5-harness-20261220/red-commits.mjs
// Writes checks/pa5-harness-20261220/red-commits.txt and removes every temporary worktree.
// d64cf2a8 is green on Linux (CI) and red on Windows, where its signal test cannot pass
// (HARNESS.md section 2, "Known failure on Windows only"); its expectation depends on the platform.
import console from 'node:console';
import process from 'node:process';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir, platform, release } from 'node:os';
import path from 'node:path';

const cases = [
  {
    gate: 'Formatter',
    commit: 'dcb4b0fe',
    expect: 'red',
    install: true,
    command: ['npm', 'run', 'format:check'],
  },
  {
    gate: 'Formatter',
    commit: '8a7be828',
    expect: 'green',
    install: true,
    command: ['npm', 'run', 'format:check'],
  },
  {
    gate: 'Contract runner tests',
    commit: 'a7208a81',
    expect: 'red',
    command: ['node', '--test', 'checks/*.test.mjs'],
  },
  {
    gate: 'Contract runner tests',
    commit: 'b131dcee',
    expect: 'green',
    command: ['node', '--test', 'checks/*.test.mjs'],
  },
  {
    gate: 'Contract runner tests',
    commit: '8a08d212',
    expect: 'red',
    command: ['node', '--test', 'checks/*.test.mjs'],
  },
  {
    gate: 'Contract runner tests',
    commit: 'd64cf2a8',
    expect: platform() === 'win32' ? 'red' : 'green',
    note: 'green on Linux (CI run 48109495238 at 0fa6d013, same runner files); red on Windows: the SIGTERM test',
    command: ['node', '--test', 'checks/*.test.mjs'],
  },
];

const git = (...args) =>
  execFileSync('git', ['-c', 'core.longpaths=true', ...args], { encoding: 'utf8' }).trim();
// Each command is one fixed string from the list above, run through the shell so that npm resolves on Windows.
const shell = true;
const ansi = new RegExp(`${String.fromCharCode(27)}\\[[0-9;]*m`, 'g');
const lines = [
  `Red and green commits of HARNESS.md section 2, run ${new Date().toISOString()}`,
  `Platform ${platform()} ${release()}, Node ${process.version}, repository HEAD ${git('rev-parse', '--short=8', 'HEAD')}`,
  '',
];
let mismatches = 0;

for (const c of cases) {
  const dir = mkdtempSync(path.join(tmpdir(), 'gs-red-'));
  try {
    git('worktree', 'add', '--detach', dir, c.commit);
    if (c.install) {
      spawnSync('npm ci --ignore-scripts --no-audit --no-fund', {
        cwd: dir,
        shell,
        encoding: 'utf8',
      });
    }
    const run = spawnSync(c.command.join(' '), { cwd: dir, shell, encoding: 'utf8' });
    const output = `${run.stdout}${run.stderr}`.replace(ansi, '').split(dir).join('<worktree>');
    const got = run.status === 0 ? 'green' : 'red';
    if (got !== c.expect) mismatches += 1;
    const summary = output
      .split('\n')
      .map((l) => l.trim())
      .filter((l) =>
        /^ℹ (pass|fail) |\[warn\]|Error \[|AssertionError|All matched files|not ok/.test(l),
      )
      .slice(0, 4)
      .join(' | ');
    lines.push(
      `${c.gate} | ${c.commit} | ${c.command.join(' ')} | expected ${c.expect}, exit ${run.status} (${got})${got === c.expect ? '' : ' MISMATCH'}`,
      `    ${summary}`,
    );
    if (c.note) lines.push(`    note: ${c.note}`);
  } finally {
    try {
      git('worktree', 'remove', '--force', dir);
    } catch {
      rmSync(dir, { recursive: true, force: true });
    }
  }
}
git('worktree', 'prune');
lines.push('', `${cases.length} commits, ${mismatches} not as expected`);
writeFileSync(
  path.join('checks', 'pa5-harness-20261220', 'red-commits.txt'),
  `${lines.join('\n')}\n`,
);
console.log(lines.join('\n'));
process.exitCode = mismatches ? 1 : 0;
