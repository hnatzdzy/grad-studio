import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { depositFor, remainingFor } from '../src/services/money.js';

describe('money', () => {
  test('money: the deposit is 30% of the price, rounded to the nearest 1.000đ', () => {
    assert.equal(depositFor(1800000), 540000);
    assert.equal(depositFor(690000), 207000);
    assert.equal(depositFor(350000 * 30), 3150000);
    assert.equal(depositFor(1234567), 370000);
    assert.equal(depositFor(1235000), 371000, '370.500đ rounds up');
  });

  test('money: the remainder is the price minus the deposit', () => {
    assert.equal(remainingFor(1800000, 540000), 1260000);
    assert.equal(remainingFor(690000, depositFor(690000)), 483000);
  });

  test('money: an amount that is not a positive whole number of đồng is refused', () => {
    for (const bad of [0, -1800000, 1800000.5, '1800000', null, undefined, Number.NaN]) {
      assert.throws(() => depositFor(bad), TypeError, String(bad));
    }
    assert.throws(() => remainingFor(1800000, 1800001), RangeError);
    assert.throws(() => remainingFor(1800000, 1.5), TypeError);
  });
});
