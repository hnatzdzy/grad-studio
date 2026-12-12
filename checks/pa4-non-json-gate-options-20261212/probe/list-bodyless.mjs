import process from 'node:process';
import console from 'node:console';
// Read-only. List answer blocks with no body in docs/api/*.md of a git ref (read via git show).
import { execFileSync } from 'node:child_process';
const [ref, repo] = process.argv.slice(2);
const files = execFileSync('git', ['-C', repo, 'ls-tree', '--name-only', `${ref}:docs/api`], {
  encoding: 'utf8',
})
  .split('\n')
  .filter((f) => f.endsWith('.md'));
for (const f of files) {
  const lines = execFileSync('git', ['-C', repo, 'show', `${ref}:docs/api/${f}`], {
    encoding: 'utf8',
  }).split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    if (!/^\s*```http\s*$/.test(lines[i])) continue;
    let j = i + 1;
    const body = [];
    for (; j < lines.length && !/^\s*```\s*$/.test(lines[j]); j++) body.push(lines[j]);
    const first = body.find((l) => l.trim()) || '';
    if (/^HTTP\/\d/.test(first.trim())) {
      const blank = body.findIndex((l, k) => k > 0 && !l.trim());
      const rest = blank < 0 ? [] : body.slice(blank + 1).filter((l) => l.trim());
      if (!rest.length)
        console.info(
          `${ref.slice(0, 8)} ${f}:${i + 1} ${first.trim()} | ${body.filter((l) => /content-type/i.test(l)).join(' ')}`,
        );
    }
    i = j;
  }
}
