// Actual built-app public review verification. Use only the isolated QA API/preview, not the
// human's demo: this run completes GS-1022 and submits one review through the existing API.
// Reseed that QA database, not a shared seed file, before repeating the complete run.
/* global process, console, fetch, WebSocket, Buffer, setTimeout, clearTimeout */
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { fileURLToPath, URL } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const out = join(here, process.argv.includes('--red') ? 'red' : 'results');
mkdirSync(out, { recursive: true });
const base = 'http://127.0.0.1:5188';
const api = 'http://127.0.0.1:3018';
const profile = mkdtempSync(join(tmpdir(), 'gradstudio-public-reviews-'));
const chrome = spawn(
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  [
    '--headless=new',
    '--disable-gpu',
    '--no-first-run',
    '--no-default-browser-check',
    '--remote-debugging-port=9338',
    `--user-data-dir=${profile}`,
    'about:blank',
  ],
  { windowsHide: true, stdio: 'ignore' },
);
let socket;
let seq = 0;
const pending = new Map();
const results = [];
const failures = [];
const requests = [];
let policy;
let held;
const reviewText =
  'Ảnh thật sau khi nhận ảnh. <img src=x onerror="window.__reviewExecuted=true"> ' +
  'A'.repeat(160);

async function http(path, { method = 'GET', token, body } = {}) {
  const res = await fetch(api + path, {
    method,
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(`QA API ${method} ${path}: ${res.status} ${data.error?.code}`);
  return data;
}
function check(name, ok, detail) {
  results.push({ name, ok: Boolean(ok), ...(detail ? { detail } : {}) });
  assert.ok(ok, name);
  console.info(`PASS ${name}`);
}
function rpc(method, params = {}) {
  const id = ++seq;
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      pending.delete(id);
      reject(new Error(`CDP timeout: ${method}`));
    }, 15000);
    pending.set(id, {
      resolve: (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      reject: (error) => {
        clearTimeout(timer);
        reject(error);
      },
    });
    socket.send(JSON.stringify({ id, method, params }));
  });
}
async function evaluate(expression) {
  const r = await rpc('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw new Error(`Browser evaluation failed: ${r.exceptionDetails.text}`);
  return r.result.value;
}
async function wait(expression, limit = 12000) {
  const end = Date.now() + limit;
  while (Date.now() < end) {
    try {
      if (await evaluate(`Boolean(${expression})`)) return;
    } catch {
      /* navigation */
    }
    await sleep(80);
  }
  throw new Error(`Browser condition timed out: ${expression}`);
}
async function paused({ requestId, request }) {
  const serviceId = new URL(request.url).searchParams.get('serviceId');
  requests.push({
    serviceId,
    method: request.method,
    authorised: Object.keys(request.headers).some((k) => k.toLowerCase() === 'authorization'),
  });
  if (policy?.serviceId === serviceId) {
    const current = policy;
    policy = null;
    if (current.type === 'hold') {
      held = requestId;
      return;
    }
    if (current.type === 'error')
      return rpc('Fetch.fulfillRequest', {
        requestId,
        responseCode: 500,
        responseHeaders: [{ name: 'Content-Type', value: 'application/json' }],
        body: Buffer.from(
          JSON.stringify({
            error: { code: 'INTERNAL', message: 'Có lỗi xảy ra, vui lòng thử lại.' },
          }),
        ).toString('base64'),
      });
  }
  return rpc('Fetch.continueRequest', { requestId });
}
async function open(path, width = 1280) {
  await rpc('Emulation.setDeviceMetricsOverride', {
    width,
    height: 1000,
    deviceScaleFactor: 1,
    mobile: false,
  });
  await rpc('Page.navigate', { url: base + path });
}
async function capture(name, selector) {
  await evaluate(
    `document.querySelector(${JSON.stringify(selector)}).scrollIntoView({block:'center'})`,
  );
  await sleep(150);
  const shot = await rpc('Page.captureScreenshot', { format: 'png' });
  writeFileSync(join(out, `${name}.png`), Buffer.from(shot.data, 'base64'));
  const html = await evaluate(`'<!doctype html>\\n' + document.documentElement.outerHTML`);
  assert.ok(!html.includes('Bearer ') && !html.includes('gradstudio.token'));
  writeFileSync(join(out, `${name}.html.txt`), html);
}

try {
  const catalogue = await http('/api/catalogue');
  const admin = await http('/api/auth/login', {
    method: 'POST',
    body: { email: 'thao@gradstudio.test', password: 'demo1234' },
  });
  const an = await http('/api/auth/login', {
    method: 'POST',
    body: { email: 'an@gradstudio.test', password: 'demo1234' },
  });
  const booking = (await http('/api/bookings/GS-1022', { token: an.token })).booking;
  const pkg = (await http(`/api/catalogue/packages/${encodeURIComponent(booking.packageId)}`))
    .package;
  const other = catalogue.packages.find((p) => p.serviceId !== pkg.serviceId);
  const detailPath = `/goi/${encodeURIComponent(pkg.packageId)}`;
  assert.equal(
    (await http('/api/reviews')).reviews.length,
    0,
    'Use a freshly seeded isolated QA database',
  );
  await http('/api/admin/bookings/GS-1022/final-link', {
    method: 'PUT',
    token: admin.token,
    body: { finalFileUrl: 'https://files.example.org/GS-1022' },
  });
  await http('/api/bookings/GS-1022/receive', { method: 'POST', token: an.token });
  let target;
  for (let i = 0; i < 100; i++) {
    try {
      target = await (
        await fetch('http://127.0.0.1:9338/json/new?about:blank', { method: 'PUT' })
      ).json();
      break;
    } catch {
      await sleep(100);
    }
  }
  assert.ok(target?.webSocketDebuggerUrl);
  socket = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    socket.onopen = resolve;
    socket.onerror = reject;
  });
  socket.onmessage = (event) => {
    const message = JSON.parse(event.data);
    if (message.id) {
      const item = pending.get(message.id);
      if (!item) return;
      pending.delete(message.id);
      if (message.error) item.reject(new Error(message.error.message));
      else item.resolve(message.result);
    } else if (message.method === 'Fetch.requestPaused')
      paused(message.params).catch((e) => failures.push(e.message));
    else if (message.method === 'Runtime.exceptionThrown')
      failures.push(message.params.exceptionDetails.text);
  };
  await rpc('Page.enable');
  await rpc('Runtime.enable');
  await rpc('Emulation.setEmulatedMedia', {
    features: [{ name: 'prefers-reduced-motion', value: 'reduce' }],
  });
  await rpc('Fetch.enable', {
    patterns: [{ urlPattern: '*/api/reviews*', requestStage: 'Request' }],
  });
  await open(detailPath);
  await wait('document.querySelector("h1") && document.querySelector(".f1-price-card")');
  await sleep(500);
  check(
    'Package detail reads service-filtered public reviews without sign-in',
    requests.some((r) => r.serviceId === pkg.serviceId && !r.authorised),
  );
  await wait('document.querySelector(".public-booking-reviews .async-empty")');
  check(
    'No legacy catalogue quote is substituted for an empty review list',
    await evaluate(
      `document.querySelector('.public-booking-reviews').querySelectorAll('blockquote').length === 0`,
    ),
  );
  await capture('detail-empty', '.public-booking-reviews');

  policy = { type: 'error', serviceId: pkg.serviceId };
  await open(detailPath);
  await wait('document.querySelector(".public-booking-reviews .async-error")');
  check(
    'Review error leaves the package and price visible',
    await evaluate(
      `Boolean(document.querySelector('h1') && document.querySelector('.f1-price-card'))`,
    ),
  );
  const beforeRetry = requests.length;
  await evaluate(`document.querySelector('.public-booking-reviews .async-error button').click()`);
  await wait('document.querySelector(".public-booking-reviews .async-empty")');
  check(
    'Retry rereads the same service once',
    requests.length === beforeRetry + 1 && requests.at(-1).serviceId === pkg.serviceId,
  );
  policy = { type: 'hold', serviceId: pkg.serviceId };
  held = null;
  await open(detailPath);
  await wait('document.querySelector(".public-booking-reviews [role=status]")');
  check(
    'Review loading is independent of package content',
    await evaluate(`Boolean(document.querySelector('.f1-price-card'))`),
  );
  for (let i = 0; !held && i < 100; i++) await sleep(30);
  assert.ok(held);
  const whileHeld = requests.length;
  await sleep(200);
  check('No repeated review request while loading', requests.length === whileHeld);
  await rpc('Fetch.continueRequest', { requestId: held });
  held = null;
  await wait('document.querySelector(".public-booking-reviews .async-empty")');

  await open('/');
  await wait('document.querySelector(".f1-reviews .async-empty")');
  check(
    'Home also shows a real empty state instead of catalogue quotes',
    await evaluate(
      `document.querySelector('.f1-reviews').querySelectorAll('blockquote').length === 0`,
    ),
  );
  policy = { type: 'error', serviceId: pkg.serviceId };
  await open('/');
  await wait('document.querySelector(".f1-reviews .async-error")');
  check(
    'Home review error leaves service cards visible',
    await evaluate(`document.querySelectorAll('.f1-service').length > 0`),
  );
  await evaluate(`document.querySelector('.f1-reviews .async-error button').click()`);
  await wait('document.querySelector(".f1-reviews .async-empty")');
  check(
    'Home review Retry recovers without replacing catalogue content',
    await evaluate(`document.querySelectorAll('.f1-service').length > 0`),
  );
  await open(detailPath);
  await wait('document.querySelector(".public-booking-reviews .async-empty")');

  const saved = (
    await http('/api/bookings/GS-1022/review', {
      method: 'POST',
      token: an.token,
      body: { rating: 4, text: reviewText },
    })
  ).review;
  await evaluate(`document.querySelector('.f1-back').click()`);
  await wait(`document.getElementById(${JSON.stringify(`goi-${pkg.packageId}`)})`);
  await evaluate(
    `document.getElementById(${JSON.stringify(`goi-${pkg.packageId}`)}).querySelector('a').click()`,
  );
  await wait('document.querySelector(".public-booking-reviews blockquote")');
  check(
    'SPA revisit fetches the newly submitted review without a full page reload',
    await evaluate(
      `document.querySelector('.public-booking-reviews blockquote').textContent.includes(${JSON.stringify(saved.text)})`,
    ),
  );
  await rpc('Page.reload');
  await wait('document.querySelector(".public-booking-reviews blockquote")');
  check(
    'A newly submitted real review appears after rereading the page',
    await evaluate(
      `document.querySelector('.public-booking-reviews blockquote').textContent.includes(${JSON.stringify(saved.text)})`,
    ),
  );
  check(
    'Review HTML-like text is escaped, never executed',
    await evaluate(
      `!window.__reviewExecuted && !document.querySelector('.public-booking-reviews blockquote img')`,
    ),
  );

  for (const width of [360, 768, 1280]) {
    for (const [name, path, selector] of [
      ['detail', detailPath, '.public-booking-reviews'],
      ['services', '/goi', `#${pkg.serviceId} .public-booking-reviews`],
      ['home', '/', '.f1-reviews'],
    ]) {
      await open(path, width);
      await wait(
        `document.querySelector(${JSON.stringify(selector)})?.querySelector('blockquote')`,
      );
      const state = await evaluate(`(() => {
        const scope = document.querySelector(${JSON.stringify(selector)});
        return { text: scope.textContent, quotes: scope.querySelectorAll('blockquote').length,
          date: scope.querySelector('time')?.getAttribute('datetime'),
          score: scope.querySelector('[role=img]')?.getAttribute('aria-label'),
          executed: Boolean(window.__reviewExecuted), hasMarkup: Boolean(scope.querySelector('blockquote img')),
          overflow: document.documentElement.scrollWidth > innerWidth };
      })()`);
      check(
        `${width} ${name}: real name, rating, date and text are displayed`,
        state.text.includes(saved.authorName) &&
          state.text.includes(saved.text) &&
          state.date === saved.createdAt &&
          state.score === '4 trên 5 sao',
      );
      check(
        `${width} ${name}: no seed quotes, private booking data or executable markup`,
        state.quotes === 1 &&
          !state.text.includes('GS-1022') &&
          !state.text.includes('an@gradstudio.test') &&
          !state.executed &&
          !state.hasMarkup,
      );
      check(`${width} ${name}: no horizontal overflow`, !state.overflow);
      if (name === 'services') {
        check(
          `${width}: other services do not show this review`,
          await evaluate(
            `document.getElementById(${JSON.stringify(other.serviceId)}).querySelector('.public-booking-reviews .async-empty') !== null`,
          ),
        );
      }
      await capture(`${name}-${width}`, selector);
    }
  }

  await open(`/goi/${encodeURIComponent(other.packageId)}`);
  await wait('document.querySelector(".public-booking-reviews .async-empty")');
  check(
    'Another package service has an independent empty state',
    await evaluate(
      `document.querySelector('.public-booking-reviews').querySelectorAll('blockquote').length === 0`,
    ),
  );
  check(
    'All guest review reads use service IDs from the API and no Authorization',
    requests.length > 0 &&
      requests.every(
        (r) =>
          catalogue.services.some((s) => s.serviceId === r.serviceId) &&
          !r.authorised &&
          r.method === 'GET',
      ),
  );
  check('No JavaScript runtime exceptions', failures.length === 0, failures);
} catch (error) {
  failures.push(error.message);
  console.error(error.message);
  process.exitCode = 1;
} finally {
  writeFileSync(
    join(out, 'browser-results.json'),
    JSON.stringify(
      {
        base,
        api,
        results,
        failures,
        requests,
        note: 'Real public reads and real review submission use only the isolated QA API/database. GET error/holding is injected only in this browser. No request is made to the human demo on port 5187/3017.',
      },
      null,
      2,
    ) + '\n',
  );
  try {
    await rpc('Browser.close');
  } catch {
    /* Chrome may close before acknowledgement */
  }
  socket?.close();
  chrome.kill();
  await sleep(1000);
  if (
    dirname(resolve(profile)) === resolve(tmpdir()) &&
    profile.startsWith(join(tmpdir(), 'gradstudio-public-reviews-'))
  ) {
    try {
      rmSync(profile, { recursive: true, force: true, maxRetries: 3, retryDelay: 200 });
    } catch {
      console.warn('QA Chrome profile remains in the OS temp directory.');
    }
  }
}
