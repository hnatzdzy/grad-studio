import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { spawn } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, URL } from 'node:url';
import process from 'node:process';
import { Buffer } from 'node:buffer';

const root = fileURLToPath(new URL('../', import.meta.url));
const original = join(root, 'docs/requires/contract-check.mjs');
const adapter = join(root, 'checks/contract-check-compat.mjs');
const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 2, 0xff, 0xd9]);
const png = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10, 0]);
const cases = [
  { id: 'jpeg', type: 'image/jpeg', body: jpeg, pass: true },
  { id: 'png', type: 'image/png', body: png, pass: true },
  { id: 'csv', type: 'text/csv', body: 'id,name\n1,Studio\n', pass: true },
  { id: 'json', type: 'application/json', body: '{"id":1}', expected: '{"id":1}', pass: true },
  { id: 'wrong-status', type: 'image/jpeg', body: jpeg, status: 403 },
  { id: 'wrong-type', type: 'image/jpeg', actualType: 'text/html', body: jpeg },
  { id: 'wrong-bytes', type: 'image/jpeg', body: '<html>not an image</html>' },
  { id: 'empty-image', type: 'image/png', body: '' },
  {
    id: 'extra-field',
    type: 'application/json',
    body: '{"id":1,"private":true}',
    expected: '{"id":1}',
  },
  { id: 'wrong-value', type: 'application/json', body: '{"id":2}', expected: '{"id":1}' },
  { id: 'missing-field', type: 'application/json', body: '{}', expected: '{"id":1}' },
  { id: 'broken-json', type: 'application/json', body: '{broken', expected: '{"id":1}' },
  { id: 'unexpected-json', type: 'application/json', body: '{"id":1}' },
  { id: 'json-as-image', type: 'image/jpeg', actualType: 'application/json', body: '{"id":1}' },
  { id: 'empty-204', type: '', body: '', status: 204, expectedStatus: 204, pass: true },
];

function example(item) {
  return [
    '```http',
    `GET /api/${item.id} HTTP/1.1`,
    '```',
    '',
    '```http',
    `HTTP/1.1 ${item.expectedStatus ?? 200} OK`,
    ...(item.type ? [`Content-Type: ${item.type}`] : []),
    '',
    item.expected ?? '',
    '```',
  ].join('\n');
}

async function execute(checker, repo, base, reportName, file) {
  const json = join(repo, reportName);
  const child = spawn(
    process.execPath,
    [checker, '--repo', repo, '--base', base, '--only', file, '--strict-values', '--json', json],
    { stdio: ['ignore', 'pipe', 'pipe'] },
  );
  let output = '';
  child.stdout.on('data', (chunk) => (output += chunk));
  child.stderr.on('data', (chunk) => (output += chunk));
  const [exit, signal] = await once(child, 'exit');
  let report;
  try {
    report = JSON.parse(readFileSync(json, 'utf8'));
  } catch {
    assert.fail(`Checker produced no usable report (exit ${exit}, signal ${signal}): ${output}`);
  }
  return { exit, signal, report, output };
}

test('PA4 binary compatibility uses real HTTP and preserves strict negative cases', async (t) => {
  const repo = mkdtempSync(join(tmpdir(), 'gradstudio-binary-test-'));
  const docs = join(repo, 'docs/api');
  mkdirSync(docs, { recursive: true });
  writeFileSync(
    join(docs, 'README.md'),
    '| Method | Path |\n| --- | --- |\n' + cases.map((c) => `| GET | /api/${c.id} |`).join('\n'),
  );
  for (const [file, items] of [
    ['positive.md', cases.filter((c) => c.pass)],
    ['negative.md', cases.filter((c) => !c.pass)],
  ])
    writeFileSync(join(docs, file), items.map(example).join('\n\n'));
  const server = createServer((req, res) => {
    const item = cases.find((c) => req.url === `/api/${c.id}`);
    if (!item) return res.writeHead(404).end();
    res.writeHead(
      item.status ?? 200,
      item.type ? { 'Content-Type': item.actualType ?? item.type } : {},
    );
    res.end(item.body);
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    await t.test(
      'original checker reproduces non-JSON strict failure without changing its source',
      async () => {
        const before = readFileSync(original);
        const { exit, report } = await execute(
          original,
          repo,
          base,
          'original.json',
          'positive.md',
        );
        assert.equal(exit, 1);
        assert.equal(report.examples.length, 5);
        assert.equal(report.fails, 3);
        assert.ok(
          report.examples.filter((e) => !e.ok).every((e) => e.notes.some((n) => /no body/.test(n))),
        );
        assert.deepEqual(readFileSync(original), before);
      },
    );
    await t.test('adapter accepts declared JPEG, PNG, CSV, exact JSON and empty 204', async () => {
      const before = readFileSync(original);
      const { exit, signal, report } = await execute(
        adapter,
        repo,
        base,
        'positive.json',
        'positive.md',
      );
      assert.equal(exit, 0);
      assert.equal(signal, null);
      assert.equal(report.fails, 0);
      assert.equal(report.examples.length, 5);
      assert.ok(report.examples.every((e) => e.ok));
      assert.deepEqual(readFileSync(original), before);
    });
    await t.test(
      'adapter rejects wrong status/type/bytes and every original JSON mismatch',
      async () => {
        const { exit, report } = await execute(adapter, repo, base, 'negative.json', 'negative.md');
        assert.equal(exit, 1);
        assert.equal(report.fails, 10);
        assert.equal(report.examples.length, 10);
        for (const item of report.examples) assert.equal(item.ok, false, item.request);
        assert.ok(report.examples.some((e) => e.notes.some((n) => /no body/.test(n))));
      },
    );
    await t.test(
      'adapter refuses an unrecognized upstream source rather than broadening its patch',
      async () => {
        const { adaptChecker } = await import('./contract-check-compat.mjs');
        const source = readFileSync(original, 'utf8');
        assert.throws(
          () => adaptChecker(source + '\n// unexpected update\n'),
          /Unsupported course checker/,
        );
        assert.equal(typeof adaptChecker(source.replace(/\n/g, '\r\n')), 'string');
      },
    );
    await t.test(
      'PA4 runner uses the adapter while PA3 still executes the unchanged checker',
      () => {
        assert.match(
          readFileSync(join(root, 'checks/run-server-contract.mjs'), 'utf8'),
          /contract-check-compat\.mjs/,
        );
        assert.match(
          readFileSync(join(root, 'checks/run-mock-contract.mjs'), 'utf8'),
          /docs\/requires\/contract-check\.mjs/,
        );
      },
    );
  } finally {
    await new Promise((resolve) => server.close(resolve));
    assert.equal(dirname(repo), tmpdir());
    rmSync(repo, { recursive: true, force: true });
  }
});
