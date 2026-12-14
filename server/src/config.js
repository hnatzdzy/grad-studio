// The only module that reads process.env. Everything else gets a config object.
// There is no fallback for a secret: without JWT_SECRET the server does not start.
import { parseAppNow } from './clock.js';

const DEFAULT_PORT = 3001;
// These are public URL defaults, never credentials.
const DEFAULT_GATEWAY_URL = 'https://sandbox.vnpayment.vn/paymentv2/vpcpay.html';
const DEFAULT_GATEWAY_RETURN = 'http://localhost:4173/ket-qua-thanh-toan';
const REQUIRED = ['DATABASE_URL', 'JWT_SECRET'];

function readPort(value, name, fallback) {
  if (value === undefined || value === '') return fallback;
  const port = Number(value);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error(`${name} must be a port number from 1 to 65535, got "${value}"`);
  }
  return port;
}

function readSeconds(value, name, fallback, min = 1, max = 2147483647) {
  if (value === undefined || value === '') return fallback;
  const seconds = Number(value);
  if (!Number.isInteger(seconds) || seconds < min || seconds > max)
    throw new Error(`${name} must be an integer between ${min} and ${max} seconds`);
  return seconds;
}

/**
 * @param {Record<string, string | undefined>} [env] defaults to process.env
 * @returns {{
 *   port: number, databaseUrl: string, jwtSecret: string, corsOrigin: string | null,
 *   uploadDir: string | null, appNow: string | null, mailFrom: string | null,
 *   smtp: { host: string | null, port: number | null, user: string | null, pass: string | null }
 * }}
 * @throws {Error} naming every missing or malformed variable
 */
export function loadConfig(env = process.env) {
  const missing = REQUIRED.filter((name) => !env[name]);
  if (missing.length > 0) {
    throw new Error(
      `Missing environment variable ${missing.join(', ')}. Copy server/.env.example to server/.env and fill it in.`,
    );
  }
  if (env.APP_NOW) parseAppNow(env.APP_NOW);

  return {
    port: readPort(env.PORT, 'PORT', DEFAULT_PORT),
    databaseUrl: env.DATABASE_URL,
    jwtSecret: env.JWT_SECRET,
    corsOrigin: env.CORS_ORIGIN || null,
    uploadDir: env.UPLOAD_DIR || null,
    appNow: env.APP_NOW || null,
    mailFrom: env.MAIL_FROM || null,
    googleLoginClientId:
      env.GOOGLE_LOGIN_CLIENT_ID?.trim() === env.CALENDAR_CLIENT_ID?.trim()
        ? null
        : env.GOOGLE_LOGIN_CLIENT_ID?.trim() || null,
    // Customer Google Calendar sync stays off until all four are set.
    calendar: {
      clientId: env.CALENDAR_CLIENT_ID?.trim() || null,
      secret: env.CALENDAR_CLIENT_SECRET?.trim() || null,
      key: env.CALENDAR_TOKEN_KEY?.trim() || null,
      redirect: env.CALENDAR_REDIRECT_URI?.trim() || null,
    },
    gateway: {
      paymentTtlSeconds: readSeconds(env.VNP_PAYMENT_TTL_SECONDS, 'VNP_PAYMENT_TTL_SECONDS', 900),
      tmnCode: env.VNP_TMN_CODE || null,
      hashSecret: env.VNP_HASH_SECRET || null,
      url: env.VNP_URL || DEFAULT_GATEWAY_URL,
      returnUrl: env.VNP_RETURN_URL || DEFAULT_GATEWAY_RETURN,
    },
    zalopay: {
      paymentTtlSeconds: readSeconds(
        env.ZALOPAY_PAYMENT_TTL_SECONDS,
        'ZALOPAY_PAYMENT_TTL_SECONDS',
        900,
        300,
        2592000,
      ),
      appId: env.ZALOPAY_APP_ID || null,
      key1: env.ZALOPAY_KEY_ONE || null,
      returnUrl: env.ZALOPAY_RETURN_URL || DEFAULT_GATEWAY_RETURN,
    },
    smtp: {
      host: env.SMTP_HOST || null,
      port: readPort(env.SMTP_PORT, 'SMTP_PORT', null),
      user: env.SMTP_USER || null,
      pass: env.SMTP_PASS || null,
    },
  };
}
