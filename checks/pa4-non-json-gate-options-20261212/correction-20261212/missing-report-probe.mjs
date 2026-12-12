// Correction probe (12 December 2026): does the option-3 proof-of-concept classifier notice a strict
// report that lacks examples or coverage? It reads the earlier raw/base/strict.json.txt (6 examples)
// and the unchanged probe/classify-report.mjs; it writes only into this folder.
//
//   node missing-report-probe.mjs   (from this folder)
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import process from 'node:process';
import console from 'node:console';
import { classify } from '../probe/classify-report.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const base = JSON.parse(readFileSync(join(root, 'raw/base/strict.json.txt'), 'utf8'));
const allowlist = JSON.parse(readFileSync(join(root, 'probe/allowlist.json'), 'utf8'));
const checkerSource = readFileSync(join(root, '../../docs/requires/contract-check.mjs'), 'utf8');
const input = (report, exit = 1) => ({
  report,
  repo: join(root, 'probe/fixture-repo'),
  allowlist,
  checkerSource,
  exit,
  signal: null,
  only: null,
  today: '2026-12-12',
});

const variants = {
  // The control: the report exactly as the checker wrote it.
  'full report (6 examples)': input(base),
  // Codex's case: keep only the failing examples, every other field unchanged, exit 1.
  'only the failing examples kept (2)': input({
    ...base,
    examples: base.examples.filter((e) => !e.ok),
  }),
  // Drop one passing JSON example (probe.md:19, the 403 case).
  'one passing JSON example dropped (5)': input({
    ...base,
    examples: base.examples.filter((e) => e.where !== 'probe.md:19'),
  }),
  // Coverage lists emptied as well: nothing in the report says an endpoint exists.
  'failing examples only, endpoints and covered emptied': input({
    ...base,
    examples: base.examples.filter((e) => !e.ok),
    endpoints: [],
    covered: [],
  }),
  // Coverage list emptied but endpoints kept: the report itself shows the gap.
  'covered emptied, endpoints kept': input({ ...base, covered: [] }),
  // No examples at all, fails 0, exit 0: the unused allowlist entries are the only signal.
  'no examples, fails 0, exit 0': input({ ...base, examples: [], fails: 0 }, 0),
};

const results = {};
for (const [name, args] of Object.entries(variants)) {
  const r = classify(args);
  results[name] = {
    examplesInReport: args.report.examples.length,
    endpoints: args.report.endpoints.length,
    covered: args.report.covered.length,
    fails: args.report.fails,
    exit: args.exit,
    classifier: r.ok ? 'PASS' : 'FAIL',
    errors: r.errors,
  };
  console.info(
    `${name.padEnd(54)} examples ${String(args.report.examples.length).padStart(2)}  classifier ${r.ok ? 'PASS' : 'FAIL'}`,
  );
}
writeFileSync(
  join(here, 'missing-report-results.json.txt'),
  JSON.stringify(results, null, 2) + '\n',
);
process.exitCode = 0;
