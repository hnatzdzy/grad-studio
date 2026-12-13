// Probe driver: the unchanged course checker against a minimal HTTP fixture, default and strict.
// Proof of concept for an assessment only; not wired into any runner or workflow.
//
//   node run-probe.mjs --out <dir> [--checker <contract-check.mjs>] [--today YYYY-MM-DD]
//
// For each scenario: a fresh fixture process on a free 127.0.0.1 port, the checker in default mode,
// a second fresh fixture, the checker with --strict-values, fixture-level domain assertions (the
// kind of HTTP test that checks media type and content), and the option-3 classifier on the strict
// report. Raw stdout, stderr, JSON and exit codes are kept per run. Temporary contract variants are
// written under the OS temporary folder and removed at the end.
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { createHash } from 'node:crypto';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';
import { setTimeout, clearTimeout } from 'node:timers';
import { Buffer } from 'node:buffer';
import process from 'node:process';
import console from 'node:console';
import { classify } from './classify-report.mjs';
import { ICS, JPEG } from './fixture-data.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const argv = process.argv.slice(2);
const opt = (n, d) => (argv.includes(n) ? argv[argv.indexOf(n) + 1] : d);
const OUT = resolve(opt('--out', join(here, '..', 'raw')));
const CHECKER = resolve(opt('--checker', join(here, '../../../docs/requires/contract-check.mjs')));
const TODAY = opt('--today', '2026-12-12');
const PINNED = 'e50c242f1f99c6547d46adc4eee08f39c27d26f7bf3244a5cdfa032a2b441a34';
const sha = (b) => createHash('sha256').update(b).digest('hex');

const checkerSource = readFileSync(CHECKER, 'utf8');
if (sha(readFileSync(CHECKER)) !== PINNED) throw new Error(`checker is not the pinned ${PINNED}`);
const ALLOW = JSON.parse(readFileSync(join(here, 'allowlist.json'), 'utf8'));

// ------------------------------------------------------------------ contract variants
const BASE_REPO = join(here, 'fixture-repo');
const tmpRoot = mkdtempSync(join(tmpdir(), 'gradstudio-gate-probe-'));
const variant = (name, edit) => {
  const dir = join(tmpRoot, name);
  cpSync(BASE_REPO, dir, { recursive: true });
  edit(dir);
  return dir;
};
const editFile = (dir, rel, from, to) => {
  const f = join(dir, rel);
  const text = readFileSync(f, 'utf8');
  if (!text.includes(from)) throw new Error(`variant anchor missing in ${rel}`);
  writeFileSync(f, text.replace(from, to));
};
const PREVIEW_ANSWER =
  'HTTP/1.1 200 OK\nContent-Type: image/jpeg\nCache-Control: private, no-store\n';
const REPOS = {
  base: BASE_REPO,
  // The ICS text written as the example body: the checker parses every answer body as JSON.
  'ics-body': variant('ics-body', (d) =>
    editFile(
      d,
      'docs/api/probe.md',
      'X-Content-Type-Options: nosniff\n```',
      'X-Content-Type-Options: nosniff\n\n' + ICS.replace(/\r\n/g, '\n') + '```',
    ),
  ),
  // A new bodyless non-JSON example (PDF) that nobody approved.
  'extra-pdf': variant('extra-pdf', (d) => {
    editFile(
      d,
      'docs/api/README.md',
      '| GET | /api/bookings/:code/calendar | customer | probe.md |',
      '| GET | /api/bookings/:code/calendar | customer | probe.md |\n| GET | /api/receipts/:code | customer | probe.md |',
    );
    editFile(
      d,
      'docs/api/probe.md',
      'No token.',
      'A receipt.\n\n```http\nGET /api/receipts/GS-1024\nAuthorization: Bearer {{token:linh}}\n```\n\n```http\nHTTP/1.1 200 OK\nContent-Type: application/pdf\n```\n\nNo token.',
    );
  }),
  // The approved example edited after approval (one header added): the allowlist is stale.
  'stale-edit': variant('stale-edit', (d) =>
    editFile(d, 'docs/api/probe.md', PREVIEW_ANSWER, PREVIEW_ANSWER + 'X-Probe: edited\n'),
  ),
  // The approved example now declares JSON while staying bodyless.
  'json-declared': variant('json-declared', (d) =>
    editFile(
      d,
      'docs/api/probe.md',
      PREVIEW_ANSWER,
      PREVIEW_ANSWER.replace('image/jpeg', 'application/json'),
    ),
  ),
  // No docs/api at all: the checker cannot run (exit 2, no report).
  crash: mkdtempSync(join(tmpRoot, 'crash-')),
};

// ------------------------------------------------------------------ processes
async function startFixture(scenario) {
  const child = spawn(process.execPath, [join(here, 'fixture-server.mjs')], {
    env: { ...process.env, SCENARIO: scenario, PORT: '0' },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let buf = '';
  const port = await new Promise((ok, fail) => {
    const t = setTimeout(() => fail(new Error('fixture did not start')), 10000);
    child.stdout.on('data', (c) => {
      buf += c;
      const m = /"port":(\d+)/.exec(buf);
      if (m) {
        clearTimeout(t);
        ok(Number(m[1]));
      }
    });
    child.once('exit', (code) => fail(new Error(`fixture exited ${code}`)));
  });
  const stop = async () => {
    if (child.exitCode !== null || child.signalCode !== null) return;
    const done = once(child, 'exit');
    child.kill();
    await done;
  };
  return { port, pid: child.pid, stop };
}

async function runChecker({ repo, base, strict, json, killAfterMs, extra = [] }) {
  rmSync(json, { force: true });
  const args = [CHECKER, '--repo', repo, '--base', base, ...extra, '--json', json];
  if (strict) args.push('--strict-values');
  const child = spawn(process.execPath, args, { stdio: ['ignore', 'pipe', 'pipe'] });
  let stdout = '';
  let stderr = '';
  child.stdout.on('data', (c) => (stdout += c));
  child.stderr.on('data', (c) => (stderr += c));
  let killed = false;
  const timer = setTimeout(() => {
    killed = true;
    child.kill('SIGTERM');
  }, killAfterMs);
  const [exit, signal] = await once(child, 'exit');
  clearTimeout(timer);
  let report;
  let reportText = null;
  try {
    reportText = readFileSync(json, 'utf8');
    report = JSON.parse(reportText);
  } catch {
    report = null;
  }
  return {
    exit,
    signal: signal || (killed ? 'SIGTERM(driver timeout)' : null),
    stdout,
    stderr,
    report,
    reportText,
  };
}

// ------------------------------------------------------------------ domain assertions
// Modelled on the repository's HTTP tests (S5 preview read, calendar export): exact status,
// media type, bytes or iCalendar fields. Fixture-level only; not the repository's tests.
async function domain(base) {
  const auth = { Authorization: 'Bearer token-u-linh' };
  const out = {};
  const ask = async (p) => {
    const ctl = new globalThis.AbortController();
    const t = setTimeout(() => ctl.abort(), 3000);
    try {
      const r = await globalThis.fetch(base + p, { headers: auth, signal: ctl.signal });
      return {
        status: r.status,
        type: r.headers.get('content-type') || '',
        bytes: Buffer.from(await r.arrayBuffer()),
      };
    } catch (e) {
      return { error: e.name };
    } finally {
      clearTimeout(t);
    }
  };
  const p = await ask('/api/previews/ph-GS-1020-001');
  const pw = [];
  if (p.error) pw.push(`no answer (${p.error})`);
  else {
    if (p.status !== 200) pw.push(`status ${p.status}`);
    if (p.type !== 'image/jpeg') pw.push(`content-type ${p.type || '(none)'}`);
    if (!p.bytes.equals(JPEG)) pw.push(`bytes differ (${p.bytes.length} bytes)`);
  }
  out.jpeg = pw.length ? `FAIL: ${pw.join('; ')}` : 'PASS';
  const c = await ask('/api/bookings/GS-1020/calendar');
  const cw = [];
  if (c.error) cw.push(`no answer (${c.error})`);
  else {
    const text = c.bytes.toString('utf8');
    if (c.status !== 200) cw.push(`status ${c.status}`);
    if (!/^text\/calendar; charset=utf-8$/i.test(c.type))
      cw.push(`content-type ${c.type || '(none)'}`);
    if (!text.startsWith('BEGIN:VCALENDAR\r\nVERSION:2.0\r\n')) cw.push('not an iCalendar text');
    else if (!text.includes('DTSTART:20261017T023000Z'))
      cw.push('DTSTART differs from the booking');
    else if (text !== ICS) cw.push('content differs');
  }
  out.ics = cw.length ? `FAIL: ${cw.join('; ')}` : 'PASS';
  return out;
}

// ------------------------------------------------------------------ scenarios
const S = (id, group, what, extra = {}) => ({
  id,
  group,
  what,
  scenario: id,
  repo: 'base',
  ...extra,
});
const SCENARIOS = [
  S('base', 'control', 'everything as the contract says'),
  S('json-amount', 'JSON', 'deposit 54000 instead of 540000'),
  S('json-missing', 'JSON', 'field remaining missing'),
  S('json-extra', 'JSON', 'extra field internalNote'),
  S('json-status', 'JSON', 'status 202 instead of 200'),
  S('perm-200', 'JSON', "another customer's booking answered 200 with the booking"),
  S('perm-code', 'JSON', '403 with error code NOT_FOUND instead of FORBIDDEN'),
  S('json-html', 'JSON', 'HTML instead of JSON'),
  S('json-text', 'JSON', 'plain text instead of JSON'),
  S('json-wrong-ctype', 'JSON', 'right JSON body sent as text/html'),
  S('jpeg-404', 'JPEG', '404 JSON error instead of the image'),
  S('jpeg-empty', 'JPEG', '200 image/jpeg with an empty body'),
  S('jpeg-html', 'JPEG', '200 text/html page instead of the image'),
  S('jpeg-json', 'JPEG', '200 JSON instead of the image'),
  S('jpeg-other-bytes', 'JPEG', '200 image/jpeg, other JPEG bytes'),
  S('jpeg-wrong-ctype', 'JPEG', 'right bytes as application/octet-stream'),
  S('ics-404', 'ICS', '404 JSON error instead of the file'),
  S('ics-empty', 'ICS', '200 text/calendar with an empty body'),
  S('ics-json', 'ICS', '200 JSON instead of the file'),
  S('ics-wrong-content', 'ICS', '200 text/calendar, wrong DTSTART'),
  S('ics-wrong-ctype', 'ICS', 'right text as text/plain'),
  S('ics-body-example', 'contract', 'the ICS text written as the example body', {
    scenario: 'base',
    repo: 'ics-body',
  }),
  S('extra-pdf', 'contract', 'a new bodyless PDF example that is not allow-listed', {
    scenario: 'base',
    repo: 'extra-pdf',
  }),
  S('stale-edit', 'contract', 'approved example edited after approval', {
    scenario: 'base',
    repo: 'stale-edit',
  }),
  S('json-declared', 'contract', 'approved example now declares application/json', {
    scenario: 'base',
    repo: 'json-declared',
  }),
  S('jpeg-hang-checker-timeout', 'runtime', 'preview never answers; checker --timeout 3000', {
    scenario: 'jpeg-hang',
    extra: ['--timeout', '3000'],
  }),
  S(
    'jpeg-hang-driver-kill',
    'runtime',
    'preview never answers; checker --timeout 60000, killed after 8 s',
    {
      scenario: 'jpeg-hang',
      extra: ['--timeout', '60000'],
      killAfterMs: 8000,
    },
  ),
  S('checker-crash', 'runtime', 'no docs/api: checker cannot run', {
    scenario: 'base',
    repo: 'crash',
  }),
];

const summary = {
  generated: new Date().toISOString(),
  node: process.version,
  checker: { path: 'docs/requires/contract-check.mjs', sha256: PINNED },
  today: TODAY,
  rows: [],
};
mkdirSync(OUT, { recursive: true });
const pids = [];
try {
  for (const sc of SCENARIOS) {
    const dir = join(OUT, sc.id);
    mkdirSync(dir, { recursive: true });
    const row = { id: sc.id, group: sc.group, what: sc.what };
    for (const mode of ['default', 'strict']) {
      const fx = await startFixture(sc.scenario);
      pids.push(fx.pid);
      try {
        const r = await runChecker({
          repo: REPOS[sc.repo],
          base: `http://127.0.0.1:${fx.port}`,
          strict: mode === 'strict',
          json: join(dir, `${mode}.json.txt`),
          killAfterMs: sc.killAfterMs ?? 60000,
          extra: sc.extra,
        });
        writeFileSync(join(dir, `${mode}.stdout.txt`), r.stdout);
        writeFileSync(join(dir, `${mode}.stderr.txt`), r.stderr);
        writeFileSync(join(dir, `${mode}.exit.txt`), `exit=${r.exit} signal=${r.signal}\n`);
        const failing = r.report
          ? r.report.examples.filter((e) => !e.ok).map((e) => e.where)
          : null;
        row[mode] = {
          exit: r.exit,
          signal: r.signal,
          report: Boolean(r.report),
          fails: r.report?.fails ?? null,
          failing,
        };
        if (mode === 'strict') {
          const c = classify({
            report: r.report,
            repo: REPOS[sc.repo],
            allowlist: ALLOW,
            checkerSource,
            exit: r.exit,
            signal: r.signal,
            only: null,
            today: TODAY,
          });
          writeFileSync(join(dir, 'classifier.json.txt'), JSON.stringify(c, null, 2) + '\n');
          row.classifier = { ok: c.ok, errors: c.errors, allowed: c.allowed };
          if (sc.group !== 'runtime' && sc.repo === 'base')
            row.domain = await domain(`http://127.0.0.1:${fx.port}`);
        }
      } finally {
        await fx.stop();
      }
    }
    summary.rows.push(row);
    console.info(
      `${sc.id.padEnd(28)} default exit ${row.default.exit} | strict exit ${row.strict.exit} | classifier ${row.classifier.ok ? 'PASS' : 'FAIL'}${row.domain ? ` | domain jpeg ${row.domain.jpeg.slice(0, 4)} ics ${row.domain.ics.slice(0, 4)}` : ''}`,
    );
  }

  // Classifier-only controls on the base strict report: the allowlist and the report itself.
  const baseReport = JSON.parse(readFileSync(join(OUT, 'base', 'strict.json.txt'), 'utf8'));
  const base = {
    report: baseReport,
    repo: BASE_REPO,
    allowlist: ALLOW,
    checkerSource,
    exit: 1,
    signal: null,
    only: null,
    today: TODAY,
  };
  const controls = {
    'allowlist-expired (today 2026-12-17)': { ...base, today: '2026-12-17' },
    'allowlist-no-approval': {
      ...base,
      allowlist: { ...ALLOW, entries: ALLOW.entries.map((e) => ({ ...e, approvedBy: '' })) },
    },
    'allowlist-over-cap (cap 1)': { ...base, allowlist: { ...ALLOW, maxEntries: 1 } },
    'allowlist-other-checker-fingerprint': {
      ...base,
      allowlist: { ...ALLOW, checkerSha256: '0'.repeat(64) },
    },
    'allowlist-wrong-signature (jpeg entry expects ics)': {
      ...base,
      allowlist: {
        ...ALLOW,
        entries: ALLOW.entries.map((e) =>
          e.signature === 'jpeg' ? { ...e, signature: 'ics' } : e,
        ),
      },
    },
    'allowlist-entry-claims-json-type': {
      ...base,
      allowlist: {
        ...ALLOW,
        entries: ALLOW.entries.map((e) =>
          e.signature === 'jpeg' ? { ...e, mediaType: 'application/json' } : e,
        ),
      },
    },
    'report-missing': { ...base, report: null },
    'report-fails-tampered-to-0 with exit 0': {
      ...base,
      report: { ...baseReport, fails: 0 },
      exit: 0,
    },
    'report-extra-unexplained-FAIL-line': {
      ...base,
      report: { ...baseReport, fails: baseReport.fails + 1 },
    },
    'checker-exit-2 with a report': { ...base, exit: 2 },
    'checker-signal SIGKILL': { ...base, signal: 'SIGKILL' },
  };
  summary.controls = {};
  for (const [name, input] of Object.entries(controls)) {
    const c = classify(input);
    summary.controls[name] = { ok: c.ok, errors: c.errors };
    console.info(`${name.padEnd(52)} classifier ${c.ok ? 'PASS' : 'FAIL'}`);
  }
  writeFileSync(join(OUT, 'summary.json.txt'), JSON.stringify(summary, null, 2) + '\n');
} finally {
  if (dirname(tmpRoot) === resolve(tmpdir()) && tmpRoot.includes('gradstudio-gate-probe-'))
    rmSync(tmpRoot, { recursive: true, force: true });
  else console.error(`not removing an unexpected folder: ${tmpRoot}`);
  await delay(100);
  const alive = pids.filter((pid) => {
    try {
      process.kill(pid, 0);
      return true;
    } catch {
      return false;
    }
  });
  console.info(`fixture processes started: ${pids.length}; still alive: ${alive.length}`);
}
