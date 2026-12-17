// Screenshots of the V6 UI fixes: Chrome on 9335, the fixed client on localhost:4174 (API on a copy
// of v6f_ui). Usage: node shots.mjs <out dir> [only-name ...]
import { writeFileSync, mkdirSync } from 'node:fs';
import { Buffer } from 'node:buffer';
import console from 'node:console';
import process from 'node:process';
import { setTimeout } from 'node:timers';

const { fetch, WebSocket } = globalThis;
const out = process.argv[2];
const only = process.argv.slice(3);
mkdirSync(out, { recursive: true });
const BASE = 'http://localhost:4174';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const log = [];
const note = (line) => {
  log.push(line);
  console.info(line);
};

async function tokenOf(name) {
  const r = await fetch(BASE + '/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: `${name}@gradstudio.test`, password: 'demo1234' }),
  });
  return (await r.json()).token;
}

async function openPage() {
  const page = await (
    await fetch('http://127.0.0.1:9335/json/new?about:blank', { method: 'PUT' })
  ).json();
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((r) => ws.addEventListener('open', r, { once: true }));
  let seq = 0;
  const pending = new Map();
  ws.addEventListener('message', (e) => {
    const m = JSON.parse(e.data);
    if (m.id && pending.has(m.id)) {
      const p = pending.get(m.id);
      pending.delete(m.id);
      m.error ? p.no(new Error(JSON.stringify(m.error))) : p.ok(m.result);
    }
  });
  const send = (method, params = {}) =>
    new Promise((ok, no) => {
      const id = ++seq;
      pending.set(id, { ok, no });
      ws.send(JSON.stringify({ id, method, params }));
    });
  const evaluate = async (expression) => {
    const r = await send('Runtime.evaluate', {
      expression,
      awaitPromise: true,
      returnByValue: true,
    });
    if (r.exceptionDetails)
      throw new Error(r.exceptionDetails.exception?.description ?? expression);
    return r.result.value;
  };
  return { send, evaluate, close: () => ws.close() };
}

async function at(p, width, path, { token = null, setup = null } = {}) {
  await p.send('Emulation.setDeviceMetricsOverride', {
    width,
    height: 850,
    deviceScaleFactor: 1,
    mobile: false,
  });
  await p.send('Page.navigate', { url: BASE + '/dang-nhap' });
  await sleep(600);
  await p.evaluate(
    token
      ? `localStorage.setItem('gradstudio.token', ${JSON.stringify(token)})`
      : `localStorage.clear()`,
  );
  if (setup) await p.evaluate(setup);
  await p.send('Page.navigate', { url: BASE + path });
  for (let i = 0; i < 40; i++) {
    await sleep(250);
    const busy = await p.evaluate(
      '!!document.querySelector(\'[aria-busy="true"], .async-status, .a3-loading, .cu-g-skeleton\')',
    );
    if (!busy && i > 3) break;
  }
  await sleep(500);
}

async function shot(p, name, { full = true, clipSelector = null } = {}) {
  const width = await p.evaluate('document.documentElement.scrollWidth');
  const inner = await p.evaluate('innerWidth');
  let params = { format: 'png', captureBeyondViewport: full };
  if (clipSelector) {
    const box = await p.evaluate(
      `(() => { const r = document.querySelector(${JSON.stringify(clipSelector)}).getBoundingClientRect(); return { x: Math.max(0, r.x - 8), y: r.y + scrollY - 8, width: Math.min(innerWidth, r.width + 16), height: r.height + 16, scale: 1 }; })()`,
    );
    params = { ...params, captureBeyondViewport: true, clip: box };
  } else if (full) {
    const h = await p.evaluate('document.documentElement.scrollHeight');
    params.clip = { x: 0, y: 0, width: inner, height: h, scale: 1 };
  }
  const r = await p.send('Page.captureScreenshot', params);
  writeFileSync(`${out}/${name}.png`, Buffer.from(r.data, 'base64'));
  note(`${name}.png  page ${width}px in ${inner}px${width > inner ? '  OVERFLOW' : ''}`);
}

const text = (p, selector) =>
  p.evaluate(
    `[...document.querySelectorAll(${JSON.stringify(selector)})].map((e) => e.innerText.replace(/\\s+/g, ' ').trim())`,
  );

const T = {};
const tasks = {
  async 'admin-count'(p) {
    await at(p, 1280, '/admin/booking/GS-1024', { token: T.thao });
    note('  progress: ' + JSON.stringify(await text(p, '.a3-facts > div')).slice(0, 400));
    await shot(p, '01-admin-count-1280');
  },
  async 'payment-filter'(p) {
    await at(p, 1280, '/admin/booking', { token: T.thao });
    await shot(p, '02-bookings-1280');
    for (const value of ['Thất bại', 'Từng có giao dịch thất bại']) {
      await p.evaluate("document.getElementById('a2-payment').click()");
      await sleep(300);
      await p.evaluate(
        `[...document.querySelectorAll('[role=option]')].find((o) => o.textContent.trim() === ${JSON.stringify(value)}).click()`,
      );
      await sleep(400);
      note(
        `  filter ${value}: ` +
          JSON.stringify(
            await p.evaluate(
              "[...new Set(document.querySelector('main').innerText.match(/GS-\\d{4}/g) ?? [])]",
            ),
          ),
      );
      await shot(
        p,
        value === 'Thất bại' ? '02-filter-failed-now-1280' : '02-filter-ever-failed-1280',
      );
    }
    await at(p, 1280, '/admin/booking/GS-1024', { token: T.thao });
    await shot(p, '02-detail-attempts-1280', { clipSelector: '.a3-payments' });
  },
  async accounts(p) {
    for (const w of [360, 768, 1280]) {
      await at(p, w, '/he-thong/tai-khoan', { token: T.superadmin });
      await shot(p, `03-accounts-${w}`);
    }
  },
  async 'home-resize'(p) {
    await at(p, 1280, '/');
    await p.evaluate("document.querySelector('.f1-strip').scrollIntoView()");
    await sleep(1200);
    await p.send('Emulation.setDeviceMetricsOverride', {
      width: 360,
      height: 850,
      deviceScaleFactor: 1,
      mobile: false,
    });
    let max = 0;
    let maxScroll = 0;
    for (let i = 0; i < 40; i++) {
      const [w, x] = await p.evaluate(
        '(() => { scrollTo(400, scrollY); return [document.documentElement.scrollWidth, scrollX]; })()',
      );
      max = Math.max(max, w);
      maxScroll = Math.max(maxScroll, x);
      await sleep(25);
    }
    note(
      `  resize 1280->360 during the slide: widest page ${max}px, furthest sideways scroll ${maxScroll}px`,
    );
    await shot(p, '04-home-after-resize-360', { full: false });
  },
  async 'locked-link'(p) {
    await at(p, 1280, '/admin/booking/GS-1024', { token: T.thao });
    await shot(p, '05-locked-link-1280', { clipSelector: '.a3-photos' });
  },
  async footer(p) {
    await at(p, 1280, '/');
    await shot(p, '06-footer-1280', { clipSelector: '.pub-footer' });
  },
  async gallery(p) {
    await at(p, 1280, '/chon-anh/GS-1024', { token: T.linh });
    note(
      '  pager: ' +
        JSON.stringify(await text(p, '.cu-g-pager p')) +
        ' h1: ' +
        JSON.stringify(await text(p, 'h1')),
    );
    await shot(p, '07-pager-page1-1280');
    await p.evaluate(
      "[...document.querySelectorAll('.cu-g-page')].find(b => b.textContent.includes('Trang sau')).click()",
    );
    await sleep(800);
    note('  pager after Trang sau: ' + JSON.stringify(await text(p, '.cu-g-pager p')));
    await shot(p, '07-pager-page2-1280');
  },
  async 'limit-warning'(p) {
    // GS-1020 of the copy: 12 previews, a 10-photo package, no saved choice yet.
    await at(p, 1280, '/chon-anh/GS-1020', { token: T.linh });
    const boxes = "[...document.querySelectorAll('.cu-g-main input[type=checkbox]')]";
    note(
      '  GS-1020 checkboxes: ' +
        (await p.evaluate(`${boxes}.length`)) +
        ', lock: ' +
        JSON.stringify(await text(p, '.cu-g-lock')),
    );
    for (let i = 0; i < 11; i++) {
      await p.evaluate(`${boxes}[${i}].click()`);
      await sleep(120);
    }
    note('  after 11 clicks, alerts: ' + JSON.stringify(await text(p, '.cu-g-alert')));
    await shot(p, '07-limit-warning-1280');
    await p.evaluate(
      "[...document.querySelectorAll('button')].find(b => /Lưu lựa chọn/.test(b.textContent) && b.getClientRects().length).click()",
    );
    await sleep(2000);
    note(
      '  after a successful save, alerts: ' +
        JSON.stringify(await text(p, '.cu-g-alert')) +
        ', status: ' +
        JSON.stringify(await text(p, '[role=status]')).slice(0, 300),
    );
    await shot(p, '07-limit-after-save-1280');
  },
  async 'booking-link'(p) {
    await at(p, 1280, '/lich-chup/GS-1024', { token: T.linh });
    note(
      '  links: ' +
        JSON.stringify(
          await p.evaluate(
            "[...document.querySelectorAll('a.cu-button')].map(a=>a.textContent.trim())",
          ),
        ),
    );
    await shot(p, '08-booking-detail-1280');
  },
  async package(p) {
    await at(p, 1280, '/goi/pkg-tot-nghiep-premium');
    note('  includes: ' + JSON.stringify(await text(p, '#goi-gom li, .f1-checks li')));
    await shot(p, '09-package-1280');
  },
  async 'superadmin-head'(p) {
    await at(p, 1280, '/he-thong/tai-khoan', { token: T.superadmin });
    note('  header: ' + JSON.stringify(await text(p, '.studio-account summary')));
    await shot(p, '10-superadmin-header-1280', { full: false });
  },
  async chat(p) {
    await at(p, 360, '/chat?conversationId=conv-linh-pending', { token: T.linh });
    note('  pane title: ' + JSON.stringify(await text(p, '.cu-pane-heading h2')));
    await p.evaluate("document.querySelector('.cu-pane-heading')?.scrollIntoView({block:'start'})");
    await sleep(300);
    await shot(p, '11-chat-360', { full: false });
  },
  async cancel(p) {
    // The state GatewayReturnPage leaves after a signed VNPay return with code 24 (pay-1 of the walk).
    await at(p, 1280, '/ket-qua-thanh-toan/pay-1', {
      token: T.linh,
      setup:
        "history.replaceState({ usr: { paymentId: 'pay-1', message: 'Thanh toán không thành công. Bạn có thể thử lại từ chi tiết booking.', cancelledByCustomer: true }, key: 'v6', idx: 0 }, '', '/ket-qua-thanh-toan/pay-1')",
    });
    await shot(p, '12-cancel-1280');
  },
  async expired(p) {
    // A token the server refuses (signed with another secret): what a page left open sees after
    // JWT_SECRET changed.
    await at(p, 1280, '/lich-chup', { token: T.linh.slice(0, -4) + 'AAAA' });
    note(
      '  url: ' +
        (await p.evaluate('location.pathname + location.search')) +
        ' notice: ' +
        JSON.stringify(await text(p, '.auth-notice')),
    );
    await shot(p, '13-expired-1280', { full: false });
  },
};

for (const name of ['thao', 'linh', 'superadmin']) T[name] = await tokenOf(name);
const p = await openPage();
for (const [name, run] of Object.entries(tasks)) {
  if (only.length && !only.includes(name)) continue;
  note('# ' + name);
  try {
    await run(p);
  } catch (e) {
    note('  ERROR ' + e.message);
  }
}
p.close();
writeFileSync(`${out}/shots.txt`, log.join('\n') + '\n');
