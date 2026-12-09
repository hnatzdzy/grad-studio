// F9 payment UI browser checks (K11 /chon-anh/:code): the provider dialog, the PO 37 409, the
// pending-attempt resume, the booking load with Thử lại, stale answers, widths and 200 % text.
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
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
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
  },
});
const MODE = args.mode;
if (!['simulated', 'express'].includes(MODE)) throw new Error('--mode is simulated or express');
if (!args.build || !isAbsolute(args.build) || !existsSync(join(args.build, 'index.html')))
  throw new Error('--build must be the absolute folder of a vite build (index.html inside)');
const OUT = resolve(args.out ?? join(here, 'f9-payment-ui', MODE));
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
    async key(k) {
      const code = { Escape: 27, Tab: 9 }[k];
      for (const type of ['keyDown', 'keyUp'])
        await page.send('Input.dispatchKeyEvent', {
          type,
          key: k,
          code: k,
          windowsVirtualKeyCode: code,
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
  console.info(`\n${MODE}: ${results.length - failed.length}/${results.length} checks passed`);
  process.exitCode = failed.length ? 1 : 0;
}

main().catch((e) => {
  console.error(e);
  process.exit(2);
});
