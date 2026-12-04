// Builds the PA#4 and PA#5 parts of AI-LOG.md and brief.md from one file per entry.
// Rules: AGENTS.md §8 and docs/ai-log/README.md. Node built-in modules only.
//
//   node docs/ai-log/build.mjs           rewrite the generated parts
//   node docs/ai-log/build.mjs --check   change nothing; exit 1 if a file is out of date or an entry is wrong
//
// Only the text between the two marker lines of a phase is replaced. Everything else in
// AI-LOG.md and brief.md is kept byte for byte.
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import process from 'node:process';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const KINDS = {
  'ai-log': { target: 'AI-LOG.md', dir: 'docs/ai-log/entries' },
  brief: { target: 'brief.md', dir: 'docs/brief/entries' },
};
export const PHASES = ['pa4', 'pa5'];

const FILE_NAME = /^(\d{4}-\d{2}-\d{2})T(\d{2})-(\d{2})-[a-z0-9]+(?:-[a-z0-9]+)*\.md$/;
const HEADING = /^### (\d{4}-\d{2}-\d{2}) (\d{2}):(\d{2}) — \S.* — \S.*$/;
const CONFLICT_MARKER = /^(<<<<<<<|>>>>>>>)/m;
const BUILD_MARKER = /<!-- (?:ai-log|brief):[a-z0-9]+:(?:start|end) -->/;

const toLf = (text) => text.replace(/\r\n?/g, '\n');

export function readEntries(root, kind, phase) {
  const { dir } = KINDS[kind];
  const base = join(root, dir);
  const errors = [];
  const entries = [];

  if (existsSync(base)) {
    for (const name of readdirSync(base)) {
      const isFolder = statSync(join(base, name)).isDirectory();
      if (!isFolder) {
        errors.push(`${dir}/${name}: entry files go in a phase folder (${PHASES.join(', ')})`);
      } else if (!PHASES.includes(name)) {
        errors.push(`${dir}/${name}: unknown phase folder (use ${PHASES.join(', ')})`);
      }
    }
  }

  const phaseDir = join(base, phase);
  if (existsSync(phaseDir)) {
    for (const name of readdirSync(phaseDir).sort()) {
      const where = `${dir}/${phase}/${name}`;
      const fromName = FILE_NAME.exec(name);
      if (!fromName) {
        errors.push(`${where}: the name must look like 2026-12-04T09-30-vy-short-task.md`);
        continue;
      }
      const text = toLf(readFileSync(join(phaseDir, name), 'utf8')).replace(/\n+$/, '');
      const heading = text.split('\n', 1)[0];
      const fromHeading = HEADING.exec(heading);
      if (!fromHeading) {
        errors.push(`${where}: the first line must be "### YYYY-MM-DD HH:MM — name — task"`);
        continue;
      }
      if (fromHeading.slice(1, 4).join() !== fromName.slice(1, 4).join()) {
        errors.push(`${where}: the date and time in the heading differ from the file name`);
      }
      if (CONFLICT_MARKER.test(text)) errors.push(`${where}: contains a merge conflict marker`);
      if (BUILD_MARKER.test(text)) errors.push(`${where}: contains a build marker line`);
      entries.push({ name, heading, text });
    }
  }

  const seen = new Set();
  for (const entry of entries) {
    if (seen.has(entry.heading)) {
      errors.push(`${dir}/${phase}/${entry.name}: the heading is used by another entry`);
    }
    seen.add(entry.heading);
  }
  return { entries, errors };
}

export function renderTarget(text, kind, phase, entries) {
  const start = `<!-- ${kind}:${phase}:start -->`;
  const end = `<!-- ${kind}:${phase}:end -->`;
  const lines = toLf(text).split('\n');
  const first = lines.indexOf(start);
  const last = lines.indexOf(end);
  const onlyOnce = lines.lastIndexOf(start) === first && lines.lastIndexOf(end) === last;
  if (first < 0 || last < first || !onlyOnce) {
    throw new Error(
      `${KINDS[kind].target}: needs one "${start}" line followed by one "${end}" line`,
    );
  }
  const body = entries.length
    ? [
        '',
        ...entries
          .map((e) => e.text)
          .join('\n\n')
          .split('\n'),
        '',
      ]
    : [];
  return [...lines.slice(0, first + 1), ...body, ...lines.slice(last)].join('\n');
}

export function build(root, { check = false } = {}) {
  const problems = [];
  const updated = new Map();

  for (const [kind, { target }] of Object.entries(KINDS)) {
    const original = toLf(readFileSync(join(root, target), 'utf8'));
    let text = original;
    for (const phase of PHASES) {
      const { entries, errors } = readEntries(root, kind, phase);
      if (errors.length > 0) {
        problems.push(...errors);
        continue;
      }
      try {
        text = renderTarget(text, kind, phase, entries);
      } catch (err) {
        problems.push(err.message);
      }
    }
    if (text !== original) updated.set(target, text);
  }

  if (!check && problems.length === 0) {
    for (const [target, text] of updated) writeFileSync(join(root, target), text);
  }
  return { changed: [...updated.keys()], problems };
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href;
if (isMain) {
  const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
  const check = process.argv.includes('--check');
  const { changed, problems } = build(root, { check });
  if (problems.length > 0) {
    process.stderr.write(`${problems.join('\n')}\n`);
    process.exitCode = 1;
  } else if (check && changed.length > 0) {
    process.stderr.write(`Out of date: ${changed.join(', ')}. Run: npm run logs:build\n`);
    process.exitCode = 1;
  } else if (check) {
    process.stdout.write('AI-LOG.md and brief.md match the entry files.\n');
  } else {
    process.stdout.write(
      changed.length > 0 ? `Rebuilt ${changed.join(', ')}.\n` : 'Nothing to rebuild.\n',
    );
  }
}
