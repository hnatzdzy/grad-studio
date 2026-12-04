// Shared functions, owned by Vy (docs/team/KE-HOACH.md §10.2): R3. Money is an integer number of
// đồng; the server decides every amount, never the request.

function assertAmount(value, name) {
  if (!Number.isInteger(value) || value <= 0) {
    throw new TypeError(`${name} must be a positive whole number of đồng, got ${value}`);
  }
}

/**
 * The deposit: 30% of the price, rounded to the nearest 1.000đ. For GS-1024: 1.800.000 → 540.000.
 * @param {number} price the booking price in đồng, an integer
 * @returns {number} the deposit in đồng, an integer
 * @throws {TypeError} when the price is not a positive integer
 */
export function depositFor(price) {
  assertAmount(price, 'price');
  return Math.round((price * 3) / 10 / 1000) * 1000;
}

/**
 * What is left to pay after the deposit: price − deposit. For GS-1024: 1.260.000.
 * @param {number} price the booking price in đồng
 * @param {number} deposit the deposit in đồng, as `depositFor(price)` gave it
 * @returns {number} the remainder in đồng, an integer
 * @throws {TypeError} when an amount is not a positive integer
 * @throws {RangeError} when the deposit is larger than the price
 */
export function remainingFor(price, deposit) {
  assertAmount(price, 'price');
  assertAmount(deposit, 'deposit');
  if (deposit > price) throw new RangeError(`deposit ${deposit} is larger than price ${price}`);
  return price - deposit;
}
