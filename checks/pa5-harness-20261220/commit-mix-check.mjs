// PA#5 criterion 6, read-only, git and Node built-ins only: which commits change a harness file
// together with a code file, per milestone and per member, and how the harness commits are spread.
//
//   node checks/pa5-harness-20261220/commit-mix-check.mjs [repository root]
//
// Commits: every non-merge commit reachable from a branch of origin, a tag or HEAD (what a fresh
// clone with this branch has). Milestone by author date, against the due dates of the course
// milestones file: PA#2 until 11/11 22:00, PA#3 until 02/12 22:00, PA#4–5 after.
// Harness files: AGENTS.md, CLAUDE.md, AI-LOG.md, docs/ai-log/, HARNESS.md, .github/workflows/,
// eslint.config.js, .prettier*. Code files: client/ and mock/ (not *.md), server/src|db|test,
// docs/api/, and *.html, *.js, *.css at the root (not eslint.config.js).
import console from 'node:console';
import process from 'node:process';
import { execFileSync } from 'node:child_process';

const root = process.argv[2] || '.';
const git = (args) =>
  execFileSync('git', ['-C', root, '-c', 'core.quotepath=false', ...args], {
    encoding: 'utf8',
    maxBuffer: 1 << 28,
  });

const harness =
  /^(AGENTS\.md|CLAUDE\.md|AI-LOG\.md|docs\/ai-log\/|HARNESS\.md|\.github\/workflows\/|eslint\.config\.js|\.prettier)/;
const code = (f) =>
  !harness.test(f) &&
  (((f.startsWith('client/') || f.startsWith('mock/')) && !f.endsWith('.md')) ||
    /^server\/(src|db|test)\//.test(f) ||
    f.startsWith('docs/api/') ||
    /^[^/]+\.(html|js|css)$/.test(f));
const kind = (f) =>
  f.startsWith('docs/ai-log/') || f === 'AI-LOG.md'
    ? 'AI-LOG'
    : f.startsWith('.github/')
      ? 'CI workflow'
      : f.startsWith('.prettier')
        ? 'Prettier'
        : f;
const members = {
  NhatVy177: 'Vy',
  'Nguyễn Nhật Vy': 'Vy',
  'Truc Hang': 'Hằng',
  'Nguyễn Thị Trúc Hằng': 'Hằng',
  'Tran Kim Yen': 'Yến',
  'Trần Kim Yến': 'Yến',
};
const milestones = [
  { name: 'PA#2', due: '2026-11-11T22:00:00+07:00' },
  { name: 'PA#3', due: '2026-12-02T22:00:00+07:00' },
  { name: 'PA#4–5', due: '2026-12-23T22:00:00+07:00' },
];
const milestoneOf = (date) =>
  milestones.find((m) => new Date(date) <= new Date(m.due)) || milestones[2];
const vague = /^(update|fix|wip|changes?|misc|stuff|test|edit)\b[\s.!]*$/i;

const log = git([
  'log',
  '--remotes=origin',
  '--tags',
  'HEAD',
  '--no-merges',
  '--no-renames',
  '--name-only',
  '--format=@@%H%x09%aI%x09%an%x09%s',
]);
const stats = new Map(
  milestones.map((m) => [
    m.name,
    { all: 0, mixed: [], days: new Set(), lastDay: 0, authors: {}, vague: 0 },
  ]),
);
for (const block of log.split('@@').slice(1)) {
  const [head, ...rest] = block.split('\n');
  const [hash, date, author, subject] = head.split('\t');
  const files = rest.map((l) => l.trim()).filter(Boolean);
  const h = files.filter((f) => harness.test(f));
  if (!h.length) continue;
  const m = milestoneOf(date);
  const s = stats.get(m.name);
  const who = members[author] || author;
  s.all += 1;
  s.days.add(date.slice(0, 10));
  s.authors[who] = (s.authors[who] || 0) + 1;
  if (new Date(m.due) - new Date(date) < 24 * 3600 * 1000) s.lastDay += 1;
  if (vague.test(subject.trim()) || subject.trim().split(/\s+/).length < 3) s.vague += 1;
  const c = files.filter(code);
  if (c.length) {
    s.mixed.push({
      hash: hash.slice(0, 8),
      date: date.slice(0, 16).replace('T', ' '),
      who,
      subject,
      h: [...new Set(h.map(kind))],
      c,
    });
  }
}

const out = [
  'Harness commits that also change code (PA#5 criterion 6)',
  `Repository HEAD ${git(['rev-parse', '--short=8', 'HEAD']).trim()}; commits reachable from origin, tags and HEAD, merges left out`,
  '',
];
let total = 0;
let totalMixed = 0;
for (const m of milestones) {
  const s = stats.get(m.name);
  total += s.all;
  totalMixed += s.mixed.length;
  const byWho = {};
  for (const x of s.mixed) byWho[x.who] = (byWho[x.who] || 0) + 1;
  out.push(
    `${m.name} (due ${m.due.slice(0, 16).replace('T', ' ')}): ${s.all} harness commits on ${s.days.size} days; ${s.mixed.length} also change code; ${s.lastDay} in the last 24 hours before the due time; ${s.vague} with a message of fewer than three words or only "update", "fix" and the like`,
    `    harness commits by member: ${Object.entries(s.authors)
      .map(([k, v]) => `${k} ${v}`)
      .join(', ')}`,
    `    commits with code by member: ${
      Object.entries(byWho)
        .map(([k, v]) => `${k} ${v}`)
        .join(', ') || 'none'
    }`,
  );
}
out.push('', `All milestones: ${total} harness commits, ${totalMixed} also change code`, '');
for (const m of milestones) {
  const s = stats.get(m.name);
  out.push(`== ${m.name}: ${s.mixed.length} commits`);
  for (const x of s.mixed.sort((a, b) => a.date.localeCompare(b.date))) {
    out.push(
      `${x.hash} ${x.date} ${x.who} | ${x.subject} | ${x.h.join(', ')} + ${x.c.length} code (${x.c[0]}${x.c.length > 1 ? ', …' : ''})`,
    );
  }
  out.push('');
}
console.log(out.join('\n'));
