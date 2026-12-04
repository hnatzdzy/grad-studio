import { randomBytes } from 'node:crypto';

// The key the tests sign tokens with. The environment's JWT_SECRET when there is one (a developer's
// .env); otherwise a random key made for this run, so no key is ever written in the repository.
export const testJwtSecret = process.env.JWT_SECRET || randomBytes(32).toString('hex');
process.env.JWT_SECRET = testJwtSecret;
