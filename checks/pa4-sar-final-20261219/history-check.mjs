// SAR row 10: the commit history the marker reads (every branch of origin, plus HEAD, the branch
// to be pushed), from the start of PA#4 (3 December 2026). Read-only; git only.
//
//   node checks/pa4-sar-final-20261219/history-check.mjs [repository root]
import console from 'node:console';
import process from 'node:process';
import { execFileSync } from 'node:child_process';

const root = process.argv[2] || '.';
const SINCE = '2026-12-03T00:00:00+07:00';
const git = (...args) =>
  execFileSync('git', ['-C', root, '-c', 'core.quotepath=false', ...args], {
    encoding: 'utf8',
    maxBuffer: 1 << 28,
  }).trim();
const refs = ['--remotes=origin', 'HEAD'];
const rows = (out) => (out ? out.split('\n') : []);

// Authors, assistant names and trailers.
const authors = new Map();
for (const a of rows(git('log', ...refs, `--since=${SINCE}`, '--format=%an <%ae>')))
  authors.set(a, (authors.get(a) || 0) + 1);
console.log(`commits since ${SINCE} on origin's branches and HEAD, by author:`);
for (const [a, n] of [...authors].sort((x, y) => y[1] - x[1])) console.log(`  ${n}\t${a}`);
const bots = [...authors.keys()].filter((a) =>
  /claude|codex|copilot|gpt|openai|anthropic|\bbot\b|\[bot\]/i.test(a),
);
console.log(`authors that look like an assistant or a bot: ${bots.length} ${bots.join('; ')}`);
const coauthored = rows(
  git('log', ...refs, `--since=${SINCE}`, '-i', '--grep=^Co-authored-by:', '--format=%h'),
);
console.log(`commits with a Co-authored-by trailer: ${coauthored.length} ${coauthored.join(' ')}`);

// Messages that do not say what changed.
const subjects = rows(git('log', ...refs, `--since=${SINCE}`, '--no-merges', '--format=%h\t%s'));
const vague = subjects.filter((l) => {
  const s = l.split('\t')[1];
  return (
    /^(update|updates|updated|fix|fixes|fixed|wip|changes?|misc|tmp|test|minor)\b\.?\s*\S{0,12}$/i.test(
      s,
    ) || s.split(/\s+/).length < 3
  );
});
console.log(
  `non-merge commits: ${subjects.length}; messages that do not say what changed: ${vague.length}`,
);
for (const l of vague) console.log(`  ${l}`);

// main: merge commits only (no direct commit, no squash) on its first-parent line.
const firstParent = rows(
  git('log', 'origin/main', `--since=${SINCE}`, '--first-parent', '--format=%h %p\t%s'),
);
const direct = firstParent.filter((l) => l.split('\t')[0].split(' ').length < 3);
console.log(
  `origin/main first-parent commits since the start: ${firstParent.length}; merges: ${firstParent.length - direct.length}; not merges: ${direct.length}`,
);
for (const l of direct) console.log(`  ${l}`);
const squash = subjects.filter((l) => /\(#\d+\)$/.test(l));
console.log(`commits that look like a squash merge ("… (#N)"): ${squash.length}`);

// Contract, tests and code in the same commit.
const files = (h) => rows(git('show', '--no-renames', '--format=', '--name-only', h));
let contractWithCode = [];
let testWithCode = [];
for (const l of subjects) {
  const h = l.split('\t')[0];
  const f = files(h);
  const code = f.some((p) => p.startsWith('server/src/'));
  if (code && f.some((p) => /^docs\/api\/[^/]+\.md$/.test(p))) contractWithCode.push(l);
  if (code && f.some((p) => p.startsWith('server/test/'))) testWithCode.push(l);
}
console.log(`commits changing docs/api/*.md and server/src together: ${contractWithCode.length}`);
for (const l of contractWithCode) console.log(`  ${l}`);
console.log(`commits changing server/test and server/src together: ${testWithCode.length}`);
for (const l of testWithCode) console.log(`  ${l}`);

// A brief committed before each request: each PA#4 brief entry was added in a commit of its own.
const briefs = rows(git('ls-tree', '--name-only', 'HEAD', 'docs/brief/entries/pa4/'));
const notAlone = [];
for (const b of briefs) {
  const added = rows(
    git('log', 'HEAD', '--no-renames', '--diff-filter=A', '--format=%h', '--', b),
  ).at(-1);
  if (!added) {
    // No ordinary commit adds it: it first appears in a merge commit.
    const merge = rows(git('log', 'HEAD', '--format=%h %s', '--', b)).at(-1);
    notAlone.push(`${b.split('/').pop()} first appears in the merge commit ${merge}`);
    continue;
  }
  const others = files(added).filter((p) => !p.startsWith('docs/brief/'));
  if (others.length)
    notAlone.push(
      `${b.split('/').pop()} added in ${added} with ${others.length} other file(s): ${others.slice(0, 3).join(', ')}`,
    );
}
console.log(
  `PA#4 brief entries: ${briefs.length}; added in a commit with no other file: ${briefs.length - notAlone.length}`,
);
for (const l of notAlone) console.log(`  ${l}`);
process.exitCode = 0;
