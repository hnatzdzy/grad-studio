// For every commit after the PA#3 contract (4d96fb5) on the first-parent and merged history of HEAD
// that changes a docs/api/*.md resource file outside its "## Changes" section, report whether the
// same commit adds a line to that file's "## Changes". Usage: node changes-audit.mjs <repo>
import console from 'node:console';
import process from 'node:process';
import { execFileSync } from 'node:child_process';

const repo = process.argv[2];
const git = (...a) =>
  execFileSync('git', ['-C', repo, ...a], { encoding: 'utf8', maxBuffer: 1 << 28 });
const commits = git('rev-list', '--reverse', '--no-merges', '4d96fb5..HEAD', '--', 'docs/api/')
  .trim()
  .split('\n')
  .filter(Boolean);
const split = (text) => {
  const i = text.search(/^## Changes\s*$/m);
  if (i < 0) return { body: text, changes: '' };
  const rest = text.slice(i);
  const j = rest.slice(3).search(/^## /m);
  return {
    body: text.slice(0, i) + (j < 0 ? '' : rest.slice(j + 3)),
    changes: j < 0 ? rest : rest.slice(0, j + 3),
  };
};
const show = (c, f) => {
  try {
    return git('show', `${c}:${f}`);
  } catch {
    return null;
  }
};
const rows = [];
for (const c of commits) {
  const files = git('diff-tree', '--no-commit-id', '--name-only', '-r', c, '--', 'docs/api/')
    .trim()
    .split('\n')
    .filter((f) => /^docs\/api\/[^/]+\.md$/.test(f));
  for (const f of files) {
    const before = show(`${c}^`, f);
    const after = show(c, f);
    if (after === null) continue;
    const b = split(before ?? '');
    const a = split(after);
    if (b.body.replace(/\s+/g, ' ') === a.body.replace(/\s+/g, ' ')) continue; // Changes or whitespace only
    const added = a.changes.split('\n').filter((l) => /^- /.test(l) && !b.changes.includes(l));
    const meta = git(
      'log',
      '-1',
      '--format=%h|%ad|%an|%s',
      '--date=format:%Y-%m-%d %H:%M',
      c,
    ).trim();
    rows.push({ meta, f, ok: added.length > 0, before: before === null });
  }
}
const missing = rows.filter((r) => !r.ok);
console.info(
  `body changes: ${rows.length}, with a Changes line in the same commit: ${rows.length - missing.length}, without: ${missing.length}`,
);
for (const r of missing)
  console.info(`NO-LINE ${r.meta} :: ${r.f}${r.before ? ' (new file)' : ''}`);
