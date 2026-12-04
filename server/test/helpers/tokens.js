import jwt from 'jsonwebtoken';
import { testJwtSecret } from './env.js';

// The demo accounts of FRONTEND.md §3: the name used in {{token:<name>}}, and its role.
// The id of each is `u-<name>`; the V2 seed uses the same ids.
const ROLE_OF = {
  linh: 'customer',
  customer2: 'customer',
  thao: 'admin',
  mai: 'staff',
  tuan: 'staff',
  staff3: 'staff',
  superadmin: 'superadmin',
};

/**
 * A signed sign-in token for a demo account, without calling the sign-in endpoint, so that a test
 * of any endpoint does not wait for F2.
 * @param {keyof typeof ROLE_OF} name one of the names in FRONTEND.md §3
 * @param {{ expiresIn?: string | number }} [options]
 * @returns {string}
 */
export function tokenFor(name, { expiresIn = '1h' } = {}) {
  const role = ROLE_OF[name];
  if (!role) throw new Error(`tokenFor: "${name}" is not a demo account of FRONTEND.md §3`);
  return jwt.sign({ sub: `u-${name}`, role }, testJwtSecret, { algorithm: 'HS256', expiresIn });
}
