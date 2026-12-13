// Review harness for Yến's Admin focus guard (#86 at 4d2495d, on top of c0a1364) on the trial tree
// of Hằng's branch with #77 merged, Express and a freshly seeded test database.
//
// Copy of checks/yen-legacy-focus-review/admin-focus-review.browser.mjs (SHA-256 141fef8b…). The
// runs main, text-200 and extra and their checks are unchanged; only this header, the usage line
// and the new run `guard` were added. The earlier harness and its results stay as they are.
//
//   guard     Chrome font size 16 px. The eight required cases: at 360 and 1280 px, for Gửi đề
//             xuất vào chat and Tạo booking, (a) Enter and wait, (b) Enter, then click Tìm khách
//             hàng (opening the list first at 360 px) and type "Li" while the answer is held, then
//             type "nh" without clicking again. The POST is held at the RESPONSE stage over CDP
//             Fetch: Express has already answered (its status is recorded) and the answer is then
//             released unchanged. Customer steps (invalidation, acceptances) use the customer API.
//
// Node built-ins only. Headless Chrome over the DevTools protocol, the build served by the repo's
// own `vite preview` (its /api proxy reaches Express on localhost:3001). One run per fresh seed:
//
//   node checks/pr86-accessibility/setup.mjs <abs upload dir>     # with server/.env, Express off
//   # Express on :3001 (see README.md next to this file)
//   node checks/pr86-focus-guard-review/focus-guard-review.browser.mjs --run main|text-200|extra|guard \
//     --build <abs vite build> --out <dir> [--vnu <abs vnu.jar> --java <java 17+>]
//
// Runs:
//   main      Chrome font size 16 px. Hoa's request (customer API) invalidates conv-offer-accepted;
//             Thảo sends a proposal with keys at 360, 768 and 1280 px; Hoa accepts (API); Linh
//             accepts conv-linh-pending (API); Thảo proposes on conv-first-reply (API) and Bảo
//             accepts (API); Thảo creates the three bookings with keys at 360, 768 and 1280 px,
//             then reloads and reaches Xem booking with Tab.
//   text-200  The same with Chrome's own font-size setting at 32 px (a profile preference, never
//             page zoom or a root font size).
//   extra     1. Hoa, keys only in her request form (customer UI), adds only Thuê áo dài; Thảo
//                creates the booking with keys at 1280 px; the booking's extras are compared with
//                the accepted proposal and the latest stored request.
//             2. Linh accepts conv-linh-pending (API); Thảo opens Booking at 360 px and chooses the
//                staff; Linh then moves her request (API) and Thảo's Tạo booking gets the 409.
//             3. Thảo sends a new proposal at 1280 px; the POST is held over CDP (Fetch) while she
//                clicks into Tìm khách hàng and types, then released unchanged.
//             4. The same POST failed over CDP (ConnectionFailed).
//             5. The POST held while Thảo selects another conversation, then released.
//
// Expectations come from the review brief: after a successful send or create, focus is on the
// result of that action, named, on screen and not covered; a failed action moves nothing; focus
// that the user moved during the request is not taken back. A failing check is a finding, never a
// reason to weaken it. AX names come from Chrome's accessibility tree over CDP: that is not a
// screen reader and not a person reading the Accessibility pane.
//
// Output (--out): results.json, html/*.html.txt (byte for byte, checked to contain no token),
// ax/*.json, probes/*.json, shots/*.png, network.json, w3c.json. No token or secret is written.
/* global process, Buffer, console, fetch, WebSocket -- Node 22 globals; eslint.config.js gives Node globals only to root, mock and server files. */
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
    run: { type: 'string' },
    build: { type: 'string' },
    client: { type: 'string', default: join(here, '..', '..', 'client') },
    out: { type: 'string' },
    port: { type: 'string', default: '5199' },
    'cdp-port': { type: 'string', default: '9333' },
    chrome: { type: 'string', default: process.env.CHROME_PATH },
    vnu: { type: 'string' },
    java: { type: 'string', default: 'java' },
  },
});
const RUNS = ['main', 'text-200', 'extra', 'guard'];
if (!RUNS.includes(args.run)) throw new Error(`--run must be one of ${RUNS.join(', ')}`);
if (!args.build || !isAbsolute(args.build) || !existsSync(join(args.build, 'index.html')))
  throw new Error('--build must be the absolute folder of a vite build (index.html inside)');
if (!args.out) throw new Error('--out is required');
const OUT = resolve(args.out);
const PORT = Number(args.port);
const CDP = Number(args['cdp-port']);
const BASE = `http://127.0.0.1:${PORT}`;
const CHROME =
  args.chrome ??
  [
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    '/usr/bin/google-chrome',
  ].find((p) => existsSync(p));
if (!CHROME) throw new Error('No Chrome found: pass --chrome or CHROME_PATH');

// ---------- results ----------
const results = [];
const observations = [];
const SECRETS = [];
function check(name, ok, detail = '') {
  results.push({ name, ok: Boolean(ok), detail: String(detail).slice(0, 900) });
  console.info(
    `${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ` — ${String(detail).slice(0, 260)}` : ''}`,
  );
}
function observe(name, value) {
  observations.push({ name, value });
  console.info(`NOTE ${name}: ${JSON.stringify(value).slice(0, 260)}`);
}
const save = (rel, data) => {
  const file = join(OUT, rel);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(
    file,
    typeof data === 'string' || Buffer.isBuffer(data) ? data : `${JSON.stringify(data, null, 2)}\n`,
  );
  return file;
};
const sha256 = (data) => createHash('sha256').update(data).digest('hex');
const sorted = (list) => [...(list ?? [])].sort();
const sameList = (a, b) => JSON.stringify(sorted(a)) === JSON.stringify(sorted(b));

function portFree(port) {
  return new Promise((done) => {
    const s = createServer();
    s.once('error', () => done(false));
    s.listen(port, '127.0.0.1', () => s.close(() => done(true)));
  });
}

// ---------- API (through the preview's proxy, as the app does) ----------
async function api(method, path, token, body) {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(body ? { 'Content-Type': 'application/json' } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    // not JSON
  }
  return { status: res.status, body: json };
}
async function login(email) {
  const res = await api('POST', '/api/auth/login', null, { email, password: 'demo1234' });
  if (res.status !== 200) throw new Error(`login ${email}: ${res.status}`);
  SECRETS.push(res.body.token);
  return res.body.token;
}

// ---------- CDP ----------
const KEYS = {
  Tab: [9, 'Tab'],
  Enter: [13, 'Enter', '\r'],
  ' ': [32, 'Space', ' '],
  Escape: [27, 'Escape'],
  ArrowDown: [40, 'ArrowDown'],
};
const exceptions = [];
const foreign = [];
const network = [];

class Browser {
  constructor(label, port, fontPx) {
    Object.assign(this, { label, port, fontPx, seq: 0, waiting: new Map(), paused: [] });
  }
  async start() {
    this.profile = mkdtempSync(join(tmpdir(), `yen-focus-review-${this.label}-`));
    if (this.fontPx) {
      // Chrome's own font-size setting, in this temporary profile only.
      mkdirSync(join(this.profile, 'Default'), { recursive: true });
      writeFileSync(
        join(this.profile, 'Default', 'Preferences'),
        JSON.stringify({
          webkit: {
            webprefs: {
              default_font_size: this.fontPx,
              default_fixed_font_size: Math.round(this.fontPx * 0.8125),
            },
          },
        }),
      );
    }
    this.proc = spawn(
      CHROME,
      [
        '--headless=new',
        `--remote-debugging-port=${this.port}`,
        `--user-data-dir=${this.profile}`,
        '--no-first-run',
        '--no-default-browser-check',
        '--disable-gpu',
        '--force-prefers-reduced-motion',
        'about:blank',
      ],
      { stdio: 'ignore' },
    );
    let version;
    for (let i = 0; i < 150 && !version; i++) {
      try {
        version = await (await fetch(`http://127.0.0.1:${this.port}/json/version`)).json();
      } catch {
        await sleep(100);
      }
    }
    if (!version) throw new Error(`Chrome ${this.label} did not start`);
    this.version = version.Browser;
    this.ws = new WebSocket(version.webSocketDebuggerUrl);
    await new Promise((r) => (this.ws.onopen = r));
    this.ws.onmessage = (event) => {
      const msg = JSON.parse(event.data);
      if (msg.id && this.waiting.has(msg.id)) {
        const w = this.waiting.get(msg.id);
        this.waiting.delete(msg.id);
        if (msg.error) w.reject(new Error(`${w.method}: ${msg.error.message}`));
        else w.resolve(msg.result);
      } else if (msg.method === 'Runtime.exceptionThrown') {
        const d = msg.params.exceptionDetails;
        exceptions.push(`${this.label}: ${d.exception?.description ?? d.text}`);
      } else if (msg.method === 'Fetch.requestPaused') {
        this.paused.push({ ...msg.params, sessionId: msg.sessionId });
      } else if (msg.method === 'Network.requestWillBeSent') {
        const { url, method, postData } = msg.params.request;
        if (!url.startsWith(BASE) && !url.startsWith('data:') && !url.startsWith('blob:'))
          foreign.push(url);
        if (url.includes('/api/') && method !== 'GET')
          network.push({ browser: this.label, method, path: url.slice(BASE.length), postData });
      }
    };
  }
  rpc(method, params = {}, sessionId) {
    const id = ++this.seq;
    this.ws.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) }));
    return new Promise((resolve, reject) => this.waiting.set(id, { resolve, reject, method }));
  }
  async newPage(token) {
    const { targetId } = await this.rpc('Target.createTarget', { url: 'about:blank' });
    const { sessionId } = await this.rpc('Target.attachToTarget', { targetId, flatten: true });
    const page = new Page(this, sessionId);
    await page.send('Page.enable');
    await page.send('Runtime.enable');
    await page.send('Network.enable');
    await page.send('Accessibility.enable');
    await page.send('Page.addScriptToEvaluateOnNewDocument', {
      source: `localStorage.setItem('gradstudio.token', ${JSON.stringify(token)});`,
    });
    return page;
  }
  async stop() {
    try {
      this.ws?.close();
    } catch {
      // already closed
    }
    this.proc?.kill();
    await sleep(500);
    if (this.profile)
      rmSync(this.profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  }
}

class Page {
  constructor(browser, sessionId) {
    Object.assign(this, { browser, sessionId, label: browser.label });
  }
  send(method, params) {
    return this.browser.rpc(method, params, this.sessionId);
  }
  async eval(expression) {
    const r = await this.send('Runtime.evaluate', {
      expression,
      awaitPromise: true,
      returnByValue: true,
    });
    if (r.exceptionDetails)
      throw new Error(`${expression.slice(0, 120)}: ${r.exceptionDetails.text}`);
    return r.result.value;
  }
  async waitFor(expression, ms = 10000) {
    const end = Date.now() + ms;
    while (Date.now() < end) {
      if (await this.eval(`Boolean(${expression})`)) return true;
      await sleep(50);
    }
    return false;
  }
  async goto(path, width, ready, height = 900) {
    await this.send('Emulation.setDeviceMetricsOverride', {
      width,
      height,
      deviceScaleFactor: 1,
      mobile: false,
    });
    await this.send('Page.navigate', { url: `${BASE}${path}` });
    await sleep(200);
    if (!(await this.waitFor(ready))) throw new Error(`${path} did not render (${width}px)`);
    await sleep(200);
  }
  open(conv, width) {
    return this.goto(`/admin/hoi-thoai?conversationId=${conv}`, width, READY);
  }
  async key(k, { shift = false } = {}) {
    const [code, name, text] = KEYS[k];
    await this.send('Input.dispatchKeyEvent', {
      type: text ? 'keyDown' : 'rawKeyDown',
      key: k,
      code: name,
      windowsVirtualKeyCode: code,
      modifiers: shift ? 8 : 0,
      ...(text ? { text } : {}),
    });
    await this.send('Input.dispatchKeyEvent', {
      type: 'keyUp',
      key: k,
      code: name,
      windowsVirtualKeyCode: code,
      modifiers: shift ? 8 : 0,
    });
    await sleep(60);
  }
  async type(text) {
    await this.send('Input.insertText', { text });
    await sleep(60);
  }
  async click(selector) {
    const p = await this
      .eval(`(() => { const e = document.querySelector(${JSON.stringify(selector)});
      e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);
    for (const type of ['mousePressed', 'mouseReleased'])
      await this.send('Input.dispatchMouseEvent', { type, ...p, button: 'left', clickCount: 1 });
    await sleep(80);
  }
  async shot(name) {
    const { data } = await this.send('Page.captureScreenshot', { format: 'png' });
    save(`shots/${name}.png`, Buffer.from(data, 'base64'));
  }
  // The accessibility-tree node of the focused element (Chrome's tree, not a screen reader).
  async focusedAx() {
    const { result } = await this.send('Runtime.evaluate', {
      expression: 'document.activeElement',
    });
    if (!result.objectId) return null;
    const { nodes } = await this.send('Accessibility.getPartialAXTree', {
      objectId: result.objectId,
      fetchRelatives: false,
    });
    const n = nodes.find((x) => !x.ignored) ?? nodes[0];
    return n
      ? {
          role: n.role?.value ?? null,
          name: n.name?.value ?? null,
          ignored: Boolean(n.ignored),
          focused: n.properties?.find((p) => p.name === 'focused')?.value?.value ?? false,
        }
      : null;
  }
}

// ---------- page expressions ----------
const READY = `document.querySelector('[role=log]') && document.querySelector('.a1-booking')`;
const NARROW = `(() => { const t = document.querySelector('.a1-tabs'); return Boolean(t && t.getClientRects().length && getComputedStyle(t).display !== 'none'); })()`;
// The focused element: geometry, five sample points tested for something drawn over it, a fixed or
// sticky header over it, plus the result the A1 screen shows (newest proposal card, notice, alerts).
const PROBE = `(() => {
  const vw = document.documentElement.clientWidth, vh = window.innerHeight;
  const e = document.activeElement;
  const visible = (r) => { const x0 = Math.max(r.left, 0), x1 = Math.min(r.right, vw), y0 = Math.max(r.top, 0), y1 = Math.min(r.bottom, vh);
    return x1 > x0 && y1 > y0 ? { x0, x1, y0, y1, area: (x1 - x0) * (y1 - y0) } : null; };
  const log = document.querySelector('[role=log]');
  const cards = log ? [...log.querySelectorAll('.a1-proposal')] : [];
  const last = cards.at(-1);
  let card = null;
  if (last) {
    const r = last.getBoundingClientRect(), lr = log.getBoundingClientRect();
    const top = Math.max(r.top, lr.top, 0), bottom = Math.min(r.bottom, lr.bottom, vh);
    card = { text: last.innerText.trim().replace(/\\s+/g, ' ').slice(0, 120), shownPx: Math.max(0, Math.round(bottom - top)), heightPx: Math.round(r.height) };
  }
  const tab = document.querySelector('.a1-tabs button[aria-pressed=true]')?.innerText.trim() ?? null;
  const page = {
    narrow: ${NARROW}, tab, card,
    notice: document.querySelector('.a1-notice')?.innerText.trim() ?? null,
    alerts: [...document.querySelectorAll('[role=alert]')].map((a) => a.innerText.trim()).filter(Boolean),
    success: document.querySelector('.a1-success')?.innerText.trim().replace(/\\s+/g, ' ') ?? null,
    overflowX: document.documentElement.scrollWidth - vw,
    rootFont: getComputedStyle(document.documentElement).fontSize,
  };
  if (!e || e === document.body || e === document.documentElement) return { lost: true, page };
  const r = e.getBoundingClientRect();
  const v = visible(r);
  const covered = [];
  if (v) {
    for (const [fx, fy] of [[0.5, 0.5], [0.1, 0.1], [0.9, 0.1], [0.1, 0.9], [0.9, 0.9]]) {
      const x = v.x0 + (v.x1 - v.x0) * fx, y = v.y0 + (v.y1 - v.y0) * fy;
      const hit = document.elementFromPoint(x, y);
      if (hit && hit !== e && !e.contains(hit) && !hit.contains(e))
        covered.push(hit.tagName.toLowerCase() + (hit.className ? '.' + String(hit.className).split(' ')[0] : ''));
    }
  }
  const header = document.querySelector('header');
  const hs = header ? getComputedStyle(header) : null;
  const hr = header?.getBoundingClientRect();
  const cs = getComputedStyle(e);
  return {
    lost: false, page,
    tag: e.tagName.toLowerCase(), id: e.id || null, role: e.getAttribute('role'),
    ariaLabel: e.getAttribute('aria-label'), href: e.getAttribute('href'),
    text: (e.innerText || e.value || '').trim().replace(/\\s+/g, ' ').slice(0, 80),
    rect: { x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) },
    viewport: { w: vw, h: vh }, inView: Boolean(v), shownFraction: v ? Math.round((v.area / (r.width * r.height)) * 100) / 100 : 0,
    covered, headerOverlap: Boolean(hs && ['fixed', 'sticky'].includes(hs.position) && !header.contains(e) && r.top < hr.bottom && r.bottom > hr.top),
    outline: cs.outlineStyle + ' ' + cs.outlineWidth,
  };
})()`;
const html = `'<!DOCTYPE html>\\n' + document.documentElement.outerHTML`;
const RENDERED = [];
async function saveHtml(page, name) {
  const doc = await page.eval(html);
  if (SECRETS.some((s) => doc.includes(s))) throw new Error(`token in the document ${name}`);
  const file = save(`html/${name}.html.txt`, doc);
  RENDERED.push({ name, file, sha256: sha256(doc) });
}
async function probe(page, name) {
  const p = await page.eval(PROBE);
  const ax = await page.focusedAx();
  save(`probes/${name}.json`, { probe: p, ax });
  save(`ax/${name}.json`, ax);
  await page.shot(name);
  await saveHtml(page, name);
  return { ...p, ax };
}
const onScreen = (p) => !p.lost && p.inView && p.covered.length === 0 && !p.headerOverlap;

// Presses Tab until `until` (an expression on document.activeElement, `e`) is true.
async function tabTo(page, until, { limit = 40, shift = false } = {}) {
  const stops = [];
  for (let i = 0; i < limit; i++) {
    await page.key('Tab', { shift });
    const f = await page.eval(PROBE);
    stops.push(f.lost ? null : { tag: f.tag, id: f.id, text: f.text, inView: f.inView });
    if (await page.eval(`(() => { const e = document.activeElement; return ${until}; })()`))
      return { stops, reached: true };
  }
  return { stops, reached: false };
}
const isId = (id) => `e.id === ${JSON.stringify(id)}`;
const isText = (text) => `e.innerText?.trim() === ${JSON.stringify(text)}`;
const comboState = (id) => `(() => {
  const b = document.getElementById(${JSON.stringify(id)});
  if (!b) return null;
  const active = b.getAttribute('aria-activedescendant');
  return { expanded: b.getAttribute('aria-expanded'), focused: document.activeElement === b,
    value: b.innerText.trim(), active: active ? document.getElementById(active)?.innerText.trim() : null };
})()`;
async function chooseByKeys(page, id, label) {
  await page.eval(`document.getElementById(${JSON.stringify(id)}).focus()`);
  if ((await page.eval(comboState(id))).value.startsWith(label)) return true;
  await page.key('Enter');
  let guard = 0;
  while (!(await page.eval(comboState(id))).active?.startsWith(label) && guard++ < 15)
    await page.key('ArrowDown');
  await page.key('Enter');
  const s = await page.eval(comboState(id));
  return s.value.startsWith(label) && s.expanded === 'false' && s.focused;
}
// The A1 tab is activated with the keyboard; the harness puts focus on it first.
async function viewByKeys(page, label) {
  if (!(await page.eval(NARROW))) return;
  await page.eval(
    `[...document.querySelectorAll('.a1-tabs button')].find(b => b.textContent.trim() === ${JSON.stringify(label)}).focus()`,
  );
  await page.key('Enter');
}
const cardCount = `document.querySelectorAll('[role=log] .a1-proposal').length`;

// Up to the focused Gửi đề xuất vào chat, keys only once the package combobox has focus.
async function readyToSend(page, conv, width, tag) {
  await page.open(conv, width);
  await viewByKeys(page, 'Lịch');
  const pkg = await chooseByKeys(page, 'a1-offer-package', 'Gói Tốt nghiệp Premium');
  const toCheck = await tabTo(page, isText('Kiểm tra lịch'), { limit: 30 });
  await page.key('Enter');
  const checked = await page.waitFor(
    `[...document.querySelectorAll('button')].some(b => b.innerText.trim() === 'Gửi đề xuất vào chat' && !b.disabled)`,
  );
  const toSend = await tabTo(page, isText('Gửi đề xuất vào chat'), { limit: 30 });
  const ok = pkg && toCheck.reached && checked && toSend.reached;
  if (!ok) save(`probes/${tag}-steps.json`, { pkg, toCheck, checked, toSend });
  check(`${tag}: package chosen, Kiểm tra lịch and Gửi đề xuất vào chat reached with keys`, ok);
  return ok;
}

async function sendByKeys(page, conv, width, tag) {
  if (!(await readyToSend(page, conv, width, tag))) return null;
  const before = await page.eval(cardCount);
  await page.key('Enter');
  const done = await page.waitFor(
    `${cardCount} > ${before} && ![...document.querySelectorAll('button')].some(b => b.innerText.trim() === 'Đang gửi…')`,
  );
  await sleep(300);
  const p = await probe(page, `${tag}-after-send`);
  check(
    `${tag}: the new proposal is in the chat`,
    done && /Đang chờ khách trả lời/.test(p.page.card?.text ?? ''),
    p.page.card?.text,
  );
  check(
    `${tag}: after a successful send the focus is on the chat log (role log, AX name "Nội dung hội thoại")`,
    !p.lost && p.role === 'log' && p.ax?.role === 'log' && p.ax?.name === 'Nội dung hội thoại',
    JSON.stringify({ tag: p.tag, role: p.role, ax: p.ax }),
  );
  check(
    `${tag}: the focused log is on screen, not covered at five points, not under a fixed header`,
    onScreen(p),
    JSON.stringify({
      rect: p.rect,
      viewport: p.viewport,
      covered: p.covered,
      header: p.headerOverlap,
    }),
  );
  check(
    `${tag}: the new pending proposal card is visible inside the focused log`,
    (p.page.card?.shownPx ?? 0) > 0,
    JSON.stringify(p.page.card),
  );
  check(`${tag}: no horizontal overflow`, p.page.overflowX <= 0, p.page.overflowX);
  observe(`${tag}: result after send`, {
    focusedName: p.ax?.name,
    narrow: p.page.narrow,
    tab: p.page.tab,
    notice: p.page.notice,
    shownFraction: p.shownFraction,
  });
  return p;
}

async function bookByKeys(page, conv, width, tag, staff) {
  await page.open(conv, width);
  await viewByKeys(page, 'Booking');
  const picks = {};
  for (const [id, label] of Object.entries(staff))
    if (await page.eval(`Boolean(document.getElementById(${JSON.stringify(id)}))`))
      picks[id] = await chooseByKeys(page, id, label);
  const toCreate = await tabTo(page, isText('Tạo booking'), { limit: 15 });
  const enabled = toCreate.reached && (await page.eval(`!document.activeElement.disabled`));
  check(
    `${tag}: staff chosen with keys and Tạo booking reached, enabled`,
    Object.values(picks).every(Boolean) && enabled,
    JSON.stringify({ picks, reached: toCreate.reached }),
  );
  if (!enabled) return null;
  await page.key('Enter');
  const made = await page.waitFor(
    `document.querySelector('.a1-success')?.innerText.includes('GS-')`,
  );
  await sleep(300);
  const p = await probe(page, `${tag}-after-create`);
  const code = p.page.success?.match(/GS-\d+/)?.[0] ?? null;
  check(`${tag}: the booking code is shown`, made && code, p.page.success);
  check(
    `${tag}: after a successful create the focus is on the Xem booking link of that booking`,
    !p.lost &&
      p.tag === 'a' &&
      p.href === `/admin/booking/${code}` &&
      p.ax?.role === 'link' &&
      p.ax?.name === 'Xem booking',
    JSON.stringify({ tag: p.tag, href: p.href, ax: p.ax }),
  );
  check(
    `${tag}: the focused link is on screen, not covered at five points, not under a fixed header`,
    onScreen(p),
    JSON.stringify({
      rect: p.rect,
      viewport: p.viewport,
      covered: p.covered,
      header: p.headerOverlap,
    }),
  );
  check(`${tag}: no horizontal overflow`, p.page.overflowX <= 0, p.page.overflowX);
  observe(`${tag}: result after create`, {
    code,
    narrow: p.page.narrow,
    tab: p.page.tab,
    success: p.page.success,
  });
  return code;
}

async function reachAfterReload(page, conv, width, tag, code) {
  await page.open(conv, width);
  await viewByKeys(page, 'Booking');
  await page.eval(`(document.activeElement?.blur?.(), window.scrollTo(0, 0), true)`);
  const walk = await tabTo(
    page,
    `e.getAttribute('href') === ${JSON.stringify(`/admin/booking/${code}`)}`,
    { limit: 120 },
  );
  const p = await page.eval(PROBE);
  save(`probes/${tag}-reload-walk.json`, walk);
  check(
    `${tag}: after a reload Tab reaches Xem booking (${walk.stops.length} stops), on screen and not covered`,
    walk.reached && onScreen(p),
    JSON.stringify({ reached: walk.reached, covered: p.covered, inView: p.inView }),
  );
}

// ---------- runs ----------
const PROPOSAL_URL = '*/api/admin/conversations/*/proposals';
const PREMIUM_ITEMS = (day) => [
  {
    label: 'Trang điểm',
    resources: ['staff:mai'],
    start: `${day}T13:00:00+07:00`,
    end: `${day}T14:00:00+07:00`,
  },
  {
    label: 'Chụp ảnh',
    resources: ['staff:tuan', 'room:phong-b'],
    start: `${day}T14:00:00+07:00`,
    end: `${day}T16:00:00+07:00`,
  },
];
const STAFF = { 'a1-makeup': 'Mai', 'a1-shoot': 'Tuấn', 'a1-edit': 'Tuấn' };

async function acceptAs(owner, conv, thao) {
  const token = await login(`${owner}@gradstudio.test`);
  const c = await api('GET', `/api/admin/conversations/${conv}`, thao);
  const proposalId = c.body?.conversation?.currentProposal?.proposalId;
  const r = await api('POST', `/api/conversations/${conv}/proposal-answers`, token, {
    proposalId,
    decision: 'accepted',
  });
  check(`setup: ${owner} accepts ${conv} through the customer API`, r.status === 201, r.status);
  return token;
}

async function runFocus(page, tokens) {
  const { thao, hoa } = tokens;
  const moved = await api('POST', '/api/conversations/messages', hoa, {
    kind: 'bookingRequest',
    conversationId: 'conv-offer-accepted',
    text: 'Em muốn đổi sang 09:00 ngày 27/10.',
    request: {
      packageId: null,
      shootType: 'Tốt nghiệp cá nhân',
      preferredStart: '2026-10-27T09:00:00+07:00',
      extras: ['Trang điểm'],
    },
  });
  check(
    'setup: Hoa moves her request (customer API) and the accepted proposal is invalidated',
    moved.status === 201 && moved.body.conversation.currentProposal?.status === 'invalidated',
    moved.status,
  );
  for (const width of [360, 768, 1280])
    await sendByKeys(page, 'conv-offer-accepted', width, `${args.run}-send-${width}`);
  await acceptAs('hoa', 'conv-offer-accepted', thao);
  await acceptAs('linh', 'conv-linh-pending', thao);
  const offer = await api('POST', '/api/admin/conversations/conv-first-reply/proposals', thao, {
    packageId: 'pkg-chan-dung-cv',
    items: [
      {
        label: 'Chụp ảnh',
        resources: ['staff:tuan', 'room:phong-b'],
        start: '2026-10-26T16:00:00+07:00',
        end: '2026-10-26T17:00:00+07:00',
      },
    ],
  });
  check('setup: Thảo proposes on conv-first-reply (API)', offer.status === 201, offer.status);
  await acceptAs('bao', 'conv-first-reply', thao);
  const plan = [
    [360, 'conv-offer-accepted'],
    [768, 'conv-linh-pending'],
    [1280, 'conv-first-reply'],
  ];
  for (const [width, conv] of plan) {
    const tag = `${args.run}-create-${width}`;
    const code = await bookByKeys(page, conv, width, tag, STAFF);
    const api1 = await api('GET', `/api/admin/conversations/${conv}`, thao);
    check(
      `${tag}: the API links ${conv} to the code shown`,
      code && api1.body?.conversation?.bookingCode === code,
      JSON.stringify({ code, api: api1.body?.conversation?.bookingCode }),
    );
    if (code) await reachAfterReload(page, conv, width, tag, code);
  }
}

async function runExtra(browser, tokens) {
  const { thao, hoa } = tokens;
  const conv = 'conv-offer-accepted';
  // 1. Hoa's costume-only change in her own form, keys only.
  const before = (await api('GET', `/api/admin/conversations/${conv}`, thao)).body.conversation;
  const accepted = before.currentProposal;
  const oldRequest = before.messages.findLast((m) => m.kind === 'bookingRequest').request;
  const customer = await browser.newPage(hoa);
  await customer.goto(
    `/yeu-cau?conversationId=${conv}`,
    1280,
    `document.getElementById('yc-text') && [...document.querySelectorAll('input[name=extras]')].some(i => i.checked)`,
  );
  const prefill = await customer.eval(
    `[...document.querySelectorAll('input[name=extras]')].filter(i => i.checked).map(i => i.value)`,
  );
  check(
    'extra-o1: the form opens with the stored extras',
    sameList(prefill, oldRequest.extras),
    JSON.stringify({ prefill, stored: oldRequest.extras }),
  );
  await customer.eval(`(document.activeElement?.blur?.(), window.scrollTo(0, 0), true)`);
  const toBox = await tabTo(customer, `e.type === 'checkbox' && e.value === 'Thuê áo dài'`, {
    limit: 120,
  });
  await customer.key(' ');
  const toText = await tabTo(customer, isId('yc-text'), { limit: 20 });
  await customer.type('Em thuê thêm áo dài, giữ giờ đã chốt ạ.');
  const toSend = await tabTo(customer, isText('Gửi yêu cầu'), { limit: 10 });
  check(
    'extra-o1: Hoa reaches Thuê áo dài, the message and Gửi yêu cầu with Tab',
    toBox.reached && toText.reached && toSend.reached,
  );
  await customer.shot('extra-o1-form-before-send');
  await saveHtml(customer, 'extra-o1-form-before-send');
  await customer.key('Enter');
  const left = await customer.waitFor(`!location.pathname.startsWith('/yeu-cau')`);
  check(
    'extra-o1: the form sends and returns to the chat',
    left,
    await customer.eval('location.pathname'),
  );
  const sent = network.filter((n) => n.path === '/api/conversations/messages').at(-1);
  const body = sent?.postData ? JSON.parse(sent.postData) : null;
  save('network-o1-request.json', body);
  const after = (await api('GET', `/api/admin/conversations/${conv}`, thao)).body.conversation;
  const newRequest = after.messages.findLast((m) => m.kind === 'bookingRequest').request;
  const facts = (r) =>
    ['packageId', 'preferredStart', 'shootType', 'headcount'].map((k) => r[k] ?? null);
  check(
    'extra-o1: the stored request differs only by Thuê áo dài added (same package, time, shoot type, headcount)',
    sameList(newRequest.extras, [...oldRequest.extras, 'Thuê áo dài']) &&
      JSON.stringify(facts(oldRequest)) === JSON.stringify(facts(newRequest)),
    JSON.stringify({ old: oldRequest, new: newRequest }),
  );
  check(
    'extra-o1: the accepted proposal stays accepted (costume-only change)',
    after.currentProposal?.proposalId === accepted.proposalId &&
      after.currentProposal?.status === 'accepted',
    JSON.stringify(after.currentProposal?.status),
  );
  const code = await bookByKeys(
    await adminPage(browser, thao),
    conv,
    1280,
    'extra-o1-create-1280',
    STAFF,
  );
  const booking = code
    ? (await api('GET', `/api/admin/bookings/${code}`, thao)).body?.booking
    : null;
  save('api-o1-booking.json', { accepted, request: newRequest, booking });
  const nonCostume = accepted.extras.filter((x) => !['Thuê áo cử nhân', 'Thuê áo dài'].includes(x));
  const costume = newRequest.extras.filter((x) => ['Thuê áo cử nhân', 'Thuê áo dài'].includes(x));
  check(
    'extra-o1: booking extras = accepted non-costume extras + latest costume extras',
    booking && sameList(booking.extras, [...nonCostume, ...costume]),
    JSON.stringify({ booking: booking?.extras, expected: [...nonCostume, ...costume] }),
  );
  check(
    'extra-o1: booking keeps the accepted price, makeupRequired, headcount and milestones',
    booking &&
      booking.price === accepted.price &&
      booking.makeupRequired === accepted.makeupRequired &&
      (booking.headcount ?? null) === (accepted.headcount ?? null) &&
      JSON.stringify(
        booking.items.map(({ label, resources, start, end }) => ({ label, resources, start, end })),
      ) ===
        JSON.stringify(
          accepted.items.map(({ label, resources, start, end }) => ({
            label,
            resources,
            start,
            end,
          })),
        ),
    JSON.stringify({
      price: booking?.price,
      makeup: booking?.makeupRequired,
      headcount: booking?.headcount,
    }),
  );

  // 2. Create refused after Linh moves her request while Booking is open (360 px).
  const page = await adminPage(browser, thao);
  const linh = await acceptAs('linh', 'conv-linh-pending', thao);
  await page.open('conv-linh-pending', 360);
  await viewByKeys(page, 'Booking');
  for (const [id, label] of Object.entries(STAFF)) await chooseByKeys(page, id, label);
  const move = await api('POST', '/api/conversations/messages', linh, {
    kind: 'bookingRequest',
    conversationId: 'conv-linh-pending',
    text: 'Em muốn đổi sang 09:00 ngày 28/10.',
    request: {
      packageId: 'pkg-tot-nghiep-premium',
      preferredStart: '2026-10-28T09:00:00+07:00',
      extras: ['Trang điểm'],
    },
  });
  const invalidated =
    move.status === 201 && move.body.conversation.currentProposal?.status === 'invalidated';
  check(
    'extra-fail-create: Linh moves her request (API), proposal invalidated',
    invalidated,
    JSON.stringify({ status: move.status, error: move.body?.error }),
  );
  if (!invalidated)
    throw new Error('the refusal case needs an invalidated proposal; not pressing Tạo booking');
  const toCreate = await tabTo(page, isText('Tạo booking'), { limit: 15 });
  await page.key('Enter');
  const refused = await page.waitFor(
    `[...document.querySelectorAll('[role=alert]')].some(a => a.innerText.trim())`,
  );
  await sleep(300);
  const p = await probe(page, 'extra-fail-create-360');
  check(
    'extra-fail-create: Tạo booking reached with keys and the refusal is shown',
    toCreate.reached && refused,
    JSON.stringify(p.page.alerts),
  );
  check(
    'extra-fail-create: no booking link exists and focus did not move to one',
    !(await page.eval(`Boolean(document.querySelector('a[href^="/admin/booking/"]'))`)) &&
      (p.href ?? null) === null,
    JSON.stringify({ tag: p.tag, text: p.text, lost: p.lost }),
  );
  observe('extra-fail-create: focus after the 409', {
    lost: p.lost,
    tag: p.tag,
    text: p.text,
    ax: p.ax,
    alerts: p.page.alerts,
  });
  await viewByKeys(page, 'Chat');
  await sleep(300);
  const q = await page.eval(PROBE);
  check(
    'extra-fail-create: a later move to the Chat tab keeps focus on that tab (no stale focus target)',
    !q.lost && q.text === 'Chat',
    JSON.stringify({ tag: q.tag, text: q.text, role: q.role }),
  );

  // 3. Focus moved by Thảo while the proposal POST is held.
  const held = await adminPage(browser, thao);
  if (await readyToSend(held, 'conv-linh-pending', 1280, 'extra-moved-1280')) {
    await held.send('Fetch.enable', {
      patterns: [{ urlPattern: PROPOSAL_URL, requestStage: 'Request' }],
    });
    const before2 = await held.eval(cardCount);
    await held.key('Enter');
    const pausedReq = await waitPaused(browser);
    await held.click('#a1-search');
    await held.type('Lin');
    const moved2 = await held.eval(PROBE);
    await held.send('Fetch.continueRequest', { requestId: pausedReq.requestId });
    await held.send('Fetch.disable');
    const done = await held.waitFor(
      `${cardCount} > ${before2} && ![...document.querySelectorAll('button')].some(b => b.innerText.trim() === 'Đang gửi…')`,
    );
    await sleep(400);
    const p2 = await probe(held, 'extra-moved-1280-after-release');
    check(
      'extra-moved-1280: the held POST was released unchanged and the proposal is in the chat',
      Boolean(pausedReq) && done,
    );
    check(
      'extra-moved-1280: focus the Admin moved to Tìm khách hàng during the request stays there',
      moved2.id === 'a1-search' && p2.id === 'a1-search',
      JSON.stringify({
        during: { id: moved2.id },
        after: { tag: p2.tag, id: p2.id, role: p2.role, ax: p2.ax },
      }),
    );
  }

  // 4. The proposal POST fails (network) at 1280 px.
  const failing = await adminPage(browser, thao);
  if (await readyToSend(failing, 'conv-linh-pending', 1280, 'extra-network-1280')) {
    await failing.send('Fetch.enable', {
      patterns: [{ urlPattern: PROPOSAL_URL, requestStage: 'Request' }],
    });
    const before3 = await failing.eval(cardCount);
    await failing.key('Enter');
    const pausedReq = await waitPaused(browser);
    await failing.send('Fetch.failRequest', {
      requestId: pausedReq.requestId,
      errorReason: 'ConnectionFailed',
    });
    await failing.send('Fetch.disable');
    await failing.waitFor(
      `[...document.querySelectorAll('[role=alert]')].some(a => a.innerText.trim())`,
    );
    await sleep(400);
    const p3 = await probe(failing, 'extra-network-1280-after-failure');
    check(
      'extra-network-1280: after a failed send no proposal is added and focus is not moved to the chat log',
      (await failing.eval(cardCount)) === before3 && p3.role !== 'log',
      JSON.stringify({
        tag: p3.tag,
        id: p3.id,
        text: p3.text,
        lost: p3.lost,
        alerts: p3.page.alerts,
      }),
    );
    observe('extra-network-1280: focus after the failure', {
      lost: p3.lost,
      tag: p3.tag,
      text: p3.text,
      ax: p3.ax,
    });
  }

  // 5. Another conversation selected while the POST is held.
  const switching = await adminPage(browser, thao);
  if (await readyToSend(switching, 'conv-linh-pending', 1280, 'extra-switch-1280')) {
    await switching.send('Fetch.enable', {
      patterns: [{ urlPattern: PROPOSAL_URL, requestStage: 'Request' }],
    });
    await switching.key('Enter');
    const pausedReq = await waitPaused(browser);
    const other = await switching.eval(
      `[...document.querySelectorAll('.a1-thread-list button')].findIndex(b => b.getAttribute('aria-current') !== 'true')`,
    );
    await switching.click(`.a1-thread-list li:nth-child(${other + 1}) button`);
    await switching.waitFor(`!location.search.includes('conv-linh-pending')`);
    const clicked = await switching.eval(`location.search`);
    await switching.send('Fetch.continueRequest', { requestId: pausedReq.requestId });
    await switching.send('Fetch.disable');
    await sleep(1200);
    const p4 = await probe(switching, 'extra-switch-1280-after-release');
    check(
      'extra-switch-1280: after release, focus is not pulled into the newly selected conversation',
      p4.role !== 'log' && !(p4.tag === 'a' && p4.text === 'Xem booking'),
      JSON.stringify({ now: clicked, tag: p4.tag, role: p4.role, text: p4.text, lost: p4.lost }),
    );
    observe('extra-switch-1280: focus after release', {
      now: clicked,
      lost: p4.lost,
      tag: p4.tag,
      ariaLabel: p4.ariaLabel,
      ax: p4.ax,
    });
  }
}

// ---------- guard: the eight required cases ----------
const BOOKINGS_URL = '*/api/admin/bookings';
const LIST_CLOSED = `(() => { const t = document.querySelector('.a1-toggle'); return Boolean(t && t.getClientRects().length && t.getAttribute('aria-expanded') === 'false'); })()`;

// Up to the focused, enabled Tạo booking, keys only once the first combobox has focus.
async function readyToBook(page, conv, width, tag) {
  await page.open(conv, width);
  await viewByKeys(page, 'Booking');
  const picks = {};
  for (const [id, label] of Object.entries(STAFF))
    if (await page.eval(`Boolean(document.getElementById(${JSON.stringify(id)}))`))
      picks[id] = await chooseByKeys(page, id, label);
  const toCreate = await tabTo(page, isText('Tạo booking'), { limit: 15 });
  const ok =
    Object.values(picks).every(Boolean) &&
    toCreate.reached &&
    (await page.eval(`!document.activeElement.disabled`));
  check(
    `${tag}: staff chosen with keys, Tạo booking reached and enabled`,
    ok,
    JSON.stringify(picks),
  );
  return ok;
}

// Enter on the focused action; the answer of the POST is held at the response stage while `act`
// runs, then released unchanged. Returns Express's status and the focus during the hold.
async function holdAnswer(page, browser, pattern, act) {
  browser.paused.length = 0;
  await page.send('Fetch.enable', {
    patterns: [{ urlPattern: pattern, requestStage: 'Response' }],
  });
  await page.key('Enter');
  const paused = await waitPaused(browser);
  await sleep(300);
  const during = await page.eval(PROBE);
  await act();
  const afterAct = await page.eval(PROBE);
  let released = 'Fetch.continueResponse';
  try {
    await page.send('Fetch.continueResponse', { requestId: paused.requestId });
  } catch {
    released = 'Fetch.continueRequest';
    await page.send('Fetch.continueRequest', { requestId: paused.requestId });
  }
  await page.send('Fetch.disable');
  return {
    stage: 'response',
    method: paused.request.method,
    path: paused.request.url.slice(BASE.length),
    status: paused.responseStatusCode,
    released,
    during: { lost: during.lost, tag: during.tag, id: during.id, text: during.text },
    afterAct: { lost: afterAct.lost, id: afterAct.id },
  };
}

async function moveToSearch(page) {
  if (await page.eval(LIST_CLOSED)) await page.click('.a1-toggle');
  await page.click('#a1-search');
  await page.type('Li');
}

async function guardCase(browser, page, { action, width, mode, conv, thao }) {
  const tag = `guard-${action}-${width}-${mode}`;
  const ready =
    action === 'send'
      ? await readyToSend(page, conv, width, tag)
      : await readyToBook(page, conv, width, tag);
  if (!ready) return;
  const before = await page.eval(cardCount);
  const hold = await holdAnswer(
    page,
    browser,
    action === 'send' ? PROPOSAL_URL : BOOKINGS_URL,
    mode === 'moved' ? () => moveToSearch(page) : async () => {},
  );
  const done = await page.waitFor(
    action === 'send'
      ? `${cardCount} > ${before} && ![...document.querySelectorAll('button')].some(b => b.innerText.trim() === 'Đang gửi…')`
      : `document.querySelector('.a1-success')?.innerText.includes('GS-')`,
  );
  await sleep(400);
  if (mode === 'moved') await page.type('nh');
  const p = await probe(page, tag);
  save(`probes/${tag}-hold.json`, hold);
  const apiConv = (await api('GET', `/api/admin/conversations/${conv}`, thao)).body?.conversation;
  const code = p.page.success?.match(/GS-\d+/)?.[0] ?? null;
  check(
    `${tag}: Express answered 201 to the held ${hold.method} ${hold.path}, released unchanged, and the result is shown`,
    hold.status === 201 && done,
    JSON.stringify({ status: hold.status, released: hold.released, done }),
  );
  if (action === 'send')
    check(
      `${tag}: the API has the new proposal as current and pending`,
      apiConv?.currentProposal?.status === 'pending',
      apiConv?.currentProposal?.status,
    );
  else
    check(
      `${tag}: the API links ${conv} to the code shown`,
      code && apiConv?.bookingCode === code,
      JSON.stringify({ shown: code, api: apiConv?.bookingCode }),
    );
  if (mode === 'moved') {
    const value = await page.eval(`document.getElementById('a1-search')?.value ?? null`);
    check(
      `${tag}: focus moved to Tìm khách hàng during the request stays there; typing on gives "Linh" with no second click`,
      hold.afterAct.id === 'a1-search' && p.id === 'a1-search' && value === 'Linh',
      JSON.stringify({ during: hold.during, after: { tag: p.tag, id: p.id, role: p.role }, value }),
    );
  } else {
    const target =
      action === 'send'
        ? !p.lost && p.role === 'log' && p.ax?.role === 'log' && p.ax?.name === 'Nội dung hội thoại'
        : !p.lost &&
          p.tag === 'a' &&
          p.href === `/admin/booking/${code}` &&
          p.ax?.role === 'link' &&
          p.ax?.name === 'Xem booking';
    check(
      `${tag}: waiting at the action, focus goes to ${action === 'send' ? 'the chat log' : 'Xem booking of the new booking'}`,
      target,
      JSON.stringify({ during: hold.during, tag: p.tag, role: p.role, href: p.href, ax: p.ax }),
    );
    check(
      `${tag}: the focused target is on screen, not covered at five points, not under a fixed header`,
      onScreen(p),
      JSON.stringify({
        rect: p.rect,
        viewport: p.viewport,
        covered: p.covered,
        header: p.headerOverlap,
      }),
    );
  }
  observe(`${tag}: hold and result`, {
    hold,
    focus: { tag: p.tag, id: p.id, role: p.role, ax: p.ax },
  });
}

async function runGuard(browser, page, tokens) {
  const { thao, hoa } = tokens;
  const moved = await api('POST', '/api/conversations/messages', hoa, {
    kind: 'bookingRequest',
    conversationId: 'conv-offer-accepted',
    text: 'Em muốn đổi sang 09:00 ngày 27/10.',
    request: {
      packageId: null,
      shootType: 'Tốt nghiệp cá nhân',
      preferredStart: '2026-10-27T09:00:00+07:00',
      extras: ['Trang điểm'],
    },
  });
  check(
    'setup: Hoa moves her request (customer API) and the accepted proposal is invalidated',
    moved.status === 201 && moved.body.conversation.currentProposal?.status === 'invalidated',
    moved.status,
  );
  for (const width of [360, 1280])
    for (const mode of ['wait', 'moved'])
      await guardCase(browser, page, {
        action: 'send',
        width,
        mode,
        conv: 'conv-offer-accepted',
        thao,
      });
  await acceptAs('hoa', 'conv-offer-accepted', thao);
  await acceptAs('linh', 'conv-linh-pending', thao);
  for (const [conv, owner, body] of [
    [
      'conv-first-reply',
      'bao',
      {
        packageId: 'pkg-chan-dung-cv',
        items: [
          {
            label: 'Chụp ảnh',
            resources: ['staff:tuan', 'room:phong-b'],
            start: '2026-10-26T16:00:00+07:00',
            end: '2026-10-26T17:00:00+07:00',
          },
        ],
      },
    ],
    [
      'conv-reschedule-offer',
      'phuc',
      { packageId: 'pkg-tot-nghiep-premium', items: PREMIUM_ITEMS('2026-10-29') },
    ],
  ]) {
    const r = await api('POST', `/api/admin/conversations/${conv}/proposals`, thao, body);
    check(
      `setup: Thảo proposes on ${conv} (API)`,
      r.status === 201,
      JSON.stringify(r.body?.error ?? r.status),
    );
    await acceptAs(owner, conv, thao);
  }
  const plan = [
    [360, 'wait', 'conv-offer-accepted'],
    [360, 'moved', 'conv-linh-pending'],
    [1280, 'wait', 'conv-first-reply'],
    [1280, 'moved', 'conv-reschedule-offer'],
  ];
  for (const [width, mode, conv] of plan)
    await guardCase(browser, page, { action: 'create', width, mode, conv, thao });
}

async function waitPaused(browser, ms = 8000) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    const p = browser.paused.shift();
    if (p) return p;
    await sleep(25);
  }
  throw new Error('the proposal POST was not seen');
}
const adminPages = new Map();
async function adminPage(browser, token) {
  if (!adminPages.has(browser)) adminPages.set(browser, await browser.newPage(token));
  return adminPages.get(browser);
}

// ---------- Nu ----------
function runVnu() {
  if (!args.vnu) {
    observe('Nu HTML Checker', 'not run: no --vnu');
    return;
  }
  const version = spawnSync(args.java, ['-jar', args.vnu, '--version'], { encoding: 'utf8' });
  const javaVersion = spawnSync(args.java, ['-version'], { encoding: 'utf8' });
  const run = spawnSync(
    args.java,
    ['-jar', args.vnu, '--format', 'json', '--html', ...RENDERED.map((d) => d.file)],
    { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 },
  );
  let messages;
  try {
    messages = JSON.parse(run.stderr || run.stdout).messages;
  } catch {
    check('Nu: output readable', false, String(run.stderr || run.error || '').slice(0, 300));
    return;
  }
  const errors = messages.filter((m) => m.type === 'error');
  const warnings = messages.filter((m) => m.subType === 'warning');
  save('w3c.json', {
    vnu: version.stdout.trim(),
    vnuSha256: sha256(readFileSync(args.vnu)),
    java: (javaVersion.stderr || javaVersion.stdout).split('\n')[0].trim(),
    documents: RENDERED.map(({ name, sha256: hash }) => ({ name, sha256: hash })),
    messages: messages.map((m) => ({ ...m, url: m.url?.split(/[\\/]/).pop() })),
  });
  check(
    `Nu: ${RENDERED.length} rendered documents, ${errors.length} errors (${warnings.length} warnings)`,
    errors.length === 0,
    errors
      .slice(0, 3)
      .map((e) => `${e.url?.split(/[\\/]/).pop()}: ${e.message}`)
      .join(' | '),
  );
}

// ---------- main ----------
async function main() {
  for (const [name, port] of [
    ['preview', PORT],
    ['DevTools', CDP],
  ])
    if (!(await portFree(port))) throw new Error(`${name} port ${port} is in use`);
  rmSync(OUT, { recursive: true, force: true });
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
  const browser = new Browser(args.run, CDP, args.run === 'text-200' ? 32 : 0);
  const env = { run: args.run, node: process.version, build: args.build };
  try {
    for (let i = 0; i < 150; i++) {
      try {
        if ((await fetch(BASE)).ok) break;
      } catch {
        await sleep(100);
      }
    }
    env.buildIndexSha256 = sha256(readFileSync(join(args.build, 'index.html')));
    const thao = await login('thao@gradstudio.test');
    const hoa = await login('hoa@gradstudio.test');
    const start = await api('GET', '/api/admin/conversations/conv-offer-accepted', thao);
    const fresh =
      start.status === 200 &&
      start.body.conversation.currentProposal?.status === 'accepted' &&
      !start.body.conversation.bookingCode;
    check(
      'setup: conv-offer-accepted is accepted with no booking (fresh seed)',
      fresh,
      start.status,
    );
    if (!fresh) throw new Error('Run setup.mjs (fresh seed) and restart Express first');
    await browser.start();
    env.chrome = browser.version;
    const page = await adminPage(browser, thao);
    await page.open('conv-offer-accepted', 1280);
    const font = await page.eval(`getComputedStyle(document.documentElement).fontSize`);
    check(
      `text size: root font size is ${args.run === 'text-200' ? 32 : 16} px from the Chrome profile`,
      font === (args.run === 'text-200' ? '32px' : '16px'),
      font,
    );
    if (args.run === 'extra') await runExtra(browser, { thao, hoa });
    else if (args.run === 'guard') await runGuard(browser, page, { thao, hoa });
    else await runFocus(page, { thao, hoa });
  } catch (err) {
    check('run completed', false, err.stack ?? err.message);
  } finally {
    check('no page exceptions', exceptions.length === 0, exceptions.join(' | '));
    check('no request to another host', foreign.length === 0, foreign.slice(0, 5).join(' '));
    await browser.stop();
    preview.kill();
  }
  save(
    'network.json',
    network.map(({ browser: b, method, path }) => ({ browser: b, method, path })),
  );
  runVnu();
  const failed = results.filter((r) => !r.ok);
  save('results.json', {
    environment: env,
    passed: results.length - failed.length,
    total: results.length,
    results,
    observations,
    rendered: RENDERED.map(({ name, sha256: hash }) => ({ name, sha256: hash })),
  });
  console.info(`\n${results.length - failed.length}/${results.length} checks passed`);
  process.exitCode = failed.length ? 1 : 0;
}

main().catch((e) => {
  console.error(e);
  process.exit(2);
});
