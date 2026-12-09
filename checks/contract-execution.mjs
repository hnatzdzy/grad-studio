import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { readFileSync, rmSync, writeFileSync } from 'node:fs';
import process from 'node:process';
import console from 'node:console';
import { coverageFailures } from './contract-view.mjs';

// Keep child failures separate from JSON failures so neither can mask the other.
export async function runChecker({
  command = process.execPath,
  args,
  json,
  cwd,
  stdio = 'inherit',
}) {
  let exit = null;
  let signal = null;
  let error;
  try {
    rmSync(json, { force: true });
    const child = spawn(command, args, { cwd, stdio });
    [exit, signal] = await once(child, 'exit');
  } catch (failure) {
    error = failure.message;
  }
  try {
    const report = JSON.parse(readFileSync(json, 'utf8'));
    if (
      !Number.isInteger(report.fails) ||
      report.fails < 0 ||
      !Array.isArray(report.examples) ||
      !Array.isArray(report.endpoints) ||
      !Array.isArray(report.covered)
    )
      throw new Error('Invalid checker JSON report');
    return { exit, signal, error, report };
  } catch (failure) {
    return { exit, signal, error: [error, failure.message].filter(Boolean).join('; ') };
  }
}

export async function runContractFiles({ files, execute, partial = false, output = null }) {
  const reports = [];
  const runs = [];
  for (const file of files) {
    let outcome;
    try {
      outcome = await execute(file);
    } catch (error) {
      outcome = { exit: null, signal: null, error: error.message };
    }
    const { report, exit, signal, error } = outcome;
    const failed = Boolean(
      error ||
      !report ||
      exit !== 0 ||
      signal !== null ||
      report.fails > 0 ||
      (file !== 'README.md' && report.examples.length === 0),
    );
    if (report) reports.push(report);
    runs.push({ ...report, file, exit, signal, ...(error && { error }), failed });
    console.info(`PA#4 RESULT ${file}: ${failed ? 'FAIL' : 'PASS'}`);
  }
  const failures = partial ? [] : coverageFailures(reports);
  if (!partial) {
    for (const run of runs) {
      if (run.error) failures.push(`No usable checker result: ${run.file}`);
    }
  }
  const failed = runs.length === 0 || runs.some((run) => run.failed) || failures.length > 0;
  const report = { target: 'pa4', partial, runs, coverageFailures: failures, failed };
  if (output) writeFileSync(output, JSON.stringify(report, null, 2) + '\n');
  console.info(
    `PA#4 ${partial ? 'PARTIAL DIAGNOSTIC' : 'ALL FILES'}: ${runs.filter((run) => !run.failed).length}/${runs.length} files passed; ${failures.join('; ')}`,
  );
  return { report, exitCode: failed ? 1 : 0 };
}
