import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { makeNow } from '../src/clock.js';

describe('skeleton: clock', () => {
  test('skeleton: APP_NOW without an offset is Vietnam time', () => {
    const now = makeNow('2026-10-23T14:00');
    assert.equal(now().toISOString(), '2026-10-23T07:00:00.000Z');
    assert.equal(now().getTime(), now().getTime(), 'the time does not move');
  });

  test('skeleton: APP_NOW with an offset keeps it', () => {
    assert.equal(makeNow('2026-10-23T14:00:00+07:00')().toISOString(), '2026-10-23T07:00:00.000Z');
    assert.equal(makeNow('2026-10-23T14:00:00Z')().toISOString(), '2026-10-23T14:00:00.000Z');
  });

  test('skeleton: without APP_NOW the clock is the real time', () => {
    const before = Date.now();
    const value = makeNow(null)().getTime();
    assert.ok(value >= before && value <= Date.now());
  });
});
