import test from 'node:test';
import assert from 'node:assert/strict';
import { amountInWords } from '../src/components/amountInWords.js';

test('Vietnamese dong in words preserves units, zeros and irregular endings', () => {
  for (const [amount, words] of [
    [0, 'Không'],
    [540000, 'Năm trăm bốn mươi nghìn'],
    [1260000, 'Một triệu hai trăm sáu mươi nghìn'],
    [1005000, 'Một triệu không trăm lẻ năm nghìn'],
    [21015, 'Hai mươi mốt nghìn không trăm mười lăm'],
    [1000000000, 'Một tỷ'],
  ]) {
    assert.equal(amountInWords(amount), words + ' đồng.');
  }
});
