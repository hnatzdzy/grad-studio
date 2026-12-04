// Shared functions, owned by Vy (docs/team/KE-HOACH.md §10.2): R3. Only the signatures exist in V1;
// the bodies are written in V2. Money is an integer number of đồng; the server decides every amount.

/**
 * The deposit: 30% of the price, rounded to the nearest 1.000đ. For GS-1024: 1.800.000 → 540.000.
 * @param {number} price the package price in đồng, an integer
 * @returns {number} the deposit in đồng, an integer
 */
export function depositFor(_price) {
  throw new Error('not implemented');
}

/**
 * What is left to pay after the deposit: price − deposit. For GS-1024: 1.260.000.
 * @param {number} price the package price in đồng
 * @param {number} deposit the deposit in đồng, as `depositFor(price)` gave it
 * @returns {number} the remainder in đồng, an integer
 */
export function remainingFor(_price, _deposit) {
  throw new Error('not implemented');
}
