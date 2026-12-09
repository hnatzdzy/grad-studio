import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { runChecker, runContractFiles } from './contract-execution.mjs';

const good = { fails: 0, examples: [{}], endpoints: ['GET /api/x'], covered: ['GET /api/x'] };

test('checker crashes, signals, missing or malformed JSON remain failures and later files run', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'gradstudio-runner-test-'));
  const cases = {
    crash: 'process.exit(2)',
    killed: "process.kill(process.pid, 'SIGTERM')",
    missing: '',
    malformed: "require('node:fs').writeFileSync(process.argv[1], '{broken')",
    invalid: "require('node:fs').writeFileSync(process.argv[1], '{}')",
    pass: `require('node:fs').writeFileSync(process.argv[1], ${JSON.stringify(JSON.stringify(good))})`,
  };
  const visited = [];
  const output = join(dir, 'aggregate.json');
  const result = await runContractFiles({
    files: Object.keys(cases).map((name) => name + '.md'),
    output,
    execute: async (file) => {
      visited.push(file);
      const json = join(dir, file + '.json');
      return runChecker({ args: ['-e', cases[file.slice(0, -3)], json], json, stdio: 'ignore' });
    },
  });
  assert.deepEqual(
    visited,
    Object.keys(cases).map((name) => name + '.md'),
  );
  assert.equal(result.exitCode, 1);
  assert.equal(result.report.failed, true);
  assert.equal(result.report.runs.length, 6);
  assert.ok(result.report.runs.slice(0, 5).every((run) => run.failed && run.error));
  assert.equal(result.report.runs[0].exit, 2);
  assert.equal(result.report.runs[1].signal, 'SIGTERM');
  assert.equal(result.report.runs[5].failed, false);
  assert.deepEqual(JSON.parse(readFileSync(output, 'utf8')), result.report);
});

test('runner records spawn and per-file host failures without losing the aggregate', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'gradstudio-runner-test-'));
  const result = await runContractFiles({
    files: ['host.md', 'spawn.md', 'last.md'],
    execute: async (file) => {
      if (file === 'host.md') throw new Error('Host could not start');
      if (file === 'spawn.md')
        return runChecker({
          command: join(dir, 'missing-node'),
          args: [],
          json: join(dir, 'none'),
        });
      return { exit: 0, signal: null, report: good };
    },
  });
  assert.equal(result.exitCode, 1);
  assert.equal(result.report.runs.length, 3);
  assert.match(result.report.runs[0].error, /Host could not start/);
  assert.match(result.report.runs[1].error, /ENOENT/);
  assert.equal(result.report.runs[2].failed, false);
  assert.ok(result.report.coverageFailures.length > 0, 'missing reports must fail full coverage');
});

test('runner passes complete valid reports and partial runs still fail on a broken checker', async () => {
  const pass = await runContractFiles({
    files: ['valid.md'],
    execute: async () => ({ exit: 0, signal: null, report: good }),
  });
  assert.equal(pass.exitCode, 0);
  const fail = await runContractFiles({
    files: ['broken.md'],
    partial: true,
    execute: async () => ({ exit: 0, signal: null, error: 'Missing JSON' }),
  });
  assert.equal(fail.exitCode, 1);
  assert.equal(fail.report.partial, true);
  assert.deepEqual(fail.report.coverageFailures, []);
});
