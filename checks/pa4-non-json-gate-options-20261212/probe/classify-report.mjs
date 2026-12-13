// Proof of concept only, for the option-3 assessment. NOT wired into any runner or workflow.
//
// Reads the JSON report that the UNCHANGED course checker wrote with --strict-values and decides
// whether every failure is one narrowly allow-listed "bodyless non-JSON example has a body" note.
// It never sends a request, never rewrites the checker, and prints no response body.
//
//   node classify-report.mjs --report r.json --repo <contract root> --allowlist a.json
//        --checker <contract-check.mjs> --exit <code> [--signal <name>] [--only <file.md>]
//        [--today YYYY-MM-DD] [--out result.json]
//
// Exit 0: no failure, or only allow-listed ones. Exit 1: anything else, including a missing or
// malformed report, a crash, a signal, an unexplained FAIL line or a stale/expired allowlist.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import process from 'node:process';
import console from 'node:console';

export const BODY_NOTE = 'the example shows no body, the answer has ';
const sha = (text) => createHash('sha256').update(text).digest('hex');
const mediaType = (v = '') => v.split(';', 1)[0].trim().toLowerCase();
const isJson = (t) => t === 'application/json' || t.endsWith('+json') || t.endsWith('/json');

// The checker collapses whitespace and keeps 60 characters of the text-decoded body in the note.
// These are weak first-bytes signals that reject HTML/JSON masquerading as the declared type; they
// do NOT check the Content-Type header or the full content (the report holds neither).
export const SIGNATURES = {
  jpeg: (s) => /^�{2,4}[\s\S]{0,4}(JFIF|Exif)/.test(s),
  ics: (s) => /^BEGIN:VCALENDAR VERSION:2\.0 /.test(s),
};

/** The request and answer blocks of the example whose request fence opens at `line`. */
export function exampleText(file, line) {
  const lines = readFileSync(file, 'utf8').replace(/\r\n/g, '\n').split('\n');
  let i = line - 1;
  const out = [];
  for (let fence = 0; fence < 2 && i < lines.length;) {
    if (!/^\s*```http\s*$/.test(lines[i])) {
      if (fence === 0 || lines[i].trim()) return null; // prose between the blocks: not ours
      i++;
      continue;
    }
    let j = i + 1;
    while (j < lines.length && !/^\s*```\s*$/.test(lines[j])) j++;
    out.push(...lines.slice(i, j + 1));
    i = j + 1;
    fence++;
  }
  return out.length ? out.join('\n') : null;
}

function answerOf(text) {
  const answer = text.split(/\n\s*```\s*\n/)[1] || '';
  const lines = answer.replace(/^\s*```http\s*\n/, '').split('\n');
  const blank = lines.findIndex((l, k) => k > 0 && !l.trim());
  const headers = {};
  for (const l of lines.slice(1, blank < 0 ? undefined : blank)) {
    const m = /^([\w-]+)\s*:\s*(.*)$/.exec(l);
    if (m) headers[m[1].toLowerCase()] = m[2].trim();
  }
  const body =
    blank < 0
      ? ''
      : lines
          .slice(blank + 1)
          .join('\n')
          .replace(/```\s*$/, '')
          .trim();
  return { headers, body };
}

export function classify({ report, repo, allowlist, checkerSource, exit, signal, only, today }) {
  const errors = [];
  const allowed = [];
  if (sha(checkerSource.replace(/\r\n/g, '\n')) !== allowlist.checkerSha256)
    errors.push('checker fingerprint differs from the allowlist: review before use');
  if (signal) errors.push(`checker stopped by signal ${signal}`);
  if (exit !== 0 && exit !== 1) errors.push(`checker exit ${exit} is not a comparison result`);
  if (
    !report ||
    !Number.isInteger(report.fails) ||
    !Array.isArray(report.examples) ||
    !Array.isArray(report.endpoints) ||
    !Array.isArray(report.covered)
  ) {
    errors.push('no usable checker report');
    return { ok: false, errors, allowed };
  }
  const failing = report.examples.filter((e) => !e.ok);
  const missing = only ? 0 : report.endpoints.filter((e) => !report.covered.includes(e)).length;
  const explained = failing.length + (missing ? 1 : 0);
  if (report.fails !== explained)
    errors.push(
      `unexplained FAIL lines: report says ${report.fails}, examples explain ${explained}`,
    );
  if ((exit === 0) !== (report.fails === 0)) errors.push('exit code and report disagree');
  if (missing) errors.push(`${missing} endpoint(s) in the table have no example`);

  const entries = Array.isArray(allowlist.entries) ? allowlist.entries : [];
  if (entries.length > allowlist.maxEntries)
    errors.push(
      `allowlist has ${entries.length} entries, more than its cap ${allowlist.maxEntries}`,
    );
  const used = new Set();
  for (const ex of report.examples) {
    const [file, lineText] = String(ex.where).split(/:(?=\d+$)/);
    // The label (method + path) is not unique: a 401 example without a token has the same label as
    // the 200 one. An entry is bound to the exact text of its request and answer blocks.
    const text = existsSync(join(repo, 'docs/api', file))
      ? exampleText(join(repo, 'docs/api', file), Number(lineText))
      : null;
    const textSha = text ? sha(text) : null;
    const candidates = entries.filter(
      (e) => e.file === file && e.request === ex.request && e.exampleSha256 === textSha,
    );
    if (ex.ok) {
      // An allow-listed example that suddenly passes strict: its body vanished.
      if (candidates.length) {
        candidates.forEach((e) => used.add(e));
        errors.push(`${ex.where}: allow-listed, but no body note (empty body?)`);
      }
      continue;
    }
    const why = [];
    const entry = candidates.length === 1 ? candidates[0] : null;
    if (!entry) {
      const sameLabel = entries.some((e) => e.file === file && e.request === ex.request);
      why.push(
        candidates.length
          ? 'ambiguous allowlist'
          : sameLabel
            ? 'not allow-listed (an entry has this label but other example text: stale?)'
            : 'not allow-listed',
      );
    } else {
      used.add(entry);
      const answer = answerOf(text);
      const declared = mediaType(answer.headers['content-type']);
      if (answer.body) why.push('example now has a body');
      if (!declared || isJson(declared) || declared !== entry.mediaType)
        why.push(`declared type ${declared || '(none)'} is not the approved non-JSON type`);
      if (!entry.expires || today > entry.expires) why.push(`approval expired ${entry.expires}`);
      if (!entry.approvedBy) why.push('no recorded approval');
      if (ex.status !== ex.expected) why.push(`status ${ex.status}, example ${ex.expected}`);
      if (ex.problems.length) why.push(`${ex.problems.length} other problem(s)`);
      if (ex.notes.length !== 1 || !ex.notes[0].startsWith(BODY_NOTE))
        why.push(`${ex.notes.length} note(s), not exactly the body note`);
      else {
        const head = ex.notes[0].slice(BODY_NOTE.length);
        const sig = SIGNATURES[entry.signature];
        if (!sig || !sig(head)) why.push(`first bytes do not look like ${entry.signature}`);
      }
    }
    const digest = ex.notes.map((n) => `${n.length} chars, sha256 ${sha(n).slice(0, 12)}`);
    if (why.length) errors.push(`${ex.where} ${ex.request}: ${why.join('; ')} [notes: ${digest}]`);
    else allowed.push(`${ex.where} ${ex.request}: allowed (${entry.reason}) [note: ${digest}]`);
  }
  for (const e of entries)
    if (!used.has(e) && (!only || e.file === only))
      errors.push(`allowlist entry ${e.file} ${e.request} matched no example (stale)`);
  return { ok: errors.length === 0, errors, allowed };
}

if (process.argv[1] && process.argv[1].endsWith('classify-report.mjs')) {
  const argv = process.argv.slice(2);
  const opt = (n) => (argv.includes(n) ? argv[argv.indexOf(n) + 1] : undefined);
  let report;
  try {
    report = JSON.parse(readFileSync(opt('--report'), 'utf8'));
  } catch {
    report = null;
  }
  const result = classify({
    report,
    repo: opt('--repo'),
    allowlist: JSON.parse(readFileSync(opt('--allowlist'), 'utf8')),
    checkerSource: readFileSync(opt('--checker'), 'utf8'),
    exit: opt('--exit') === undefined || opt('--exit') === '' ? null : Number(opt('--exit')),
    signal: opt('--signal') || null,
    only: opt('--only') || null,
    today: opt('--today') || new Date().toISOString().slice(0, 10),
  });
  for (const a of result.allowed) console.info(`ALLOWED  ${a}`);
  for (const e of result.errors) console.info(`FAIL     ${e}`);
  console.info(`classifier: ${result.ok ? 'PASS' : 'FAIL'}`);
  if (opt('--out')) writeFileSync(opt('--out'), JSON.stringify(result, null, 2) + '\n');
  process.exitCode = result.ok ? 0 : 1;
}
