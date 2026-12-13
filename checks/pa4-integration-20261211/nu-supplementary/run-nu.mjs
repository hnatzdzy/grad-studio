/* global process, console -- Node 22 globals; eslint.config.js gives Node globals only to root, mock and server files. */
// Supplementary Nu run over the 26 saved rendered HTML documents of this integration.
// Usage from the repository root: node <this file> <abs java> <abs vnu.jar> <out dir>
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
const [java, vnu, outDir] = process.argv.slice(2);
const base = 'checks/pa4-integration-20261211';
const dirs = ['customer/catalogue-32/html', 'customer/catalogue-16/html', 'focus-guard/guard/html'];
const files = dirs.flatMap((d) =>
  readdirSync(join(base, d))
    .filter((f) => f.endsWith('.html.txt'))
    .sort()
    .map((f) => `${base}/${d}/${f}`),
);
const sha = (p) => createHash('sha256').update(readFileSync(p)).digest('hex');
const inputs = files.map((path) => ({ path, sha256: sha(path) }));
const args = ['-jar', vnu, '--format', 'json', '--html', ...files];
const run = spawnSync(java, args, { encoding: 'utf8', maxBuffer: 64 << 20 });
const jv = spawnSync(java, ['-version'], { encoding: 'utf8' });
const vv = spawnSync(java, ['-jar', vnu, '--version'], { encoding: 'utf8' });
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, 'nu-raw-output.json'), run.stderr);
const messages = JSON.parse(run.stderr).messages;
const norm = (u) => decodeURIComponent(u.replace(/^file:\/*/, '')).replace(/\\/g, '/');
const perFile = inputs.map(({ path, sha256 }) => {
  const m = messages.filter((x) => norm(x.url ?? '').endsWith(path));
  return {
    path,
    sha256,
    errors: m.filter((x) => x.type === 'error').length,
    warnings: m.filter((x) => x.type === 'info' && x.subType === 'warning').length,
    messages: m.length,
  };
});
const unmatched = messages.filter(
  (x) => !inputs.some(({ path }) => norm(x.url ?? '').endsWith(path)),
);
const result = {
  checker: {
    name: 'Nu HTML Checker (vnu.jar), local',
    version: vv.stdout.trim(),
    sha256: sha(vnu),
    java: (jv.stderr || jv.stdout)
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean),
  },
  command: `<java> -jar vnu.jar --format json --html <26 paths below>`,
  exitCode: run.status,
  documents: inputs.length,
  errors: perFile.reduce((n, f) => n + f.errors, 0),
  warnings: perFile.reduce((n, f) => n + f.warnings, 0),
  totalMessages: messages.length,
  unmatchedMessages: unmatched,
  files: perFile,
};
writeFileSync(join(outDir, 'nu-results.json'), JSON.stringify(result, null, 2) + '\n');
console.info(
  JSON.stringify({
    exit: run.status,
    docs: inputs.length,
    errors: result.errors,
    warnings: result.warnings,
    total: messages.length,
    unmatched: unmatched.length,
  }),
);
