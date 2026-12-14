import { createPublicKey } from 'node:crypto';
import jwt from 'jsonwebtoken';
import { AppError } from '../errors.js';

export const rejected = () =>
  new AppError(401, 'UNAUTHENTICATED', 'Không xác minh được tài khoản. Vui lòng đăng nhập lại.');
export const unavailable = () =>
  new AppError(
    503,
    'INTERNAL',
    'Chưa kết nối được Google. Vui lòng thử lại hoặc đăng nhập bằng mật khẩu.',
  );
const caches = new WeakMap();
async function signingKeys(config) {
  const cached = caches.get(config);
  if (cached?.expires > Date.now()) return cached.keys;
  if (cached?.loading) return cached.loading;
  const loading = (async () => {
    const response = await (config.googleKeysFetch ?? fetch)(
      'https://www.googleapis.com/oauth2/v3/certs',
      { redirect: 'error', signal: AbortSignal.timeout(6000) },
    );
    if (!response.ok) throw unavailable();
    const { keys } = await response.json();
    if (!Array.isArray(keys) || !keys.length) throw unavailable();
    const seconds = Number(
      response.headers.get('cache-control')?.match(/max-age=(\d+)/i)?.[1] ?? 0,
    );
    const age = Number(response.headers.get('age') ?? 0);
    caches.set(config, {
      keys,
      expires: Date.now() + Math.max(0, Math.min(86400, seconds - age)) * 1000,
    });
    return keys;
  })().catch(() => {
    // Every waiter must observe the same service error, including on network failure.
    caches.delete(config);
    throw unavailable();
  });
  caches.set(config, { loading });
  return loading;
}

export async function verifyGoogle(config, credential, nonce) {
  let header;
  try {
    header = jwt.decode(credential, { complete: true })?.header;
  } catch {
    throw rejected();
  }
  if (header?.alg !== 'RS256' || typeof header.kid !== 'string' || !header.kid) throw rejected();
  const keys = await signingKeys(config);
  const key = keys.find(
    (k) => k.kid === header.kid && k.kty === 'RSA' && k.use === 'sig' && k.alg === 'RS256',
  );
  if (!key) throw rejected();
  let claims;
  try {
    claims = jwt.verify(credential, createPublicKey({ key, format: 'jwk' }), {
      algorithms: ['RS256'],
      issuer: ['accounts.google.com', 'https://accounts.google.com'],
      audience: config.googleLoginClientId,
    });
  } catch {
    throw rejected();
  }
  const { aud, azp, sub, email, exp } = claims;
  if (
    aud !== config.googleLoginClientId ||
    (azp !== undefined && azp !== aud) ||
    typeof exp !== 'number' ||
    claims.nonce !== nonce ||
    claims.email_verified !== true ||
    typeof sub !== 'string' ||
    !/^[\x21-\x7e]{1,255}$/.test(sub) ||
    typeof email !== 'string' ||
    email.length > 254 ||
    email.includes('\0') ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
  )
    throw rejected();
  return { sub, email: email.toLowerCase() };
}
