import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { createContractView, selectTargetExamples, coverageFailures } from './contract-view.mjs';

test('contract targets keep shared examples and select only explicitly scoped pairs', () => {
  const text =
    'shared\n<!-- contract:pa3:start -->\nmock\n<!-- contract:pa3:end -->\n<!-- contract:pa4:start -->\nreal\n<!-- contract:pa4:end -->';
  assert.match(selectTargetExamples(text, 'pa3'), /shared[\s\S]*mock/);
  assert.doesNotMatch(selectTargetExamples(text, 'pa3'), /real/);
  assert.match(selectTargetExamples(text, 'pa4'), /shared[\s\S]*real/);
  assert.doesNotMatch(selectTargetExamples(text, 'pa4'), /mock/);
  assert.equal(selectTargetExamples('unmarked content', 'pa4'), 'unmarked content');
});

test('contract targets reject malformed, nested and unknown scope declarations', () => {
  for (const text of [
    '<!-- contract:pa3:start -->missing end',
    '<!-- contract:pa4:end -->',
    '<!-- contract:pa5:start -->x<!-- contract:pa5:end -->',
    '<!-- contract:pa3:start --><!-- contract:pa4:start -->x<!-- contract:pa4:end --><!-- contract:pa3:end -->',
  ])
    assert.throws(() => selectTargetExamples(text, 'pa4'));
  assert.throws(() => selectTargetExamples('text', 'unknown'));
});

test('complete PA3 view keeps every preserved file and mock-error example; PA4 keeps the normal read', () => {
  for (const target of ['pa3', 'pa4']) {
    const view = createContractView(target);
    try {
      const dir = join(view.path, 'docs/api');
      assert.deepEqual(readdirSync(dir).sort(), view.files);
      assert.ok(view.files.includes('conversations-customer.md'));
      const bookings = readFileSync(join(dir, 'bookings-customer.md'), 'utf8');
      if (target === 'pa3') {
        assert.match(bookings, /GS-1020\?mode=error/);
        assert.match(bookings, /HTTP\/1\.1 500 Internal Server Error/);
        assert.doesNotMatch(bookings, /contract:pa4/);
        assert.match(readFileSync(join(dir, 'payments.md'), 'utf8'), /outcome/);
      } else {
        assert.doesNotMatch(bookings, /GS-1020\?mode=error/);
        assert.match(bookings, /GET \/api\/bookings\/GS-1020 HTTP\/1\.1/);
        assert.match(readFileSync(join(dir, 'payments.md'), 'utf8'), /vnpay\/confirm/);
      }
    } finally {
      view.cleanup();
    }
  }
});

test('per-file results must cover the whole endpoint table and retain failing examples', () => {
  const endpoints = ['GET /api/a', 'POST /api/b'];
  assert.deepEqual(
    coverageFailures([
      { endpoints, covered: [endpoints[0]], fails: 0 },
      { endpoints, covered: [endpoints[1]], fails: 0 },
    ]),
    [],
  );
  assert.ok(coverageFailures([{ endpoints, covered: [endpoints[0]], fails: 0 }]).length > 0);
  assert.ok(coverageFailures([{ endpoints, covered: endpoints, fails: 1 }]).length > 0);
  assert.ok(coverageFailures([]).length > 0);
});
