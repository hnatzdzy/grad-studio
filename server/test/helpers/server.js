import http from 'node:http';
import { createApp } from '../../src/app.js';
import { loadConfig } from '../../src/config.js';
import { createDb } from '../../src/db.js';
import './env.js';

/**
 * Opens the app inside this process on a random port. Open it once per test file (`before`) and
 * close it in `after`.
 *
 * @param {object} [options]
 * @param {(app: import('express').Express) => void} [options.mount] extra routes for this file
 * @param {import('pg').Pool} [options.db] a pool you already have; otherwise one is made (it only
 *   connects when a query runs) and closed by `close()`
 * @param {() => Date} [options.now] a fixed clock
 * @param {Record<string, string>} [options.env] variables that replace those of process.env
 * @returns {Promise<{
 *   url: string, app: import('express').Express, db: import('pg').Pool, errors: Error[],
 *   request: (method: string, path: string, options?: {
 *     token?: string, body?: unknown, rawBody?: string, headers?: Record<string, string>
 *   }) => Promise<{ status: number, headers: Headers, text: string, body: any }>,
 *   close: () => Promise<void>
 * }>}
 */
export async function startTestServer({ mount, db, now, env } = {}) {
  const config = loadConfig({ ...process.env, ...env });
  const pool = db ?? createDb(config.databaseUrl);
  const errors = [];
  const app = createApp({ config, db: pool, now, mount, logger: { error: (e) => errors.push(e) } });

  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const url = `http://127.0.0.1:${server.address().port}`;

  async function request(method, path, { token, body, rawBody, headers = {} } = {}) {
    const sent = { ...headers };
    if (token) sent.Authorization = `Bearer ${token}`;
    let payload = rawBody;
    // A GET or HEAD request carries no body, whatever the test passes.
    if (method === 'GET' || method === 'HEAD') payload = undefined;
    else if (body !== undefined) {
      payload = JSON.stringify(body);
      sent['Content-Type'] ??= 'application/json';
    }
    const res = await fetch(url + path, { method, headers: sent, body: payload });
    const text = await res.text();
    let parsed = null;
    try {
      parsed = JSON.parse(text);
    } catch {
      // not JSON (for example the bytes of a preview): the caller reads `text`
    }
    return { status: res.status, headers: res.headers, text, body: parsed };
  }

  async function close() {
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
    if (!db) await pool.end();
  }

  return { url, app, db: pool, errors, request, close };
}
