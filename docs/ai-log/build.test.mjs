import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, it } from 'node:test';
import { build } from './build.mjs';

const AI_HEAD = '# AI-LOG\n\nOld PA#3 entries stay here.\n\n';
const frame = (kind) =>
  `${AI_HEAD.replace('AI-LOG', kind)}## PA#4\n\n<!-- ${kind}:pa4:start -->\n<!-- ${kind}:pa4:end -->\n\n## PA#5\n\n<!-- ${kind}:pa5:start -->\n<!-- ${kind}:pa5:end -->\n\nHand-written tail.\n`;

const heading = (stamp, who, task) =>
  `### ${stamp.slice(0, 10)} ${stamp.slice(11, 16).replace('-', ':')} — ${who} — ${task}`;

let root;

function addEntry(kind, phase, stamp, who, task, extra = '') {
  const dir = join(root, kind === 'ai-log' ? 'docs/ai-log/entries' : 'docs/brief/entries', phase);
  mkdirSync(dir, { recursive: true });
  const name = `${stamp}-${who.toLowerCase()}-${task.toLowerCase().replace(/\W+/g, '-')}.md`;
  writeFileSync(join(dir, name), `${heading(stamp, who, task)}\n\n- **Who:** ${who}\n${extra}`);
  return name;
}

const read = (file) => readFileSync(join(root, file), 'utf8');

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'ai-log-build-'));
  writeFileSync(join(root, 'AI-LOG.md'), frame('ai-log'));
  writeFileSync(join(root, 'brief.md'), frame('brief'));
});

afterEach(() => rmSync(root, { recursive: true, force: true }));

describe('build AI-LOG.md and brief.md from entry files', () => {
  it('puts the entries of a phase between its markers, ordered by file name and not by creation order', () => {
    addEntry('ai-log', 'pa4', '2026-12-05T14-00', 'Yen', 'Booking tests');
    addEntry('ai-log', 'pa4', '2026-12-05T09-30', 'Vy', 'Server skeleton');
    const { problems } = build(root);
    assert.deepEqual(problems, []);
    const text = read('AI-LOG.md');
    assert.ok(text.indexOf('Server skeleton') < text.indexOf('Booking tests'));
    assert.ok(text.indexOf('<!-- ai-log:pa4:start -->') < text.indexOf('Server skeleton'));
    assert.ok(text.indexOf('Booking tests') < text.indexOf('<!-- ai-log:pa4:end -->'));
  });

  it('keeps every byte outside the markers, including hand-written text', () => {
    addEntry('ai-log', 'pa4', '2026-12-05T09-30', 'Vy', 'Server skeleton');
    build(root);
    const text = read('AI-LOG.md');
    assert.ok(text.startsWith(AI_HEAD.replace('AI-LOG', 'ai-log')));
    assert.ok(text.endsWith('\n\nHand-written tail.\n'));
  });

  it('builds AI-LOG.md and brief.md independently', () => {
    addEntry('brief', 'pa4', '2026-12-05T09-00', 'Vy', 'Brief of the skeleton');
    build(root);
    assert.ok(read('brief.md').includes('Brief of the skeleton'));
    assert.ok(!read('AI-LOG.md').includes('Brief of the skeleton'));
  });

  it('gives the same file when built twice', () => {
    addEntry('ai-log', 'pa4', '2026-12-05T09-30', 'Vy', 'Server skeleton');
    build(root);
    const once = read('AI-LOG.md');
    const second = build(root);
    assert.equal(read('AI-LOG.md'), once);
    assert.deepEqual(second.changed, []);
  });

  it('removes an entry that no longer has a file', () => {
    const name = addEntry('ai-log', 'pa5', '2026-12-06T10-00', 'Hang', 'Harness notes');
    build(root);
    rmSync(join(root, 'docs/ai-log/entries/pa5', name));
    build(root);
    assert.ok(!read('AI-LOG.md').includes('Harness notes'));
  });

  it('accepts a file written with Windows line endings', () => {
    const name = addEntry('ai-log', 'pa4', '2026-12-05T09-30', 'Vy', 'Server skeleton');
    const path = join(root, 'docs/ai-log/entries/pa4', name);
    writeFileSync(path, readFileSync(path, 'utf8').replace(/\n/g, '\r\n'));
    build(root);
    assert.ok(!read('AI-LOG.md').includes('\r'));
  });
});

describe('check mode', () => {
  it('fails while the file is behind the entries and passes after the build', () => {
    addEntry('ai-log', 'pa4', '2026-12-05T09-30', 'Vy', 'Server skeleton');
    const before = build(root, { check: true });
    assert.deepEqual(before.changed, ['AI-LOG.md']);
    assert.ok(!read('AI-LOG.md').includes('Server skeleton'), 'check must not write');
    build(root);
    assert.deepEqual(build(root, { check: true }), { changed: [], problems: [] });
  });

  it('fails when someone edited the generated part by hand', () => {
    addEntry('ai-log', 'pa4', '2026-12-05T09-30', 'Vy', 'Server skeleton');
    build(root);
    writeFileSync(
      join(root, 'AI-LOG.md'),
      read('AI-LOG.md').replace('- **Who:** Vy', '- **Who:** someone'),
    );
    assert.deepEqual(build(root, { check: true }).changed, ['AI-LOG.md']);
  });
});

describe('wrong entries are refused and nothing is written', () => {
  const refused = (expected) => {
    const result = build(root);
    assert.ok(
      result.problems.some((p) => p.includes(expected)),
      `expected a problem containing "${expected}", got ${JSON.stringify(result.problems)}`,
    );
    assert.ok(!read('AI-LOG.md').includes('<!-- ai-log:pa4:start -->\n\n'), 'must not write');
  };

  it('a file name without a date and time', () => {
    mkdirSync(join(root, 'docs/ai-log/entries/pa4'), { recursive: true });
    writeFileSync(join(root, 'docs/ai-log/entries/pa4/notes.md'), '### x\n');
    refused('the name must look like');
  });

  it('a heading time that differs from the file name', () => {
    const name = addEntry('ai-log', 'pa4', '2026-12-05T09-30', 'Vy', 'Server skeleton');
    const path = join(root, 'docs/ai-log/entries/pa4', name);
    writeFileSync(path, readFileSync(path, 'utf8').replace('09:30', '10:30'));
    refused('differ from the file name');
  });

  it('a heading without the time (the old format)', () => {
    const name = addEntry('ai-log', 'pa4', '2026-12-05T09-30', 'Vy', 'Server skeleton');
    const path = join(root, 'docs/ai-log/entries/pa4', name);
    writeFileSync(path, readFileSync(path, 'utf8').replace('2026-12-05 09:30', '2026-12-05'));
    refused('the first line must be');
  });

  it('two entries with the same heading', () => {
    addEntry('ai-log', 'pa4', '2026-12-05T09-30', 'Vy', 'Server skeleton');
    const dir = join(root, 'docs/ai-log/entries/pa4');
    writeFileSync(
      join(dir, '2026-12-05T09-30-vy-copy.md'),
      readFileSync(join(dir, '2026-12-05T09-30-vy-server-skeleton.md'), 'utf8'),
    );
    refused('used by another entry');
  });

  it('a leftover merge conflict marker', () => {
    addEntry('ai-log', 'pa4', '2026-12-05T09-30', 'Vy', 'Server skeleton', '<<<<<<< HEAD\n');
    refused('merge conflict marker');
  });

  it('an entry file outside a phase folder, or in an unknown phase', () => {
    mkdirSync(join(root, 'docs/ai-log/entries/pa6'), { recursive: true });
    writeFileSync(join(root, 'docs/ai-log/entries/stray.md'), '### x\n');
    const { problems } = build(root);
    assert.ok(problems.some((p) => p.includes('stray.md')));
    assert.ok(problems.some((p) => p.includes('unknown phase folder')));
  });

  it('a target file whose markers are missing', () => {
    writeFileSync(join(root, 'AI-LOG.md'), '# AI-LOG\n');
    refused('needs one');
  });
});
