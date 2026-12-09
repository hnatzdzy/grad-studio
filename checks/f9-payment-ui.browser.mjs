// F9 payment UI browser checks (K11 /chon-anh/:code): the provider dialog, the PO 37 409, the
// pending-attempt resume, the booking load with Thử lại, stale answers, widths and 200 % text.
// The acceptance mode adds K12 /nhan-anh/:code, preview load/decode after scrolling, the
// accessibility tree, keyboard use and the rendered HTML for the W3C checker.
//
// Node built-ins only: headless Chrome is driven over the DevTools protocol (global WebSocket),
// the built client is served by the repo's own `vite preview`. No package, no test runner.
//
//   node checks/f9-payment-ui.browser.mjs --build <abs dir of a vite build> [options]
//
// Options (or the env variable in brackets):
//   --mode simulated|express  simulated (default): every /api request is answered inside the
//                             browser from contract-shaped fixtures. NOT the Express server.
//                             express: /api goes through vite preview's proxy to the Express
//                             server already listening on localhost:3001 (vite.config.js); the
//                             caller prepares the database (see checks/f9-payment-ui-acceptance-
//                             20261209.md). Linh signs in through POST /api/auth/login.
//                             acceptance: Express as above, plus K12, previews, the AX tree,
//                             keyboard and rendered HTML (checks/f9-browser-acceptance-
//                             20261209.md). /api is Express except the requests a check names
//                             as injected by the harness (a held or a 500 answer).
//   --phase unpaid|paid-link|final-link  acceptance only: the database state the setup script
//                             made (final-link: setup stage paid-edited, then the harness stores
//                             the link through PUT /api/admin/bookings/GS-1020/final-link as Thảo)
//                             (f9-payment-ui.express-setup.mjs <dir> [paid-link])
//   --vnu <jar> --java <exe>  acceptance only: run the Nu HTML Checker on the rendered HTML
//   --client <dir>            the client folder (default: ../client next to this file)
//   --out <dir>               screenshots and results.json (default: checks/f9-payment-ui/<mode>)
//   --port <n>                vite preview port (default 5199)        [F9_PREVIEW_PORT]
//   --cdp-port <n>            Chrome DevTools port (default 9333)     [F9_CDP_PORT]
//   --chrome <path>           Chrome or Edge executable               [CHROME_PATH]
//
// In both modes every request to a host other than the preview (the VNPay and ZaloPay sandbox
// hosts included) is answered with a blank "blocked" page and logged: no gateway is reached.
// The ports must be free; the script never stops a process it did not start, and removes only
// the Chrome profile folder it created.
/* global process, Buffer, URL, console, fetch, WebSocket -- Node 22 globals; eslint.config.js gives Node globals only to root, mock and server files. */
import { spawn, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { dirname, isAbsolute, join, resolve } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const here = dirname(fileURLToPath(import.meta.url));
const { values: args } = parseArgs({
  options: {
    mode: { type: 'string', default: 'simulated' },
    build: { type: 'string' },
    client: { type: 'string', default: join(here, '..', 'client') },
    out: { type: 'string' },
    port: { type: 'string', default: process.env.F9_PREVIEW_PORT ?? '5199' },
    'cdp-port': { type: 'string', default: process.env.F9_CDP_PORT ?? '9333' },
    chrome: { type: 'string', default: process.env.CHROME_PATH },
    phase: { type: 'string', default: 'unpaid' },
    vnu: { type: 'string' },
    java: { type: 'string', default: 'java' },
  },
});
const MODE = args.mode;
if (!['simulated', 'express', 'acceptance'].includes(MODE))
  throw new Error('--mode is simulated, express or acceptance');
const PHASE = args.phase;
if (!['unpaid', 'paid-link', 'final-link'].includes(PHASE))
  throw new Error('--phase is unpaid, paid-link or final-link');
if (!args.build || !isAbsolute(args.build) || !existsSync(join(args.build, 'index.html')))
  throw new Error('--build must be the absolute folder of a vite build (index.html inside)');
const OUT = resolve(
  args.out ?? join(here, 'f9-payment-ui', MODE === 'acceptance' ? `acceptance-${PHASE}` : MODE),
);
const PORT = Number(args.port);
const CDP_PORT = Number(args['cdp-port']);
const BASE = `http://127.0.0.1:${PORT}`;
const CHROME =
  args.chrome ??
  [
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  ].find((p) => existsSync(p));
if (!CHROME) throw new Error('No Chrome found: pass --chrome or CHROME_PATH');

const results = [];
function check(name, ok, extra = '') {
  results.push({ name, ok: Boolean(ok), extra: String(extra).slice(0, 400) });
  console.info(
    `${ok ? 'PASS' : 'FAIL'} ${name}${extra ? ` — ${String(extra).slice(0, 300)}` : ''}`,
  );
}

function portFree(port) {
  return new Promise((done) => {
    const s = createServer();
    s.once('error', () => done(false));
    s.listen(port, '127.0.0.1', () => s.close(() => done(true)));
  });
}

// ---------- fixtures for the simulated mode (contract shapes, not studio data) ----------
const PNG =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
const ids = Array.from({ length: 12 }, (_, i) => `ph-GS-1020-${String(i + 1).padStart(3, '0')}`);
const SAVED_NOTE = 'Làm sáng da giúp em';
const live = (id) => ({
  id,
  bookingCode: 'GS-1020',
  type: 'remaining',
  amount: 483000,
  status: 'Chờ thanh toán',
  createdAt: '2026-10-23T14:00:00+07:00',
  expiresAt: '2026-10-23T14:15:00+07:00',
  settledAt: null,
});
const gallery = (over = {}) => ({
  bookingCode: 'GS-1020',
  bookingStatus: 'Đã đặt lịch',
  packageId: 'pkg-chan-dung-cv',
  package: 'Chân dung CV',
  photoLimit: 10,
  previews: ids.map((photoId, i) => ({
    photoId,
    bookingCode: 'GS-1020',
    url: `/api/previews/${photoId}`,
    alt: `Ảnh xem trước ${i + 1}`,
    uploadedAt: '2026-10-18T10:00:00+07:00',
  })),
  selection: {
    photoIds: ids.slice(0, 3),
    savedAt: '2026-10-20T10:00:00+07:00',
    locked: false,
    notes: { [ids[0]]: SAVED_NOTE },
  },
  shootStatus: 'Hoàn thành',
  editStatus: 'Chưa bắt đầu',
  remaining: 483000,
  remainingPayments: [],
  canPayRemaining: true,
  payRemainingNotice: null,
  finalFileUrl: null,
  canReceive: false,
  receiveNotice: 'Bạn cần thanh toán 70% trước khi nhận ảnh.',
  ...over,
});
const booking = (code) => {
  const old = code === 'GS-1020';
  return {
    code,
    conversationId: old ? 'conv-linh-1020' : 'conv-linh-1024',
    customerId: 'u-linh',
    status: old ? 'Đã đặt lịch' : 'Chờ cọc 30%',
    packageId: old ? 'pkg-chan-dung-cv' : 'pkg-tot-nghiep-premium',
    package: old ? 'Chân dung CV' : 'Gói Tốt nghiệp Premium',
    shootType: old ? 'Chân dung CV' : 'Tốt nghiệp cá nhân',
    price: old ? 690000 : 1800000,
    deposit: old ? 207000 : 540000,
    remaining: old ? 483000 : 1260000,
    editedPhotos: old ? 10 : 30,
    items: [
      {
        label: 'Chụp ảnh',
        resources: ['staff:tuan'],
        start: old ? '2026-10-17T09:00:00+07:00' : '2026-10-24T14:00:00+07:00',
        end: old ? '2026-10-17T11:00:00+07:00' : '2026-10-24T16:00:00+07:00',
      },
    ],
    extras: [],
    payments: [],
    finalFileUrl: null,
    progress: { canPayRemaining: old },
  };
};
const PO37 = (paymentId = 'pay-7') => ({
  status: 409,
  body: {
    error: {
      code: 'INVALID_STATUS',
      message: 'Bạn đang có một giao dịch chờ thanh toán đến 14:15.',
      details: { paymentId, expiresAt: '2026-10-23T14:15:00+07:00' },
    },
  },
});

// ---------- CDP ----------
let ws;
let seq = 0;
const waiting = new Map();
const pages = new Map(); // sessionId -> page
function rpc(method, params = {}, sessionId) {
  const id = ++seq;
  ws.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) }));
  return new Promise((resolve, reject) => waiting.set(id, { resolve, reject, method }));
}

let scenario = {};
const log = [];
const exceptions = [];
const holds = new Map();
function hold(name) {
  let release;
  const promise = new Promise((r) => (release = r));
  holds.set(name, { promise, release });
  return promise;
}
const release = (name) => holds.get(name)?.release();

function simulated(method, path, body) {
  const key = `${method} ${path}`;
  if (key === 'GET /api/auth/me')
    return {
      status: 200,
      body: { user: { id: 'u-linh', name: 'Nguyễn Thùy Linh', role: 'customer' } },
    };
  if (key.startsWith('GET /api/previews/')) return { status: 200, type: 'image/png', png: true };
  if (key === 'GET /api/bookings/GS-1020/gallery')
    return { status: 200, body: { gallery: gallery() } };
  if (key === 'GET /api/bookings/GS-1024/gallery')
    return {
      status: 200,
      body: {
        gallery: gallery({
          bookingCode: 'GS-1024',
          bookingStatus: 'Chờ cọc 30%',
          previews: [],
          selection: { photoIds: [], savedAt: null, locked: false },
          canPayRemaining: false,
          payRemainingNotice: 'Booking chưa được xác nhận.',
          remaining: 1260000,
        }),
      },
    };
  if (key === 'PUT /api/bookings/GS-1020/selection') {
    const sent = JSON.parse(body || '{}');
    return {
      status: 200,
      body: {
        gallery: gallery({
          selection: {
            photoIds: sent.photoIds,
            savedAt: '2026-10-23T14:05:00+07:00',
            locked: false,
            notes: sent.notes ?? {},
          },
          remainingPayments: scenario.livePayment ? [live(scenario.livePayment)] : [],
        }),
      },
    };
  }
  const b = /^GET \/api\/bookings\/(GS-\d+)$/.exec(key);
  if (b) return { status: 200, body: { booking: booking(b[1]) } };
  if (key === 'GET /api/bookings') return { status: 200, body: { bookings: [booking('GS-1020')] } };
  if (key === 'GET /api/reminders') return { status: 200, body: { reminders: [] } };
  if (key === 'GET /api/payments/providers')
    return {
      status: 200,
      body: {
        providers: [
          { id: 'vnpay', available: true },
          { id: 'zalopay', available: true },
        ],
      },
    };
  const p = /^GET \/api\/payments\/(pay-\d+)$/.exec(key);
  if (p)
    return {
      status: 200,
      body: {
        payment: live(p[1]),
        booking: { code: 'GS-1020', status: 'Đã đặt lịch' },
        provider: 'vnpay',
        redirectUrl: 'https://sandbox.vnpayment.vn/paymentv2/vpcpay.html?harness=1',
      },
    };
  return { status: 404, body: { error: { code: 'NOT_FOUND', message: `harness: ${key}` } } };
}

async function onPaused(sessionId, { requestId, request }) {
  const url = new URL(request.url);
  if (url.host !== `127.0.0.1:${PORT}`) {
    log.push(`EXTERNAL ${url.host}${url.pathname}`);
    return rpc(
      'Fetch.fulfillRequest',
      {
        requestId,
        responseCode: 200,
        responseHeaders: [{ name: 'Content-Type', value: 'text/html' }],
        body: Buffer.from('<!doctype html><title>blocked by harness</title>').toString('base64'),
      },
      sessionId,
    ).catch(() => {});
  }
  if (!url.pathname.startsWith('/api/'))
    return rpc('Fetch.continueRequest', { requestId }, sessionId).catch(() => {});
  const key = `${request.method} ${url.pathname}`;
  log.push(key);
  if (MODE === 'express')
    return rpc('Fetch.continueRequest', { requestId }, sessionId).catch(() => {});
  if (MODE === 'acceptance') {
    // Express, unless a check injects an answer: a function may hold the request, then return
    // null to let Express answer it, or return its own answer (logged as INJECTED).
    const custom = scenario[key];
    const r = custom ? await (typeof custom === 'function' ? custom(request) : custom) : null;
    if (!r) return rpc('Fetch.continueRequest', { requestId }, sessionId).catch(() => {});
    log.push(`INJECTED ${r.status} ${key}`);
    return rpc(
      'Fetch.fulfillRequest',
      {
        requestId,
        responseCode: r.status,
        responseHeaders: [{ name: 'Content-Type', value: 'application/json; charset=utf-8' }],
        body: Buffer.from(JSON.stringify(r.body ?? {})).toString('base64'),
      },
      sessionId,
    ).catch(() => {});
  }
  let r;
  try {
    const custom = scenario[key];
    r = custom ? await (typeof custom === 'function' ? custom(request) : custom) : null;
    r ??= simulated(request.method, url.pathname, request.postData);
  } catch (e) {
    r = { status: 500, body: { error: { code: 'INTERNAL', message: String(e) } } };
  }
  return rpc(
    'Fetch.fulfillRequest',
    {
      requestId,
      responseCode: r.status,
      responseHeaders: [
        { name: 'Content-Type', value: r.type ?? 'application/json; charset=utf-8' },
      ],
      body: r.png ? PNG : Buffer.from(JSON.stringify(r.body ?? {})).toString('base64'),
    },
    sessionId,
  ).catch(() => {});
}

async function newPage(token) {
  const { targetId } = await rpc('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await rpc('Target.attachToTarget', { targetId, flatten: true });
  const page = {
    sessionId,
    send: (m, p) => rpc(m, p, sessionId),
    async eval(expression) {
      const r = await rpc(
        'Runtime.evaluate',
        { expression, awaitPromise: true, returnByValue: true },
        sessionId,
      );
      if (r.exceptionDetails)
        throw new Error(`${expression.slice(0, 120)}: ${r.exceptionDetails.text}`);
      return r.result.value;
    },
    async waitFor(expression, ms = 8000) {
      const end = Date.now() + ms;
      while (Date.now() < end) {
        if (await page.eval(`Boolean(${expression})`)) return true;
        await sleep(50);
      }
      return false;
    },
    async open(route, { width = 1280, height = 900, fontPx = 16 } = {}) {
      // Acceptance uses two tabs; a background tab does not render, so IntersectionObserver
      // never reports a frame near the screen. The tab in use is brought to the front.
      if (MODE === 'acceptance') await page.send('Page.bringToFront');
      await page.send('Emulation.setDeviceMetricsOverride', {
        width,
        height,
        deviceScaleFactor: 1,
        mobile: false,
      });
      // The browser's text size (Chrome's default font size), as a user enlarging text does.
      await page.send('Page.setFontSizes', {
        fontSizes: { standard: fontPx, fixed: Math.round(fontPx * 0.8125) },
      });
      await page.send('Page.navigate', { url: `${BASE}${route}` });
      await sleep(300);
    },
    async key(k, { shift = false } = {}) {
      const code = { Escape: 27, Tab: 9, Enter: 13, ' ': 32, ArrowLeft: 37, ArrowRight: 39 }[k];
      const text = { Enter: '\r', ' ': ' ' }[k];
      for (const type of ['keyDown', 'keyUp'])
        await page.send('Input.dispatchKeyEvent', {
          type: type === 'keyDown' && text ? 'keyDown' : type,
          key: k,
          code: k === ' ' ? 'Space' : k,
          windowsVirtualKeyCode: code,
          modifiers: shift ? 8 : 0,
          ...(type === 'keyDown' && text ? { text } : {}),
        });
    },
    async shot(name) {
      const { data } = await page.send('Page.captureScreenshot', { format: 'png' });
      writeFileSync(join(OUT, `${name}.png`), Buffer.from(data, 'base64'));
    },
  };
  pages.set(sessionId, page);
  await page.send('Page.enable');
  await page.send('Runtime.enable');
  await page.send('Fetch.enable', { patterns: [{ urlPattern: '*' }] });
  await page.send('Page.addScriptToEvaluateOnNewDocument', {
    source: `localStorage.setItem('gradstudio.token', ${JSON.stringify(token)});`,
  });
  return page;
}

// ---------- page helpers ----------
const count = (k) => log.filter((x) => x === k).length;
const since = (mark, k) => log.slice(mark).filter((x) => x === k).length;
const READY = `document.querySelector('.cu-g-aside')`;
const visible = (sel) =>
  `[...document.querySelectorAll('${sel}')].find(e => e.getClientRects().length > 0)`;
const PAY = `[...document.querySelectorAll('[data-pay-button]')].find(b => b.getClientRects().length > 0)`;
const DIALOG = `document.querySelector('dialog.f7-provider-dialog')`;
const DIALOG_OPEN = `${DIALOG}?.open`;
const ALERTS = `[...document.querySelectorAll('.cu-g-messages')].filter(e => e.getClientRects().length).map(e => e.innerText).join(' ')`;
// The count shown in the aside, the "Chưa lưu" mark, and the note textarea of each photo.
const DRAFT = `({
  count: [...document.querySelectorAll('.cu-g-filter-count')].map(e => e.textContent)[1],
  dirty: Boolean(document.querySelector('.cu-g-dirty')),
  notes: Object.fromEntries([...document.querySelectorAll('.cu-g-main textarea')].map(t => [t.id || t.name || t.getAttribute('aria-label') || t.previousElementSibling?.textContent, t.value]))
})`;
// Ticks a photo by its checkbox, as a click would.
const tick = (n) =>
  `document.querySelector('input[data-photo-id="ph-GS-1020-${String(n).padStart(3, '0')}"]').click()`;
// Types into the first note field through React's value setter.
const typeNote = (text) => `(() => {
  const t = document.querySelector('.cu-g-main textarea');
  Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set.call(t, ${JSON.stringify(text)});
  t.dispatchEvent(new Event('input', { bubbles: true }));
  return t.value;
})()`;
const overflow = `(() => {
  const cw = document.documentElement.clientWidth;
  return { cw, over: document.documentElement.scrollWidth - cw,
    wide: [...document.querySelectorAll('body *')].filter(e => e.getClientRects().length && e.getBoundingClientRect().right > cw + 0.5).slice(0, 3).map(e => e.className + ':' + Math.round(e.getBoundingClientRect().right)) };
})()`;
const targets = `(() => {
  const vis = (e) => e.getClientRects().length > 0;
  const list = [...document.querySelectorAll('[data-pay-button], .cu-g-alert-link, .cu-g-alert .cu-button, .cu-g-actions a.cu-button, .cu-g-bar a.cu-button')].filter(vis);
  return list.map(e => Math.round(e.getBoundingClientRect().height));
})()`;

async function openPay(page) {
  await page.waitFor(`${PAY} && !${PAY}.disabled`);
  await page.eval(`${PAY}.focus(); ${PAY}.click()`);
  return page.waitFor(DIALOG_OPEN);
}
const chooseVnpay = (page, twice = false) =>
  page.eval(
    `(() => { const b = [...document.querySelectorAll('.f7-provider-option')].find(o => o.textContent.includes('VNPay')); b.click(); ${twice ? 'b.click();' : ''} })()`,
  );

// ---------- simulated scenarios ----------
async function runSimulated(page) {
  const base = async (width = 1280) => {
    await page.open('/chon-anh/GS-1020', { width });
    return page.waitFor(READY);
  };

  // Dialog, cancel, ESC, focus.
  scenario = {};
  check('direct route renders the gallery', await base());
  check('one booking GET on load', count('GET /api/bookings/GS-1020') === 1);
  check('pay enabled once the booking is loaded', await page.waitFor(`${PAY} && !${PAY}.disabled`));
  check('dialog opens', await openPay(page));
  const summary = await page.eval(`${DIALOG}.querySelector('.f7-provider-summary').innerText`);
  check(
    'dialog shows the GET booking data',
    /GS-1020/.test(summary) && /Chân dung CV/.test(summary) && /483\.000/.test(summary),
    summary.replace(/\n+/g, ' | '),
  );
  check('focus inside the dialog', await page.eval(`${DIALOG}.contains(document.activeElement)`));
  for (let i = 0; i < 6; i++) await page.key('Tab');
  check(
    'Tab stays inside the dialog',
    await page.eval(`${DIALOG}.contains(document.activeElement)`),
  );
  await page.key('Escape');
  check('ESC closes the dialog', await page.waitFor(`!${DIALOG}`));
  check('ESC sends no POST', count('POST /api/payments') === 0);
  check('focus returns to the pay button', await page.eval(`document.activeElement === ${PAY}`));
  await openPay(page);
  await page.eval(`${DIALOG}.querySelector('.f7-provider-close').click()`);
  check(
    'the close button sends no POST',
    (await page.waitFor(`!${DIALOG}`)) && count('POST /api/payments') === 0,
  );

  // Double click, one POST, a PO 37 409 with the saved draft.
  const saved = await page.eval(DRAFT);
  scenario = { 'POST /api/payments': async () => (await sleep(400), PO37()) };
  await openPay(page);
  await chooseVnpay(page, true);
  check(
    '409 message shown as sent',
    await page.waitFor(`${ALERTS}.includes('Bạn đang có một giao dịch chờ thanh toán đến 14:15.')`),
  );
  check('a double click sends one POST', count('POST /api/payments') === 1);
  check(
    'stays on /chon-anh after the 409',
    (await page.eval('location.pathname')) === '/chon-anh/GS-1020',
  );
  check(
    'resume link to /thanh-toan-thu/pay-7',
    await page.eval(
      `[...document.querySelectorAll('a.cu-g-alert-link')].some(a => a.getAttribute('href') === '/thanh-toan-thu/pay-7')`,
    ),
  );
  check(
    'saved draft kept after the 409',
    JSON.stringify(await page.eval(DRAFT)) === JSON.stringify(saved),
  );
  await sleep(500);
  check('no retry POST', count('POST /api/payments') === 1);

  // Unsaved edits made while the POST is out survive the 409.
  scenario = {
    'POST /api/payments': async () => {
      await hold('post-edit');
      return PO37();
    },
  };
  await base();
  await openPay(page);
  await chooseVnpay(page);
  await page.waitFor(`!${DIALOG}`);
  await page.eval(tick(4));
  const typed = await page.eval(typeNote('Ghi chú chưa lưu: xóa phông nền'));
  await page.waitFor(`document.querySelector('.cu-g-dirty')`);
  const edited = await page.eval(DRAFT);
  release('post-edit');
  await page.waitFor(`${ALERTS}.includes('14:15')`);
  const afterEdit = await page.eval(DRAFT);
  check(
    'unsaved tick and note made during the POST survive the 409',
    typed === 'Ghi chú chưa lưu: xóa phông nền' &&
      edited.count === '4' &&
      JSON.stringify(afterEdit) === JSON.stringify(edited) &&
      Object.values(afterEdit.notes).includes('Ghi chú chưa lưu: xóa phông nền') &&
      afterEdit.dirty,
    JSON.stringify(afterEdit),
  );
  check('no save request was sent for them', count('PUT /api/bookings/GS-1020/selection') === 0);

  // 409 with invalid details: the message only.
  scenario = {
    'POST /api/payments': {
      status: 409,
      body: {
        error: {
          code: 'INVALID_STATUS',
          message: 'Chưa thể thanh toán 70%.',
          details: { paymentId: 'abc', expiresAt: 'x' },
        },
      },
    },
  };
  await base();
  await openPay(page);
  await chooseVnpay(page);
  await page.waitFor(`${ALERTS}.includes('Chưa thể thanh toán 70%.')`);
  check(
    'invalid details: message without a link',
    !(await page.eval(`Boolean(document.querySelector('a.cu-g-alert-link'))`)),
  );

  // A live attempt: resume link, no POST button, dirty draft blocks resume but saves.
  scenario = {
    livePayment: 'pay-5',
    'GET /api/bookings/GS-1020/gallery': {
      status: 200,
      body: { gallery: gallery({ remainingPayments: [live('pay-5')] }) },
    },
  };
  for (const width of [360, 1280]) {
    await base(width);
    const box = width >= 1280 ? '.cu-g-aside' : '.cu-g-bar';
    check(
      `${width}: live attempt shows Tiếp tục thanh toán`,
      await page.waitFor(
        `[...document.querySelectorAll('${box} a')].some(a => a.getAttribute('href') === '/thanh-toan-thu/pay-5' && a.textContent.includes('Tiếp tục thanh toán'))`,
      ),
    );
    check(
      `${width}: no Thanh toán 70% button while live`,
      !(await page.eval(`Boolean(document.querySelector('[data-pay-button]'))`)),
    );
  }
  const mark = log.length;
  await page.eval(tick(5));
  await page.waitFor(`document.querySelector('.cu-g-dirty')`);
  check(
    'live + unsaved: resume is disabled with its reason',
    await page.eval(
      `!document.querySelector('.cu-g-aside a[href="/thanh-toan-thu/pay-5"]') && [...document.querySelectorAll('.cu-g-aside button')].some(b => b.textContent === 'Tiếp tục thanh toán' && b.disabled) && document.querySelector('.cu-g-aside').innerText.includes('Lưu lựa chọn trước khi tiếp tục thanh toán 70%.')`,
    ),
  );
  await page.eval(
    `[...document.querySelectorAll('.cu-g-aside button')].find(b => b.textContent === 'Lưu lựa chọn').click()`,
  );
  check(
    'live + unsaved: the save goes through',
    await page.waitFor(`document.querySelector('.cu-g-aside a[href="/thanh-toan-thu/pay-5"]')`),
  );
  check(
    'live: the save sent one PUT and no POST',
    since(mark, 'PUT /api/bookings/GS-1020/selection') === 1 &&
      since(mark, 'POST /api/payments') === 0,
  );
  await page.eval(`document.querySelector('.cu-g-aside a[href="/thanh-toan-thu/pay-5"]').click()`);
  check(
    'resume opens the payment page',
    await page.waitFor(`location.pathname === '/thanh-toan-thu/pay-5'`),
  );
  await sleep(400);
  check(
    'resume: GET payment, no POST, no gateway',
    since(mark, 'GET /api/payments/pay-5') >= 1 &&
      since(mark, 'POST /api/payments') === 0 &&
      !log.slice(mark).some((x) => x.startsWith('EXTERNAL')),
  );

  // Booking load: loading, error with unsaved edits, Thử lại twice.
  let calls = 0;
  scenario = {
    'GET /api/bookings/GS-1020': async () => {
      calls += 1;
      if (calls === 1)
        return {
          status: 500,
          body: { error: { code: 'INTERNAL', message: 'Có lỗi xảy ra, vui lòng thử lại.' } },
        };
      await sleep(700);
      return null;
    },
  };
  await base();
  check(
    'booking error: alert with Thử lại',
    await page.waitFor(
      `[...document.querySelectorAll('.cu-g-aside button')].some(b => b.textContent === 'Thử lại')`,
    ),
  );
  check(
    'booking error: pay disabled with its reason',
    await page.eval(
      `${PAY}.disabled && document.querySelector('.cu-g-aside').innerText.includes('Chưa tải được thông tin booking để mở thanh toán.')`,
    ),
  );
  await page.eval(tick(6));
  await page.eval(typeNote('Ghi chú khi booking lỗi'));
  await page.waitFor(`document.querySelector('.cu-g-dirty')`);
  const dirtyBefore = await page.eval(DRAFT);
  await page.eval(
    `(() => { const r = [...document.querySelectorAll('.cu-g-aside button')].find(b => b.textContent === 'Thử lại'); r.click(); r.click(); })()`,
  );
  // With an unsaved draft the pay reason is the save; the booking alert goes while loading.
  check(
    'Thử lại: the alert goes while the request is out',
    await page.waitFor(
      `![...document.querySelectorAll('.cu-g-aside button')].some(b => b.textContent === 'Thử lại')`,
      500,
    ),
  );
  await sleep(1000);
  check('double Thử lại sends one request', calls === 2, `booking GETs ${calls}`);
  check(
    'Thử lại keeps the unsaved tick and note',
    JSON.stringify(await page.eval(DRAFT)) === JSON.stringify(dirtyBefore),
    JSON.stringify(dirtyBefore),
  );
  check(
    'the booking failure never reloaded the gallery',
    count('GET /api/bookings/GS-1020/gallery') >= 1 &&
      (await page.eval(`!document.querySelector('[role=status].cu-g-skeleton')`)),
  );
  calls = 1;
  scenario['GET /api/bookings/GS-1020'] = async () => (await sleep(900), null);
  await base();
  check(
    'booking loading: pay disabled with Đang tải thông tin booking…',
    await page.waitFor(
      `${PAY}?.disabled && document.querySelector('.cu-g-aside').innerText.includes('Đang tải thông tin booking…')`,
      800,
    ),
  );
  check(
    'booking loading: enabled after the answer',
    await page.waitFor(`${PAY} && !${PAY}.disabled`),
  );

  // Stale answers.
  scenario = {
    'POST /api/payments': async () => {
      await hold('stale-post');
      return {
        status: 201,
        body: {
          payment: live('pay-8'),
          redirectUrl: 'https://sandbox.vnpayment.vn/paymentv2/vpcpay.html?stale=1',
        },
      };
    },
  };
  await base();
  await openPay(page);
  await chooseVnpay(page);
  await sleep(200);
  await page.eval(`document.querySelector('.cu-back').click()`);
  await page.waitFor(`location.pathname === '/lich-chup/GS-1020'`);
  let m2 = log.length;
  release('stale-post');
  await sleep(800);
  check(
    'stale 201 after leaving: no gateway navigation',
    (await page.eval('location.pathname')) === '/lich-chup/GS-1020' &&
      !log.slice(m2).some((x) => x.startsWith('EXTERNAL')),
  );
  scenario = { 'GET /api/bookings/GS-1020': async () => (await hold('stale-book'), null) };
  await base();
  await page.eval(
    `history.pushState({}, '', '/chon-anh/GS-1024'); dispatchEvent(new PopStateEvent('popstate'))`,
  );
  await page.waitFor(`location.pathname === '/chon-anh/GS-1024'`);
  release('stale-book');
  await sleep(600);
  check(
    'stale booking answer not shown on GS-1024',
    !/GS-1020/.test(await page.eval(`document.querySelector('.cu-g')?.innerText ?? ''`)),
  );
  scenario = { 'POST /api/payments': async () => (await hold('stale-signout'), PO37()) };
  await base();
  await openPay(page);
  await chooseVnpay(page);
  await sleep(200);
  const signedOut = await page.eval(
    `(() => { const b = [...document.querySelectorAll('button, a')].find(e => e.textContent.trim() === 'Đăng xuất' && e.getClientRects().length); if (!b) return false; b.click(); return true; })()`,
  );
  await sleep(500);
  const where = await page.eval('location.pathname');
  release('stale-signout');
  await sleep(600);
  check(
    'sign-out during the POST: the answer is dropped',
    signedOut &&
      (await page.eval('location.pathname')) === where &&
      !(await page.eval(`document.body.innerText.includes('14:15')`)),
    `${signedOut} ${where}`,
  );
  // Sign back in for the next steps (the token script runs on each navigation).

  // F7 default (K8) still navigates on the PO 37 409.
  scenario = { 'POST /api/payments': PO37('pay-9') };
  await page.open('/lich-chup/GS-1024');
  const deposit = `[...document.querySelectorAll('button')].find(b => b.textContent.startsWith('Thanh toán cọc 30%'))`;
  await page.waitFor(deposit);
  await page.eval(`${deposit}.click()`);
  await page.waitFor(DIALOG_OPEN);
  await chooseVnpay(page);
  check(
    'F7 default (K8): the 409 navigates to /thanh-toan-thu/pay-9',
    await page.waitFor(`location.pathname === '/thanh-toan-thu/pay-9'`),
  );
}

// ---------- layout (both modes) ----------
async function runLayout(page, prefix, setup) {
  const widths = [360, 767, 768, 769, 1279, 1280];
  for (const fontPx of [16, 32]) {
    for (const width of widths) {
      const label = `${prefix}${width}px${fontPx === 32 ? ' text 200%' : ''}`;
      await page.open('/chon-anh/GS-1020', { width, fontPx });
      await page.waitFor(READY);
      await page.waitFor(`!document.querySelector('[role=status].cu-g-skeleton')`);
      await sleep(400);
      const o = await page.eval(overflow);
      check(`${label}: no horizontal overflow`, o.over <= 0, JSON.stringify(o));
      const pay = await page.eval(targets);
      check(
        `${label}: visible actions ≥ 44 px`,
        pay.length > 0 && pay.every((h) => h >= 44),
        JSON.stringify(pay),
      );
      const barOk = await page.eval(
        `(() => { const b = document.querySelector('.cu-g-bar'); if (!b || !b.getClientRects().length) return ${width >= 1280}; const r = b.getBoundingClientRect(); return r.left >= -0.5 && r.right <= document.documentElement.clientWidth + 0.5; })()`,
      );
      check(
        `${label}: the bar stays inside the page${width >= 1280 ? ' (hidden from 80rem)' : ''}`,
        barOk,
      );
      if (!setup) continue;
      await setup(page, { width, fontPx, label });
    }
  }
}

async function dialogAndConflict(page, { width, fontPx, label }) {
  if (!(await page.waitFor(`${PAY} && !${PAY}.disabled`, 3000)))
    return check(`${label}: pay enabled`, false);
  await openPay(page);
  const d = await page.eval(
    `(() => { const r = ${DIALOG}.getBoundingClientRect(); const t = [...${DIALOG}.querySelectorAll('.f7-provider-option, .f7-provider-close')].map(e => Math.round(e.getBoundingClientRect().height)); return { left: Math.round(r.left), right: Math.round(r.right), vw: innerWidth, t, over: document.documentElement.scrollWidth - document.documentElement.clientWidth }; })()`,
  );
  check(
    `${label}: dialog inside the viewport, targets ≥ 44 px`,
    d.left >= 0 && d.right <= d.vw && d.t.every((h) => h >= 44),
    JSON.stringify(d),
  );
  if (fontPx === 16 && [360, 768, 1280].includes(width)) await page.shot(`dialog-${width}`);
  await page.key('Escape');
  await page.waitFor(`!${DIALOG}`);
  scenario = { 'POST /api/payments': PO37() };
  await openPay(page);
  await chooseVnpay(page);
  await page.waitFor(`${visible('a.cu-g-alert-link')}`);
  const l = await page.eval(
    `(() => { const a = ${visible('a.cu-g-alert-link')}; return { h: Math.round(a.getBoundingClientRect().height), over: document.documentElement.scrollWidth - document.documentElement.clientWidth }; })()`,
  );
  check(`${label}: 409 link ≥ 44 px, no overflow`, l.h >= 44 && l.over <= 0, JSON.stringify(l));
  if ([360, 768, 1280].includes(width))
    await page.shot(`conflict-${width}${fontPx === 32 ? '-text200' : ''}`);
  scenario = {};
}

// ---------- express ----------
async function runExpress(pageA, pageB) {
  // Two tabs of the same session: A opened before the attempt exists (a stale gallery), B starts it.
  check(
    'A: real gallery renders',
    (await pageA.open('/chon-anh/GS-1020'), await pageA.waitFor(READY)),
  );
  check('A: booking GET answered by Express', await pageA.waitFor(`${PAY} && !${PAY}.disabled`));
  const savedA = await pageA.eval(DRAFT);
  await pageB.open('/chon-anh/GS-1020');
  await pageB.waitFor(READY);
  const mark = log.length;
  check('B: dialog opens with the real providers', await openPay(pageB));
  check(
    'B: dialog shows GS-1020 from GET booking',
    /GS-1020/.test(await pageB.eval(`${DIALOG}.innerText`)),
  );
  await chooseVnpay(pageB);
  check(
    'B: the 201 leads to the VNPay sandbox URL, blocked by the harness',
    await (async () => {
      for (let i = 0; i < 100; i++) {
        if (log.slice(mark).some((x) => x.startsWith('EXTERNAL sandbox.vnpayment.vn'))) return true;
        await sleep(50);
      }
      return false;
    })(),
    log.slice(mark).join(', '),
  );
  check('B: one POST', since(mark, 'POST /api/payments') === 1);

  // A still shows the gallery read before B's attempt existed, so it still offers the POST.
  // Express answers it 409 (PO 37). Unsaved edits during a pending POST cannot be held on a real
  // server; that case is in the simulated run.
  const m2 = log.length;
  await openPay(pageA);
  await chooseVnpay(pageA);
  check(
    'A: Express answers 409 PO 37, message shown',
    await pageA.waitFor(`${ALERTS}.includes('Bạn đang có một giao dịch chờ thanh toán đến')`),
    await pageA.eval(ALERTS),
  );
  check(
    'A: stays on /chon-anh, one POST',
    (await pageA.eval('location.pathname')) === '/chon-anh/GS-1020' &&
      since(m2, 'POST /api/payments') === 1,
  );
  const link = await pageA.eval(
    `document.querySelector('a.cu-g-alert-link')?.getAttribute('href') ?? null`,
  );
  check(
    'A: resume link from details.paymentId',
    /^\/thanh-toan-thu\/pay-\d+$/.test(link ?? ''),
    link,
  );
  check(
    'A: the saved choice and note are unchanged after the 409',
    JSON.stringify(await pageA.eval(DRAFT)) === JSON.stringify(savedA),
    JSON.stringify(savedA),
  );
  await pageA.shot('express-conflict-1280');
  // A: an unsaved tick and note after the 409 stay on screen, and saving them is accepted while
  // the attempt is live; the saved gallery then offers the resume instead of the POST.
  await pageA.eval(tick(9));
  await pageA.eval(typeNote('Ghi chú lưu trên Express'));
  check(
    'A: unsaved edits after the 409 stay',
    await pageA.waitFor(`document.querySelector('.cu-g-dirty')`),
  );
  const m4 = log.length;
  await pageA.eval(
    `[...document.querySelectorAll('.cu-g-aside button')].find(b => b.textContent === 'Lưu lựa chọn').click()`,
  );
  check(
    'A: saving while the attempt is live is accepted',
    await pageA.waitFor(`!document.querySelector('.cu-g-dirty')`),
  );
  check(
    'A: the saved answer offers Tiếp tục thanh toán, no POST',
    (await pageA.waitFor(
      `document.querySelector('.cu-g-aside a[href^="/thanh-toan-thu/pay-"]')`,
    )) &&
      since(m4, 'PUT /api/bookings/GS-1020/selection') === 1 &&
      since(m4, 'POST /api/payments') === 0,
  );
  const kept = await pageA.eval(DRAFT);
  check(
    'A: the saved tick and note are on screen',
    kept.count === '4' && Object.values(kept.notes).includes('Ghi chú lưu trên Express'),
    JSON.stringify(kept),
  );

  // B: reload; the live attempt is offered as resume, which only reads it.
  await pageB.open('/chon-anh/GS-1020', { width: 360 });
  await pageB.waitFor(READY);
  check(
    'B: reload shows Tiếp tục thanh toán for the live attempt',
    await pageB.waitFor(
      `[...document.querySelectorAll('a')].some(a => a.getClientRects().length && a.textContent.includes('Tiếp tục thanh toán') && /^\\/thanh-toan-thu\\/pay-\\d+$/.test(a.getAttribute('href')))`,
    ),
  );
  check(
    'B: no Thanh toán 70% button',
    !(await pageB.eval(`Boolean(document.querySelector('[data-pay-button]'))`)),
  );
  await pageB.shot('express-resume-360');
  const m3 = log.length;
  await pageB.eval(
    `[...document.querySelectorAll('a')].find(a => a.getClientRects().length && a.textContent.includes('Tiếp tục thanh toán')).click()`,
  );
  check(
    'B: resume opens /thanh-toan-thu/{id}',
    await pageB.waitFor(`/^\\/thanh-toan-thu\\/pay-\\d+$/.test(location.pathname)`),
  );
  await sleep(800);
  check(
    'B: resume reads the payment, no POST, no gateway',
    log.slice(m3).some((x) => /^GET \/api\/payments\/pay-\d+$/.test(x)) &&
      since(m3, 'POST /api/payments') === 0 &&
      !log.slice(m3).some((x) => x.startsWith('EXTERNAL')),
    log.slice(m3).join(', '),
  );
}

// ---------- acceptance (Express, K11 + K12) ----------
const RENDERED = [];
// Waits until an async expression (awaited by Runtime.evaluate) gives true.
async function waitTrue(page, expression, ms = 8000) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    if (await page.eval(expression)) return true;
    await sleep(100);
  }
  return false;
}
// The page's rendered DOM as the W3C checker reads it: the doctype, then outerHTML.
async function capture(page, name, secret) {
  const html = `<!DOCTYPE html>\n${await page.eval('document.documentElement.outerHTML')}\n`;
  check(`rendered ${name}: no token in the HTML`, !html.includes(secret));
  mkdirSync(join(OUT, 'rendered'), { recursive: true });
  const file = join(OUT, 'rendered', `${name}.html.txt`);
  writeFileSync(file, html);
  RENDERED.push({ name: `${name}.html.txt`, file });
}

// The accessibility tree as Chrome builds it (CDP Accessibility.getFullAXTree, not the DevTools
// pane): landmarks, headings, names of controls, live regions; and the DOM heading order.
// With a modal dialog open, the page behind it is inert and out of the tree: only the dialog's
// own checks apply (`modal`). Below 48rem the main navigation is in a drawer behind the header's
// menu button (aria-expanded), which stands for the navigation landmark there.
async function axTree(page, name, { modal = false } = {}) {
  await page.send('Accessibility.enable');
  const { nodes } = await page.send('Accessibility.getFullAXTree');
  const live = nodes.filter((n) => !n.ignored);
  const role = (n) => n.role?.value ?? '';
  const nameOf = (n) => (n.name?.value ?? '').trim();
  const prop = (n, key) => n.properties?.find((p) => p.name === key)?.value?.value;
  const roles = (r) => live.filter((n) => role(n) === r);
  const NAMED = ['button', 'link', 'checkbox', 'textbox', 'radio', 'combobox', 'switch', 'dialog'];
  const summary = {
    landmarks: Object.fromEntries(
      ['banner', 'navigation', 'main', 'contentinfo', 'complementary', 'region'].map((r) => [
        r,
        roles(r).map(nameOf),
      ]),
    ),
    headings: roles('heading').map((n) => ({ level: prop(n, 'level'), name: nameOf(n) })),
    unnamed: live
      .filter((n) => NAMED.includes(role(n)) && !nameOf(n))
      .map((n) => `${role(n)}#${n.backendDOMNodeId}`),
    controls: live
      .filter((n) => NAMED.includes(role(n)))
      .map((n) => `${role(n)}: ${nameOf(n)}`)
      .slice(0, 80),
    live: [...roles('status'), ...roles('alert')].map((n) => `${role(n)}: ${nameOf(n)}`),
    menuButtons: roles('button')
      .filter((n) => prop(n, 'expanded') !== undefined)
      .map((n) => `${nameOf(n)} (expanded: ${prop(n, 'expanded')})`),
    domHeadings: await page.eval(
      `[...document.querySelectorAll('h1,h2,h3,h4,h5,h6')].filter(h => h.getClientRects().length).map(h => Number(h.tagName[1]))`,
    ),
  };
  mkdirSync(join(OUT, 'ax'), { recursive: true });
  writeFileSync(join(OUT, 'ax', `${name}.json`), `${JSON.stringify(summary, null, 2)}\n`);
  const levels = summary.headings.map((h) => h.level);
  if (modal) {
    check(
      `AX ${name}: the modal dialog is the only content in the tree, named, with a heading`,
      roles('dialog').length === 1 &&
        nameOf(roles('dialog')[0]).length > 0 &&
        summary.landmarks.main.length === 0 &&
        summary.headings.length > 0,
      JSON.stringify({ dialog: roles('dialog').map(nameOf), headings: summary.headings }),
    );
    check(
      `AX ${name}: every control in the dialog has a name`,
      summary.unnamed.length === 0,
      summary.unnamed.join(', '),
    );
    return summary;
  }
  const skips = summary.domHeadings.filter((l, i) => i > 0 && l > summary.domHeadings[i - 1] + 1);
  check(
    `AX ${name}: one main, banner, navigation (or its menu button) and contentinfo`,
    summary.landmarks.main.length === 1 &&
      summary.landmarks.banner.length >= 1 &&
      (summary.landmarks.navigation.length >= 1 ||
        summary.menuButtons.some((b) => b.startsWith('Mở menu'))) &&
      summary.landmarks.contentinfo.length >= 1,
    JSON.stringify({ ...summary.landmarks, menuButtons: summary.menuButtons }),
  );
  check(
    `AX ${name}: exactly one h1, no skipped heading level`,
    levels.filter((l) => l === 1).length === 1 &&
      summary.domHeadings.filter((l) => l === 1).length === 1 &&
      skips.length === 0,
    JSON.stringify(summary.headings),
  );
  check(
    `AX ${name}: every button, link, checkbox, field and dialog has a name`,
    summary.unnamed.length === 0,
    summary.unnamed.join(', '),
  );
  return summary;
}

// Tabs through the page from the top; every stop must be visible with a focus indicator.
async function tabWalk(page, name, stops = 40) {
  await page.eval(`(document.activeElement?.blur?.(), window.scrollTo(0, 0), true)`);
  mkdirSync(join(OUT, 'ax'), { recursive: true });
  const seen = [];
  for (let i = 0; i < stops; i++) {
    await page.key('Tab');
    const f = await page.eval(`(() => {
      const e = document.activeElement;
      if (!e || e === document.body) return null;
      const r = e.getBoundingClientRect(), cs = getComputedStyle(e);
      const ring = (cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0) || cs.boxShadow !== 'none';
      const label = e.closest('label');
      const ringed = ring || (label && (() => { const l = getComputedStyle(label); return (l.outlineStyle !== 'none' && parseFloat(l.outlineWidth) > 0) || l.boxShadow !== 'none'; })());
      return { tag: e.tagName.toLowerCase(), text: (e.getAttribute('aria-label') || e.innerText || e.value || '').trim().slice(0, 40), w: Math.round(r.width), h: Math.round(r.height), ring: Boolean(ringed), hidden: e.classList.contains('cu-visually-hidden') };
    })()`);
    if (!f) break;
    seen.push(f);
  }
  writeFileSync(join(OUT, 'ax', `${name}-tab.json`), `${JSON.stringify(seen, null, 2)}\n`);
  const bad = seen.filter((f) => !f.ring || (!f.hidden && (f.w === 0 || f.h === 0)));
  check(
    `keyboard ${name}: ${seen.length} Tab stops, each visible with a focus indicator`,
    seen.length > 0 && bad.length === 0,
    JSON.stringify(bad.slice(0, 4)),
  );
  return seen;
}

// Scrolls the grid through, so each frame comes near the screen, then waits until every preview
// is an <img> that loaded and decoded. A frame left loading, idle or in error fails.
const FRAMES = `[...document.querySelectorAll('.cu-g-main .cu-g-frame')].filter(f => f.getClientRects().length)`;
async function previewsReady(page, label) {
  const total = await page.eval(
    `Number([...document.querySelectorAll('.cu-g-filter-count')][0]?.textContent)`,
  );
  const height = await page.eval('document.documentElement.scrollHeight');
  const step = await page.eval('Math.round(innerHeight * 0.7)');
  for (let y = 0; y <= height; y += step) {
    await page.eval(`window.scrollTo(0, ${y})`);
    await sleep(150);
  }
  await page.waitFor(
    `${FRAMES}.length > 0 && ${FRAMES}.every(f => f.dataset.state === 'ready' || f.dataset.state === 'error')`,
    20000,
  );
  const r = await page.eval(`(async () => {
    const frames = ${FRAMES};
    const imgs = frames.map(f => f.querySelector('img')).filter(Boolean);
    const decoded = await Promise.all(imgs.map(i => i.decode().then(() => true, () => false)));
    const states = {};
    for (const f of frames) states[f.dataset.state] = (states[f.dataset.state] ?? 0) + 1;
    return { frames: frames.length, states, imgs: imgs.length,
      loaded: imgs.filter(i => i.complete && i.naturalWidth > 0 && i.naturalHeight > 0).length,
      decoded: decoded.filter(Boolean).length, blob: imgs.every(i => i.src.startsWith('blob:')),
      alt: imgs.every(i => i.alt.trim().length > 0),
      errors: document.querySelectorAll('.cu-g-main .cu-g-frame-error').length,
      sizes: [...new Set(imgs.map(i => i.naturalWidth + 'x' + i.naturalHeight))].slice(0, 4) };
  })()`);
  check(
    `${label}: all ${total} previews loaded and decoded after scrolling (object URLs, alt text)`,
    total > 0 &&
      r.frames === total &&
      r.imgs === total &&
      r.loaded === total &&
      r.decoded === total &&
      r.errors === 0 &&
      r.blob &&
      r.alt,
    JSON.stringify(r),
  );
  // Back to the first preview (at 200 % text the page head can fill the screen at the top):
  // the frames on screen then are real pixels, not placeholders.
  await page.eval(`${FRAMES}[0].scrollIntoView({ block: 'start' })`);
  await sleep(200);
  const onScreen = await page.eval(`(() => {
    const vis = ${FRAMES}.filter(f => { const r = f.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; });
    return { n: vis.length, ok: vis.filter(f => { const i = f.querySelector('img'); return i && i.complete && i.naturalWidth > 0; }).length };
  })()`);
  // Each tile keeps its number inside it, clear of the visible circle of Xem lớn (its ::before,
  // inset inside the 44 px button) and of the tick; the button itself stays ≥ 44 px.
  const tiles = await page.eval(`(() => {
    const box = (e) => e && e.getBoundingClientRect();
    const meet = (a, b) => a && b && a.left < b.right - 0.5 && b.left < a.right - 0.5 && a.top < b.bottom - 0.5 && b.top < a.bottom - 0.5;
    const inside = (a, b) => a.left >= b.left - 0.5 && a.right <= b.right + 0.5 && a.top >= b.top - 0.5 && a.bottom <= b.bottom + 0.5;
    const list = [...document.querySelectorAll('.cu-g-main .cu-g-tile')].filter(t => t.getClientRects().length);
    const bad = list.filter(t => {
      const zoom = t.querySelector('.cu-g-zoom'), pick = box(t.querySelector('.cu-g-pick')), n = box(t.querySelector('.cu-g-number')), z = box(zoom), c = box(t.querySelector('.cu-g-check'));
      const k = parseFloat(getComputedStyle(zoom, '::before').top) || 0;
      const circle = { left: z.left + k, right: z.right - k, top: z.top + k, bottom: z.bottom - k };
      return !inside(n, pick) || meet(n, circle) || meet(c, circle) || z.height < 44;
    }).map(t => t.querySelector('.cu-g-number')?.textContent);
    return { tiles: list.length, columns: getComputedStyle(document.querySelector('.cu-g-grid')).gridTemplateColumns.split(' ').length, tile: Math.round(box(list[0]).width), bad };
  })()`);
  check(
    `${label}: photo numbers inside their tiles, clear of Xem lớn and the tick`,
    tiles.tiles === total && tiles.bad.length === 0,
    JSON.stringify(tiles),
  );
  check(
    `${label}: previews on screen are decoded images`,
    onScreen.n > 0 && onScreen.ok === onScreen.n,
    JSON.stringify(onScreen),
  );
  return r;
}

const K12_READY = `document.querySelector('.cu-g-panel .cu-g-card-body h2')`;
const k12Card = `document.querySelector('.cu-g-panel')?.innerText ?? ''`;
const k12Targets = `(() => [...document.querySelectorAll('.cu-g a.cu-button, .cu-g button, .cu-g a.cu-back')].filter(e => e.getClientRects().length).map(e => Math.round(e.getBoundingClientRect().height)))()`;

async function k12Layout(page, route, tag, widths = [360, 768, 1280]) {
  for (const fontPx of [16, 32]) {
    for (const width of widths) {
      const label = `K12 ${tag} ${width}px${fontPx === 32 ? ' text 200%' : ''}`;
      await page.open(route, { width, fontPx });
      await page.waitFor(K12_READY);
      await sleep(500);
      const o = await page.eval(overflow);
      check(`${label}: no horizontal overflow`, o.over <= 0, JSON.stringify(o));
      const t = await page.eval(k12Targets);
      check(
        `${label}: visible actions ≥ 44 px`,
        t.length > 0 && t.every((h) => h >= 44),
        JSON.stringify(t),
      );
      if (fontPx === 16 || width !== 768)
        await page.shot(`k12-${tag}-${width}${fontPx === 32 ? '-text200' : ''}`);
    }
  }
}

async function runAcceptanceUnpaid(page, anPage, token, anToken) {
  // K12 opened directly, then reloaded: GS-1020 before the 70% (server state, not faked).
  let mark = log.length;
  await page.open('/nhan-anh/GS-1020', { width: 1280 });
  check('K12 direct: the card renders from the gallery', await page.waitFor(K12_READY));
  check(
    'K12 direct: one gallery GET, answered by Express',
    since(mark, 'GET /api/bookings/GS-1020/gallery') === 1 &&
      !log.slice(mark).some((x) => x.startsWith('INJECTED')),
  );
  const unpaid = await page.eval(`({ card: ${k12Card},
    status: document.querySelector('.cu-g-title-row .cu-status')?.textContent,
    receive: [...document.querySelectorAll('button')].some(b => b.textContent.trim() === 'Nhận ảnh'),
    link: Boolean(document.querySelector('.cu-g-link')),
    notice: document.querySelector('.cu-g-panel .cu-callout')?.textContent ?? '',
    choose: Boolean(document.querySelector('.cu-g-panel a[href="/chon-anh/GS-1020"]')) })`);
  check(
    'K12 unpaid: Chưa tới bước nhận ảnh, the server notice, no final link, no Nhận ảnh',
    unpaid.status === 'Đã đặt lịch' &&
      unpaid.card.includes('Chưa tới bước nhận ảnh') &&
      unpaid.notice.trim().length > 0 &&
      !unpaid.receive &&
      !unpaid.link &&
      unpaid.choose,
    JSON.stringify(unpaid),
  );
  mark = log.length;
  await page.send('Page.reload', { ignoreCache: true });
  await sleep(300);
  check(
    'K12 reload: the same card, one gallery GET',
    (await page.waitFor(K12_READY)) &&
      (await page.eval(k12Card)) === unpaid.card &&
      since(mark, 'GET /api/bookings/GS-1020/gallery') === 1,
  );
  await axTree(page, 'k12-unpaid-1280');
  await capture(page, 'k12-unpaid-1280', token);
  const k12Tabs = await tabWalk(page, 'k12-unpaid-1280', 30);
  check(
    'keyboard K12: the booking backlink and Chọn ảnh cần chỉnh are Tab stops',
    k12Tabs.some((f) => f.text.includes('Xem chi tiết booking')) &&
      k12Tabs.some((f) => f.text === 'Chọn ảnh cần chỉnh'),
    JSON.stringify(k12Tabs.map((f) => f.text)),
  );
  // Enter on the focused link goes to K11.
  await page.eval(`document.querySelector('.cu-g-panel a[href="/chon-anh/GS-1020"]').focus()`);
  await page.key('Enter');
  check(
    'keyboard K12: Enter on Chọn ảnh cần chỉnh opens K11',
    await page.waitFor(`location.pathname === '/chon-anh/GS-1020' && ${READY}`),
  );

  // K12 loading and error with Thử lại: the harness holds, then fails, the first gallery GET.
  scenario = {
    'GET /api/bookings/GS-1020/gallery': async () => {
      await hold('k12-load');
      return null;
    },
  };
  await page.open('/nhan-anh/GS-1020', { width: 360 });
  check(
    'K12 loading (request held by the harness): Đang tải… is a status',
    await page.waitFor(
      `[...document.querySelectorAll('[role=status]')].some(e => e.textContent.includes('Đang tải'))`,
    ),
  );
  release('k12-load');
  check('K12 loading: the card follows the held answer', await page.waitFor(K12_READY));
  let failed = 0;
  scenario = {
    'GET /api/bookings/GS-1020/gallery': () =>
      failed++ === 0
        ? {
            status: 500,
            body: { error: { code: 'INTERNAL', message: 'Có lỗi xảy ra, vui lòng thử lại.' } },
          }
        : null,
  };
  mark = log.length;
  await page.open('/nhan-anh/GS-1020', { width: 360 });
  check(
    'K12 error (500 injected by the harness): alert with Thử lại',
    await page.waitFor(
      `document.querySelector('[role=alert]')?.innerText.includes('Có lỗi xảy ra') && [...document.querySelectorAll('button')].some(b => b.textContent.trim() === 'Thử lại')`,
    ),
  );
  await axTree(page, 'k12-error-360');
  await capture(page, 'k12-error-360', token);
  await page.shot('k12-error-360');
  await page.eval(
    `[...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'Thử lại').focus()`,
  );
  await page.key('Enter');
  check(
    'K12 Thử lại (keyboard Enter): Express answers, the card shows, no page reload',
    (await page.waitFor(K12_READY)) &&
      log.slice(mark).filter((x) => x === 'GET /api/bookings/GS-1020/gallery').length === 2 &&
      log.slice(mark).filter((x) => x.startsWith('INJECTED 500')).length === 1,
    log.slice(mark).join(', '),
  );
  scenario = {};

  // K12 paid, edited, no final link yet: An's GS-1022 from the production seed.
  await anPage.open('/nhan-anh/GS-1022', { width: 1280 });
  await anPage.waitFor(K12_READY);
  const an = await anPage.eval(`({ card: ${k12Card},
    receive: [...document.querySelectorAll('button')].some(b => b.textContent.trim() === 'Nhận ảnh'),
    link: Boolean(document.querySelector('.cu-g-link')) })`);
  check(
    'K12 GS-1022 (An, seed): paid and edited, waiting for the final link, no Nhận ảnh',
    /Studio (đã chỉnh xong|đang chỉnh|chưa bắt đầu)|Chờ studio/.test(an.card) &&
      an.card.includes('link file cuối') &&
      !an.receive &&
      !an.link,
    JSON.stringify(an),
  );
  await axTree(anPage, 'k12-paid-no-link-1280');
  await capture(anPage, 'k12-paid-no-link-1280', anToken);
  await anPage.shot('k12-paid-no-link-1280');

  await k12Layout(page, '/nhan-anh/GS-1020', 'unpaid');
  await page.open('/nhan-anh/GS-1020', { width: 360 });
  await page.waitFor(K12_READY);
  await capture(page, 'k12-unpaid-360', token);

  // K11 previews: grid at each width after scrolling, then the one-photo view.
  for (const width of [360, 768, 1280]) {
    await page.open('/chon-anh/GS-1020', { width });
    await page.waitFor(READY);
    await previewsReady(page, `K11 grid ${width}px`);
    await page.shot(`k11-previews-${width}`);
    if (width !== 768) await capture(page, `k11-grid-${width}`, token);
  }
  await page.open('/chon-anh/GS-1020', { width: 360, fontPx: 32 });
  await page.waitFor(READY);
  await previewsReady(page, 'K11 grid 360px text 200%');
  const o200 = await page.eval(overflow);
  check('K11 grid 360px text 200%: no horizontal overflow', o200.over <= 0, JSON.stringify(o200));
  await page.shot('k11-previews-360-text200');

  await page.open('/chon-anh/GS-1020', { width: 1280 });
  await page.waitFor(READY);
  await previewsReady(page, 'K11 grid before AX');
  await axTree(page, 'k11-grid-1280');
  const k11Tabs = await tabWalk(page, 'k11-grid-1280', 60);
  check(
    'keyboard K11: filters, views, photo checkboxes, notes and pay are Tab stops',
    ['Tất cả', 'Lưới', 'Từng ảnh', 'Thanh toán 70%'].every((t) =>
      k11Tabs.some((f) => f.text.startsWith(t)),
    ) &&
      k11Tabs.some((f) => f.tag === 'input') &&
      k11Tabs.some((f) => f.tag === 'textarea'),
    JSON.stringify(k11Tabs.map((f) => `${f.tag}:${f.text}`)),
  );
  // Space on a focused photo checkbox ticks it; again unticks it. No request either way.
  mark = log.length;
  const before = await page.eval(DRAFT);
  await page.eval(`document.querySelector('input[data-photo-id="ph-GS-1020-004"]').focus()`);
  await page.key(' ');
  const ticked = await page.eval(DRAFT);
  await page.key(' ');
  const back = await page.eval(DRAFT);
  check(
    'keyboard K11: Space ticks and unticks a photo, no request',
    ticked.count === String(Number(before.count) + 1) &&
      ticked.dirty &&
      back.count === before.count &&
      log.slice(mark).every((x) => x.startsWith('GET /api/previews/')),
    JSON.stringify({ before: before.count, ticked: ticked.count, back: back.count }),
  );

  // The pay dialog by keyboard: Enter opens, focus inside, Tab and Shift+Tab stay, ESC returns.
  mark = log.length;
  await page.waitFor(`${PAY} && !${PAY}.disabled`);
  await page.eval(`${PAY}.focus()`);
  await page.key('Enter');
  check('keyboard dialog: Enter on Thanh toán 70% opens it', await page.waitFor(DIALOG_OPEN));
  await page.waitFor(`${DIALOG}.querySelector('.f7-provider-option')`);
  check(
    'keyboard dialog: focus moves inside',
    await page.eval(`${DIALOG}.contains(document.activeElement)`),
  );
  const ax = await axTree(page, 'k11-dialog-1280', { modal: true });
  check(
    'AX dialog: a named dialog with its provider buttons',
    ax.controls.some((c) => /^dialog: .+/.test(c)) &&
      ax.controls.some((c) => c.startsWith('button:') && c.includes('VNPay')),
    ax.controls.filter((c) => c.startsWith('dialog') || c.includes('VNPay')).join(' | '),
  );
  await capture(page, 'k11-dialog-1280', token);
  let inside = true;
  for (let i = 0; i < 8; i++) {
    await page.key('Tab');
    inside &&= await page.eval(`${DIALOG}.contains(document.activeElement)`);
  }
  for (let i = 0; i < 8; i++) {
    await page.key('Tab', { shift: true });
    inside &&= await page.eval(`${DIALOG}.contains(document.activeElement)`);
  }
  check('keyboard dialog: Tab and Shift+Tab stay inside', inside);
  await page.key('Escape');
  check(
    'keyboard dialog: ESC closes, focus returns to Thanh toán 70%, no POST',
    (await page.waitFor(`!${DIALOG}`)) &&
      (await page.eval(`document.activeElement === ${PAY}`)) &&
      since(mark, 'POST /api/payments') === 0,
  );

  // The one-photo view by keyboard: Enter on Từng ảnh, arrows move, Về lưới returns.
  await page.eval(
    `[...document.querySelectorAll('.cu-g-view')].find(b => b.textContent.includes('Từng ảnh')).focus()`,
  );
  await page.key('Enter');
  check(
    'keyboard K11: Enter on Từng ảnh opens the one-photo view',
    await page.waitFor(`document.querySelector('.cu-g-stage')`),
  );
  const where = () => page.eval(`document.querySelector('.cu-g-stage').getAttribute('aria-label')`);
  const topReady = `(async () => { const i = document.querySelector('.cu-g-stage .is-top img'); if (!i) return false; return i.decode().then(() => i.complete && i.naturalWidth > 0, () => false); })()`;
  check('K11 one-photo view: the top preview is decoded', await waitTrue(page, topReady));
  const w0 = await where();
  await page.eval(`document.querySelector('.cu-g-stage').focus()`);
  const seenTop = [];
  for (let i = 0; i < 3; i++) {
    await page.key('ArrowRight');
    await sleep(700);
    seenTop.push({ where: await where(), decoded: await waitTrue(page, topReady) });
  }
  check(
    'keyboard K11 one-photo view: ArrowRight moves on, each top preview decoded',
    seenTop.every((s, i) => s.decoded && s.where !== (i ? seenTop[i - 1].where : w0)),
    JSON.stringify([w0, ...seenTop]),
  );
  await page.key('ArrowLeft');
  await sleep(700);
  check(
    'keyboard K11 one-photo view: ArrowLeft goes back',
    (await where()) === seenTop[1].where,
    await where(),
  );
  await axTree(page, 'k11-stack-1280');
  await page.open('/chon-anh/GS-1020', { width: 360 });
  await page.waitFor(READY);
  await page.eval(
    `[...document.querySelectorAll('.cu-g-view')].find(b => b.textContent.includes('Từng ảnh')).click()`,
  );
  await waitTrue(page, topReady);
  await sleep(500);
  await page.shot('k11-stack-360');
  await capture(page, 'k11-stack-360', token);
  const so = await page.eval(overflow);
  check('K11 one-photo view 360px: no horizontal overflow', so.over <= 0, JSON.stringify(so));
}

// final-link phase: K12 before the link (paid, edited), Thảo's real PUT …/final-link through the
// preview's /api proxy to Express, then the same K12 checks as paid-link.
async function runAcceptanceFinalLink(page, token) {
  await page.open('/nhan-anh/GS-1020', { width: 1280 });
  await page.waitFor(K12_READY);
  const before =
    await page.eval(`({ card: ${k12Card}, link: Boolean(document.querySelector('.cu-g-link')),
    receive: [...document.querySelectorAll('button')].some(b => b.textContent.trim() === 'Nhận ảnh') })`);
  check(
    'K12 before the final link (paid, edited; helper/SQL setup): waits for the link, no Nhận ảnh',
    before.card.includes('Studio đã chỉnh xong ảnh') && !before.link && !before.receive,
    JSON.stringify(before),
  );
  const thao = await login('thao@gradstudio.test', 'demo1234');
  const res = await fetch(`${BASE}/api/admin/bookings/GS-1020/final-link`, {
    method: 'PUT',
    headers: { Authorization: `Bearer ${thao}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ finalFileUrl: 'https://example.com/anh-cuoi/GS-1020' }),
  });
  const body = await res.json();
  check(
    'Admin PUT /api/admin/bookings/GS-1020/final-link (Express, real endpoint): 200 with the link',
    res.status === 200 &&
      body.booking?.finalFileUrl === 'https://example.com/anh-cuoi/GS-1020' &&
      body.booking?.status === 'Đã đặt lịch',
    `${res.status} ${body.booking?.finalFileUrl ?? JSON.stringify(body.error ?? {})}`,
  );
  await runAcceptancePaidLink(page, token, 'Admin endpoint');
}

async function runAcceptancePaidLink(page, token, source = 'helper setup') {
  // GS-1020 with a paid remaining row and the final link (helper setup, or the Admin endpoint).
  let mark = log.length;
  await page.open('/nhan-anh/GS-1020', { width: 1280 });
  await page.waitFor(K12_READY);
  const link = await page.eval(`({ card: ${k12Card},
    href: document.querySelector('.cu-g-link a')?.getAttribute('href'),
    target: document.querySelector('.cu-g-link a')?.getAttribute('target'),
    receive: [...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'Nhận ảnh')?.disabled })`);
  check(
    `K12 link (${source}): the final link from the gallery, Nhận ảnh enabled`,
    link.card.includes('Ảnh của bạn đã sẵn sàng') &&
      link.href === 'https://example.com/anh-cuoi/GS-1020' &&
      link.target === '_blank' &&
      link.receive === false &&
      since(mark, 'GET /api/bookings/GS-1020/gallery') === 1,
    JSON.stringify(link),
  );
  mark = log.length;
  await page.send('Page.reload', { ignoreCache: true });
  await sleep(300);
  check(
    'K12 link reload: the same card, one gallery GET',
    (await page.waitFor(K12_READY)) &&
      (await page.eval(k12Card)).includes('Ảnh của bạn đã sẵn sàng') &&
      since(mark, 'GET /api/bookings/GS-1020/gallery') === 1,
  );
  await sleep(1200);
  await axTree(page, 'k12-link-1280');
  await capture(page, 'k12-link-1280', token);
  const tabs = await tabWalk(page, 'k12-link-1280', 30);
  check(
    'keyboard K12 link: Mở link ảnh, Sao chép link and Nhận ảnh are Tab stops',
    ['Mở link ảnh', 'Sao chép link', 'Nhận ảnh'].every((t) =>
      tabs.some((f) => f.text.startsWith(t)),
    ),
    JSON.stringify(tabs.map((f) => f.text)),
  );
  await k12Layout(page, '/nhan-anh/GS-1020', 'link');
  await page.open('/nhan-anh/GS-1020', { width: 360 });
  await page.waitFor(K12_READY);
  await sleep(1200);
  await capture(page, 'k12-link-360', token);

  // Nhận ảnh by keyboard: one real POST, the status only after the 200, kept after a reload.
  mark = log.length;
  await page.open('/nhan-anh/GS-1020', { width: 1280 });
  await page.waitFor(K12_READY);
  await page.eval(
    `[...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'Nhận ảnh').focus()`,
  );
  await page.key('Enter');
  check(
    'K12 Nhận ảnh (keyboard Enter): Express answers, Hoàn thành shown as a status',
    await page.waitFor(
      `document.querySelector('.cu-g-title-row .cu-status')?.textContent === 'Hoàn thành' && document.querySelector('.cu-g-done[role=status]')`,
    ),
  );
  check(
    'K12 Nhận ảnh: one POST receive',
    since(mark, 'POST /api/bookings/GS-1020/receive') === 1,
    log.slice(mark).join(', '),
  );
  await sleep(1500);
  await page.shot('k12-done-1280');
  mark = log.length;
  await page.send('Page.reload', { ignoreCache: true });
  await sleep(300);
  check(
    'K12 done reload: Hoàn thành read again from the API',
    (await page.waitFor(`document.querySelector('.cu-g-done[role=status]')`)) &&
      (await page.eval(`document.querySelector('.cu-g-title-row .cu-status')?.textContent`)) ===
        'Hoàn thành' &&
      since(mark, 'GET /api/bookings/GS-1020/gallery') === 1,
  );
  await axTree(page, 'k12-done-1280');
  await capture(page, 'k12-done-1280', token);
  await k12Layout(page, '/nhan-anh/GS-1020', 'done', [360, 1280]);
}

// The Nu HTML Checker on every rendered document (a local vnu.jar, not the online service).
function runVnu() {
  if (!args.vnu) return check('W3C: run (pass --vnu <jar>)', false, 'not run: no --vnu');
  const jar = readFileSync(args.vnu);
  const version = spawnSync(args.java, ['-jar', args.vnu, '--version'], { encoding: 'utf8' });
  const run = spawnSync(
    args.java,
    ['-jar', args.vnu, '--format', 'json', '--html', ...RENDERED.map((d) => d.file)],
    { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 },
  );
  let messages;
  try {
    messages = JSON.parse(run.stderr || run.stdout).messages;
  } catch {
    return check(
      'W3C: checker output readable',
      false,
      (run.stderr || run.error || '').slice(0, 300),
    );
  }
  for (const m of messages) m.url = m.url?.replace(/^.*[\\/]rendered[\\/]/, 'rendered/');
  const errors = messages.filter((m) => m.type === 'error' || m.subType === 'fatal');
  const warnings = messages.filter((m) => m.type === 'info' && m.subType === 'warning');
  writeFileSync(
    join(OUT, 'w3c.json'),
    `${JSON.stringify(
      {
        checker: {
          name: 'Nu HTML Checker (vnu.jar), local',
          version: version.stdout.trim(),
          sha256: createHash('sha256').update(jar).digest('hex'),
          command: 'java -jar vnu.jar --format json --html <rendered documents>',
        },
        exitCode: run.status,
        errors: errors.length,
        warnings: warnings.length,
        messages,
        renderedDocuments: RENDERED.map((d) => ({
          name: d.name,
          sha256: createHash('sha256').update(readFileSync(d.file)).digest('hex'),
        })),
      },
      null,
      2,
    )}\n`,
  );
  check(
    `W3C: ${RENDERED.length} rendered documents, 0 errors (${warnings.length} warnings)`,
    RENDERED.length > 0 && errors.length === 0 && run.status === 0,
    errors
      .slice(0, 3)
      .map((m) => `${m.url}:${m.lastLine} ${m.message}`)
      .join(' | '),
  );
}

async function login(email, password) {
  const res = await fetch(`${BASE}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  if (res.status !== 200) throw new Error(`login ${res.status}`);
  return (await res.json()).token;
}

async function main() {
  for (const [name, port] of [
    ['preview', PORT],
    ['DevTools', CDP_PORT],
  ])
    if (!(await portFree(port)))
      throw new Error(`${name} port ${port} is in use; pass another one`);
  mkdirSync(OUT, { recursive: true });
  const preview = spawn(
    process.execPath,
    [
      join(args.client, 'node_modules/vite/bin/vite.js'),
      'preview',
      '--outDir',
      args.build,
      '--port',
      String(PORT),
      '--strictPort',
      '--host',
      '127.0.0.1',
    ],
    { cwd: args.client, stdio: 'ignore' },
  );
  const profile = mkdtempSync(join(tmpdir(), 'f9-chrome-'));
  const chrome = spawn(
    CHROME,
    [
      '--headless=new',
      `--remote-debugging-port=${CDP_PORT}`,
      `--user-data-dir=${profile}`,
      '--no-first-run',
      '--disable-gpu',
      'about:blank',
    ],
    { stdio: 'ignore' },
  );
  try {
    let version;
    for (let i = 0; i < 150 && !version; i++) {
      try {
        version = await (await fetch(`http://127.0.0.1:${CDP_PORT}/json/version`)).json();
      } catch {
        await sleep(100);
      }
    }
    for (let i = 0; i < 150; i++) {
      try {
        if ((await fetch(BASE)).ok) break;
      } catch {
        await sleep(100);
      }
    }
    ws = new WebSocket(version.webSocketDebuggerUrl);
    await new Promise((r) => (ws.onopen = r));
    ws.onmessage = (event) => {
      const msg = JSON.parse(event.data);
      if (msg.id && waiting.has(msg.id)) {
        const w = waiting.get(msg.id);
        waiting.delete(msg.id);
        if (msg.error) w.reject(new Error(`${w.method}: ${msg.error.message}`));
        else w.resolve(msg.result);
      } else if (msg.method === 'Fetch.requestPaused') void onPaused(msg.sessionId, msg.params);
      else if (msg.method === 'Runtime.exceptionThrown')
        exceptions.push(
          msg.params.exceptionDetails.exception?.description ?? msg.params.exceptionDetails.text,
        );
    };

    if (MODE === 'simulated') {
      const page = await newPage('token-u-linh');
      await runSimulated(page);
      await runLayout(page, '', dialogAndConflict);
    } else if (MODE === 'acceptance') {
      const token = await login('linh@gradstudio.test', 'demo1234');
      const page = await newPage(token);
      await page.send('Emulation.setEmulatedMedia', {
        features: [{ name: 'prefers-reduced-motion', value: 'reduce' }],
      });
      if (PHASE === 'unpaid') {
        const anToken = await login('an@gradstudio.test', 'demo1234');
        const anPage = await newPage(anToken);
        await runAcceptanceUnpaid(page, anPage, token, anToken);
      } else if (PHASE === 'final-link') {
        await runAcceptanceFinalLink(page, token);
      } else {
        await runAcceptancePaidLink(page, token);
      }
      runVnu();
    } else {
      const token = await login(
        process.env.F9_EMAIL ?? 'linh@gradstudio.test',
        process.env.F9_PASSWORD ?? 'demo1234',
      );
      const a = await newPage(token);
      const b = await newPage(token);
      await runExpress(a, b);
      await runLayout(b, 'express ', null);
    }
    check('no page exceptions', exceptions.length === 0, exceptions.join(' | '));
  } finally {
    try {
      ws?.close();
    } catch {
      // already closed
    }
    chrome.kill();
    preview.kill();
    await sleep(500);
    rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  }
  const failed = results.filter((r) => !r.ok);
  writeFileSync(
    join(OUT, 'results.json'),
    JSON.stringify(
      {
        mode: MODE,
        ...(MODE === 'acceptance' ? { phase: PHASE } : {}),
        build: args.build,
        passed: results.length - failed.length,
        total: results.length,
        results,
        requests: log,
      },
      null,
      2,
    ),
  );
  console.info(
    `\n${MODE}${MODE === 'acceptance' ? ` ${PHASE}` : ''}: ${results.length - failed.length}/${results.length} checks passed`,
  );
  process.exitCode = failed.length ? 1 : 0;
}

main().catch((e) => {
  console.error(e);
  process.exit(2);
});
