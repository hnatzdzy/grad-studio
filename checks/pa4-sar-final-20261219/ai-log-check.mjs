// SAR row 9: reads the ## PA#4 part of AI-LOG.md at the repository root (what the marker reads)
// and reports, for every entry: a Tool line, a Request line, Changed and Rejected that only say
// "none", a Went wrong line, unfilled placeholders, and every commit id it names. A commit id
// must exist and be reachable from a branch of origin, a tag or HEAD (the branch to be pushed),
// because the marker reads a fresh clone. An id that is not is explained in explained-ids.json
// (its AI-LOG.md line and why), and the line must still name it. Node built-in modules and git only.
//
//   node checks/pa4-sar-final-20261219/ai-log-check.mjs [repository root]
import console from 'node:console';
import process from 'node:process';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = process.argv[2] || '.';
const explained = new Map(
  JSON.parse(
    readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'explained-ids.json'), 'utf8'),
  ).map((e) => [e.id, e]),
);
const git = (args, input) =>
  execFileSync('git', ['-C', root, ...args], { encoding: 'utf8', input, maxBuffer: 1 << 28 });

const text = readFileSync(join(root, 'AI-LOG.md'), 'utf8');
const start = text.indexOf('<!-- ai-log:pa4:start -->');
const end = text.indexOf('<!-- ai-log:pa4:end -->');
if (start < 0 || end < start) throw new Error('PA#4 markers not found in AI-LOG.md');
const startLine = text.slice(0, start).split('\n').length;
const part = text.slice(start, end);

// One entry per "### " heading; keep the line number of each heading in AI-LOG.md.
const entries = [];
part.split('\n').forEach((line, i) => {
  if (line.startsWith('### ')) entries.push({ line: startLine + i, heading: line, body: [] });
  else entries.at(-1)?.body.push(line);
});

const field = (body, label) => {
  const re = new RegExp(`^\\s*-?\\s*\\**${label}[^:]*:?\\**:?\\s*(.*)$`, 'i');
  const hit = body.find((l) => re.test(l));
  return hit === undefined ? null : hit.match(re)[1].trim();
};
const onlyNone = (value) =>
  value !== null && /^(_?\(?)(none|nothing|không có|không)\b[^a-z]*$/i.test(value);

const report = {
  entries: entries.length,
  noTool: [],
  noRequest: [],
  changedNone: [],
  rejectedNone: [],
  wentWrongReal: 0,
  placeholders: [],
};
const ids = new Map(); // id -> first heading line that names it
for (const e of entries) {
  const body = e.body.join('\n');
  if (!/Tool\b/.test(e.heading + body)) report.noTool.push(e.line);
  if (!/Request\b/i.test(body)) report.noRequest.push(e.line);
  if (onlyNone(field(e.body, 'Changed'))) report.changedNone.push(e.line);
  if (onlyNone(field(e.body, 'Rejected'))) report.rejectedNone.push(e.line);
  const wrong = field(e.body, 'Went wrong');
  if (wrong !== null && wrong !== '' && !/^(_?\(?)(nothing|none|không)/i.test(wrong))
    report.wentWrongReal += 1;
  const unfilled = /_\((Vy|Yến|Hằng|pending)\)_|\bpending\b:?\s*$/m.test(body);
  const updated = /\*\*Update \(/.test(body);
  if (unfilled && !updated) report.placeholders.push(e.line);
  for (const m of body.matchAll(/`([0-9a-f]{7,40})`|\/(?:commit|tree)\/([0-9a-f]{7,40})/g)) {
    const id = m[1] || m[2];
    if (/^\d+$/.test(id)) continue;
    if (!ids.has(id)) ids.set(id, e.line);
  }
}

// Resolve every id at once, then check which commits a fresh clone would have.
const list = [...ids.keys()];
const answers = git(['cat-file', '--batch-check'], list.join('\n') + '\n')
  .trim()
  .split('\n');
const reachable = new Set(
  git(['rev-list', '--remotes=origin', '--tags', 'HEAD']).trim().split('\n'),
);
const result = { commitReachable: 0, commitNotReachable: [], otherObject: [], missing: [] };
answers.forEach((answer, i) => {
  const id = list[i];
  const [full, type] = answer.split(' ');
  if (type === 'missing' || type === 'ambiguous' || !type) result.missing.push([id, ids.get(id)]);
  else if (type !== 'commit') result.otherObject.push([id, type, ids.get(id)]);
  else if (reachable.has(full)) result.commitReachable += 1;
  else result.commitNotReachable.push([id, ids.get(id)]);
});

console.log(`AI-LOG.md ## PA#4: lines ${startLine}–${startLine + part.split('\n').length - 1}`);
console.log(`entries: ${report.entries}`);
console.log(`without a Tool line: ${report.noTool.length} ${report.noTool.join(' ')}`);
console.log(`without a Request line: ${report.noRequest.length} ${report.noRequest.join(' ')}`);
console.log(`Changed only "none": ${report.changedNone.length} ${report.changedNone.join(' ')}`);
console.log(`Rejected only "none": ${report.rejectedNone.length}`);
console.log(`Went wrong with something in it (not "nothing"/"none"): ${report.wentWrongReal}`);
console.log(
  `unfilled placeholder and no Update line: ${report.placeholders.length} ${report.placeholders.join(' ')}`,
);
console.log(`distinct ids named: ${list.length}`);
console.log(`  commits reachable from origin, tags or HEAD: ${result.commitReachable}`);
console.log(
  `  commits not reachable (absent from a fresh clone): ${result.commitNotReachable.length}`,
);
for (const [id, line] of result.commitNotReachable)
  console.log(`    ${id} (entry at AI-LOG.md:${line})`);
console.log(`  blobs or trees (not commits): ${result.otherObject.length}`);
for (const [id, type, line] of result.otherObject)
  console.log(`    ${id} ${type} (AI-LOG.md:${line})`);
console.log(`  not found in git: ${result.missing.length}`);
for (const [id, line] of result.missing) console.log(`    ${id} (entry at AI-LOG.md:${line})`);

// Every id absent from a fresh clone must be explained, on a line that still names it.
const lines = text.split('\n');
const absent = [...result.commitNotReachable, ...result.missing].map(([id]) => id);
const unexplained = absent.filter((id) => {
  const e = explained.get(id);
  return !e || !lines[e.line - 1]?.includes(id);
});
console.log(
  `absent from a fresh clone: ${absent.length}; explained in explained-ids.json: ${absent.length - unexplained.length}`,
);
for (const id of absent.filter((i) => !unexplained.includes(i))) {
  const e = explained.get(id);
  console.log(`    ${id} AI-LOG.md:${e.line} ${e.kind}: ${e.reason}`);
}
console.log(`unexplained ids: ${unexplained.length} ${unexplained.join(' ')}`);
process.exitCode = unexplained.length ? 1 : 0;
