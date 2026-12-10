// Customer PO 36 through the real F3/F6 screens on Express: Hoa changes her request on /yeu-cau,
// follows the app's own navigation to /chat, and later accepts Thảo's new proposal with Đồng ý.
//
// Node built-ins only. Headless Chrome is driven over the DevTools protocol (global WebSocket); the
// built client is served by the repo's own `vite preview`, whose /api proxy reaches Express on
// localhost:3001 (client/vite.config.js). No package, no request mock, no request to another host.
//
//   node --env-file=server/.env checks/customer-po36-ui/setup.mjs <abs upload dir>
//   # Express on :3001 against that database (see checks/customer-po36-ui/README.md)
//   node checks/customer-po36-ui/customer-po36-ui.browser.mjs --scenario change|costume \
//     --build <abs vite build> [--vnu <abs vnu.jar> --java <java>] [--out <dir>] \
//     [--port 5299] [--cdp-port 9433] [--chrome <path>]
//
// Each scenario needs its own fresh seed (it refuses to start otherwise):
//   change   Hoa, on /yeu-cau reached from her chat, keeps everything of her latest request but
//            moves it from 26/10 to 27/10 09:00 (keyboard only, 1280 px). The chat must show the
//            agreement as ended. Thảo (A1, own profile) sends a new proposal; Hoa presses Tải tin
//            mới and Đồng ý (keyboard, 360 px, Enter pressed twice); a stale tab of Hoa presses
//            Đồng ý on the old view (the server's 409 path); Thảo creates the booking; Hoa reloads.
//   costume  Hoa adds Thuê áo cử nhân to the same request (keyboard, 360 px), then sends it
//            again without the costume (keyboard, 1280 px). The agreement must stay. No booking.
//   text-size  (added for the F5 layout fix of 10/12/2026) The same change of request and new
//            proposal as `change`; at each state (invalidated, pending, accepted, booked) the
//            chat at 360/768/1280 px with Chrome text at 16 and 32 px: layout, the box on screen
//            at the newest message, Tab and Shift+Tab with every stop on screen and not covered.
//            At 32 px and 360 px Hoa accepts with keys (a successful Đồng ý), sends a message,
//            pages down with PageDown and opens Chi tiết; the 32 px chat is also reloaded.
//
// UI actions are CDP input events (Input.dispatchKeyEvent, Input.insertText, mouse events) on the
// real pages. Sign-in is the UI form of /dang-nhap, reached through the route guard. The API is
// called by the harness only to read state (GET with the token the UI sign-in stored), never to
// change it; results.json tags those as `api-inspect`.
//
// Three Chrome processes with their own temporary profiles: `customer` (default text size),
// `customer-text-200` (Chrome's font-size setting at 32 px in its Preferences file) and `admin`.
// Output (--out, default checks/customer-po36-ui/results/<scenario>): results.json, network.json
// (the customer's API requests, sanitised: no header, no sign-in body, no token), api/*.json
// (state read for comparison), html/*.html.txt (customer documents, for Nu), ax/*.json,
// keyboard/*.json, shots/*.png, w3c.json. Run `npx prettier --write <out>/**/*.json` afterwards.
/* global process, Buffer, console, fetch, URLSearchParams, WebSocket -- Node 22 globals; eslint.config.js gives Node globals only to root, mock and server files. */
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
    scenario: { type: 'string' },
    build: { type: 'string' },
    client: { type: 'string', default: join(here, '..', '..', 'client') },
    out: { type: 'string' },
    port: { type: 'string', default: process.env.CU_PREVIEW_PORT ?? '5299' },
    'cdp-port': { type: 'string', default: process.env.CU_CDP_PORT ?? '9433' },
    chrome: { type: 'string', default: process.env.CHROME_PATH },
    vnu: { type: 'string' },
    java: { type: 'string', default: 'java' },
  },
});
const SCENARIO = args.scenario;
if (!['change', 'costume', 'text-size'].includes(SCENARIO))
  throw new Error('--scenario change|costume|text-size');
if (!args.build || !isAbsolute(args.build) || !existsSync(join(args.build, 'index.html')))
  throw new Error('--build must be the absolute folder of a vite build (index.html inside)');
const OUT = resolve(args.out ?? join(here, 'results', SCENARIO));
const PORT = Number(args.port);
const CDP = Number(args['cdp-port']);
const BASE = `http://127.0.0.1:${PORT}`;
const CONV = 'conv-offer-accepted';
const OLD_PROPOSAL = 'prop-offer-accepted';
const CHAT = `/chat?conversationId=${CONV}`;
const A1 = `/admin/hoi-thoai?conversationId=${CONV}`;
const REASON = 'Khách đã gửi yêu cầu đổi giờ';
const PASSWORD = 'demo1234'; // the demo password of FRONTEND.md
const CHROME =
  args.chrome ??
  [
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    '/usr/bin/google-chrome',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  ].find((p) => existsSync(p));
if (!CHROME) throw new Error('No Chrome found: pass --chrome or CHROME_PATH');

// ---------- results ----------
const results = [];
const observations = [];
// kind: 'ui' (what a page shows or does after CDP input), 'api-inspect' (a GET by the harness),
// 'setup', 'env'.
function check(kind, name, ok, detail = '') {
  results.push({ kind, name, ok: Boolean(ok), detail: String(detail).slice(0, 800) });
  console.info(
    `${ok ? 'PASS' : 'FAIL'} [${kind}] ${name}${detail ? ` — ${String(detail).slice(0, 240)}` : ''}`,
  );
}
function observe(name, value) {
  observations.push({ name, value });
  console.info(`NOTE ${name}: ${String(JSON.stringify(value)).slice(0, 300)}`);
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
const SECRETS = [];

function portFree(port) {
  return new Promise((done) => {
    const s = createServer();
    s.once('error', () => done(false));
    s.listen(port, '127.0.0.1', () => s.close(() => done(true)));
  });
}

// ---------- API inspection (GET only, through the preview's proxy) ----------
async function inspectApi(path, token) {
  const res = await fetch(`${BASE}${path}`, { headers: { Authorization: `Bearer ${token}` } });
  let body = null;
  try {
    body = await res.json();
  } catch {
    // not JSON
  }
  return { status: res.status, body };
}
// The parts of a conversation detail that matter here, without anything personal beyond it.
function shape(conversation) {
  if (!conversation) return null;
  return {
    conversationId: conversation.conversationId,
    status: conversation.status,
    bookingCode: conversation.bookingCode,
    currentProposal: conversation.currentProposal,
    messages: conversation.messages,
  };
}

// ---------- CDP ----------
const KEYS = {
  Tab: [9, 'Tab'],
  Enter: [13, 'Enter', '\r'],
  ' ': [32, 'Space', ' '],
  Escape: [27, 'Escape'],
  ArrowDown: [40, 'ArrowDown'],
  ArrowUp: [38, 'ArrowUp'],
  PageDown: [34, 'PageDown'], // added for the text-size scenario
};
const exceptions = [];
const foreign = [];
// The customer's API traffic (both customer profiles), sanitised.
const network = [];

class Browser {
  constructor(label, port, fontPx) {
    Object.assign(this, { label, port, fontPx, seq: 0, waiting: new Map(), requests: new Map() });
  }
  async start() {
    this.profile = mkdtempSync(join(tmpdir(), `customer-po36-${this.label}-`));
    if (this.fontPx) {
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
    this.ws.onmessage = (event) => this.onMessage(JSON.parse(event.data));
  }
  onMessage(msg) {
    if (msg.id && this.waiting.has(msg.id)) {
      const w = this.waiting.get(msg.id);
      this.waiting.delete(msg.id);
      if (msg.error) w.reject(new Error(`${w.method}: ${msg.error.message}`));
      else w.resolve(msg.result);
      return;
    }
    const p = msg.params;
    if (msg.method === 'Runtime.exceptionThrown') {
      const d = p.exceptionDetails;
      exceptions.push(`${this.label}: ${d.exception?.description ?? d.text}`);
    } else if (msg.method === 'Network.requestWillBeSent') {
      const url = p.request.url;
      if (!url.startsWith(BASE) && !url.startsWith('data:') && !url.startsWith('blob:'))
        foreign.push(url);
      if (url.startsWith(`${BASE}/api/`)) {
        const path = url.slice(BASE.length);
        const entry = {
          profile: this.label,
          method: p.request.method,
          path,
          at: Date.now(),
          status: null,
        };
        // Only the conversation writes keep their body: never the sign-in body (password).
        if (p.request.method === 'POST' && path.startsWith('/api/conversations')) {
          try {
            entry.requestBody = JSON.parse(p.request.postData ?? 'null');
          } catch {
            entry.requestBody = '(unreadable)';
          }
        }
        this.requests.set(p.requestId, { entry, sessionId: msg.sessionId });
        if (this.label !== 'admin') network.push(entry);
      }
    } else if (msg.method === 'Network.responseReceived') {
      const r = this.requests.get(p.requestId);
      if (r) r.entry.status = p.response.status;
    } else if (msg.method === 'Network.loadingFinished') {
      const r = this.requests.get(p.requestId);
      if (r && r.entry.requestBody !== undefined) {
        this.rpc('Network.getResponseBody', { requestId: p.requestId }, r.sessionId)
          .then(({ body }) => {
            const json = JSON.parse(body);
            r.entry.response = json.conversation
              ? {
                  conversationId: json.conversation.conversationId,
                  status: json.conversation.status,
                  bookingCode: json.conversation.bookingCode,
                  currentProposal: json.conversation.currentProposal,
                  messageCount: json.conversation.messages?.length,
                  lastMessage: json.conversation.messages?.at(-1),
                }
              : json;
          })
          .catch((e) => (r.entry.response = `(not read: ${e.message})`));
      }
    }
  }
  rpc(method, params = {}, sessionId) {
    const id = ++this.seq;
    this.ws.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) }));
    return new Promise((resolve, reject) => this.waiting.set(id, { resolve, reject, method }));
  }
  async newPage() {
    const { targetId } = await this.rpc('Target.createTarget', { url: 'about:blank' });
    const { sessionId } = await this.rpc('Target.attachToTarget', { targetId, flatten: true });
    const page = new Page(this, sessionId, targetId);
    await page.send('Page.enable');
    await page.send('Runtime.enable');
    await page.send('Network.enable');
    await page.send('Accessibility.enable');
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
  constructor(browser, sessionId, targetId) {
    Object.assign(this, { browser, sessionId, targetId, label: browser.label, width: 1280 });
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
      try {
        if (await this.eval(`Boolean(${expression})`)) return true;
      } catch {
        // the document is changing
      }
      await sleep(50);
    }
    return false;
  }
  async size(width, height = 900) {
    this.width = width;
    await this.send('Emulation.setDeviceMetricsOverride', {
      width,
      height,
      deviceScaleFactor: 1,
      mobile: false,
    });
  }
  // A direct visit (typed URL): a new document.
  async goto(path, ready, width = this.width) {
    await this.size(width);
    await this.send('Page.navigate', { url: `${BASE}${path}` });
    await sleep(200);
    if (ready && !(await this.waitFor(ready)))
      throw new Error(`${path} did not render (${this.label}, ${width}px)`);
    await sleep(200);
  }
  path() {
    return this.eval('location.pathname + location.search');
  }
  async key(k, { shift = false, pause = 60 } = {}) {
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
    if (pause) await sleep(pause);
  }
  // Digits and ASCII letters as key presses (the segments of native date and time inputs).
  async typeKeys(text) {
    for (const ch of text) {
      const upper = ch.toUpperCase();
      const code = /\d/.test(ch) ? `Digit${ch}` : `Key${upper}`;
      const vk = upper.charCodeAt(0);
      await this.send('Input.dispatchKeyEvent', {
        type: 'keyDown',
        key: ch,
        code,
        windowsVirtualKeyCode: vk,
        text: ch,
      });
      await this.send('Input.dispatchKeyEvent', {
        type: 'keyUp',
        key: ch,
        code,
        windowsVirtualKeyCode: vk,
      });
      await sleep(40);
    }
  }
  // Text as an input method commits it (Vietnamese letters have no single key).
  async insertText(text) {
    await this.send('Input.insertText', { text });
    await sleep(80);
  }
  // A real mouse click in the middle of the element that `expr` returns.
  async click(expr) {
    const box = await this.eval(`(() => {
      const e = ${expr};
      if (!e) return null;
      e.scrollIntoView({ block: 'center' });
      const r = e.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    })()`);
    if (!box) throw new Error(`nothing to click: ${expr.slice(0, 120)}`);
    for (const type of ['mouseMoved', 'mousePressed', 'mouseReleased'])
      await this.send('Input.dispatchMouseEvent', {
        type,
        x: box.x,
        y: box.y,
        button: 'left',
        clickCount: type === 'mouseMoved' ? 0 : 1,
      });
    await sleep(150);
  }
  async shot(name) {
    const { data } = await this.send('Page.captureScreenshot', { format: 'png' });
    save(`${name}.png`, Buffer.from(data, 'base64'));
  }
  async history() {
    return this.send('Page.getNavigationHistory');
  }
  async historyGo(delta, ready) {
    const h = await this.history();
    const entry = h.entries[h.currentIndex + delta];
    await this.send('Page.navigateToHistoryEntry', { entryId: entry.id });
    await sleep(300);
    if (ready) await this.waitFor(ready);
    await sleep(200);
  }
  async reload(ready) {
    await this.send('Page.reload', {});
    await sleep(300);
    if (ready && !(await this.waitFor(ready))) throw new Error('did not render after reload');
    await sleep(200);
  }
}

// ---------- page expressions ----------
const CHAT_READY = `document.querySelector('[role=log] .cu-messages') && document.querySelector('h1')`;
const FORM_READY = `document.getElementById('yc-text') && document.getElementById('yc-pkg-0')`;
const A1_READY = `document.querySelector('[role=log]') && document.querySelector('.a1-booking')`;
const by = (sel) => `document.querySelector(${JSON.stringify(sel)})`;
const button = (text, scope = 'document') =>
  `[...${scope}.querySelectorAll('button')].find(b => b.innerText.trim() === ${JSON.stringify(text)})`;

// What the customer's chat shows: one object per proposal or request card, the bubbles, the
// thread's header, the list row of this thread and the focused element.
const CHAT_STATE = `(() => {
  const text = (e) => (e?.innerText ?? '').trim().replace(/\\s+/g, ' ');
  const pane = document.querySelector('.cu-pane');
  const cards = [...document.querySelectorAll('[role=log] .cu-card')].map((c) => ({
    title: (c.querySelector('.cu-card-title')?.textContent ?? '').trim(), // textContent: the CSS upper-cases innerText
    pill: text(c.querySelector('.cu-pill')) || null,
    text: text(c),
    buttons: [...c.querySelectorAll('button')].map((b) => ({ text: text(b), disabled: b.disabled })),
    error: text(c.querySelector('.cu-card-error')) || null,
  }));
  const row = [...document.querySelectorAll('#cu-side a')].find((a) => a.getAttribute('href')?.includes(${JSON.stringify(CONV)}));
  const a = document.activeElement;
  return {
    path: location.pathname + location.search,
    h1: text(document.querySelector('h1')),
    title: text(document.getElementById('cu-thread-title')),
    statusChip: text(document.querySelector('.cu-pane-status')),
    headerLine: text(document.querySelector('.cu-pane-heading p')),
    bookingLink: document.querySelector('.cu-pane-heading a')?.getAttribute('href') ?? null,
    notice: text(document.querySelector('.cu-notice')),
    cards,
    bubbles: [...document.querySelectorAll('[role=log] .cu-bubble')].map(text),
    agreedNote: text(document.querySelector('[role=log] .cu-note')) || null,
    listRow: row ? text(row) : null,
    paneText: text(pane),
    focus: a && a !== document.body ? { tag: a.tagName.toLowerCase(), id: a.id || null, role: a.getAttribute('role'), text: text(a).slice(0, 80) } : null,
  };
})()`;

const FOCUS = `(() => {
  const e = document.activeElement;
  if (!e || e === document.body || e === document.documentElement) return null;
  const r = e.getBoundingClientRect();
  const vw = document.documentElement.clientWidth, vh = window.innerHeight;
  const x0 = Math.max(r.left, 0), x1 = Math.min(r.right, vw), y0 = Math.max(r.top, 0), y1 = Math.min(r.bottom, vh);
  const inView = x1 > x0 && y1 > y0;
  let coveredBy = null;
  if (inView) {
    const hit = document.elementFromPoint((x0 + x1) / 2, (y0 + y1) / 2);
    if (hit && hit !== e && !e.contains(hit) && !hit.contains(e) && !(e.labels && [...e.labels].some(l => l.contains(hit))))
      coveredBy = hit.tagName.toLowerCase() + (hit.className ? '.' + String(hit.className).split(' ')[0] : '');
  }
  return {
    tag: e.tagName.toLowerCase(), id: e.id || null, type: e.getAttribute('type'), role: e.getAttribute('role'),
    name: (e.getAttribute('aria-label') || e.innerText || e.value || '').trim().replace(/\\s+/g, ' ').slice(0, 60),
    rect: { x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) },
    inView, coveredBy,
  };
})()`;
// Added after the baseline (fix run): the focused element and the card that holds it, to check
// where focus goes after an answer. index: the card's position among the proposal cards.
const FOCUS_CARD = `(() => {
  const e = document.activeElement;
  if (!e || e === document.body || e === document.documentElement) return null;
  const card = e.closest('.cu-card');
  const proposals = [...document.querySelectorAll('[role=log] .cu-card')].filter((c) => (c.querySelector('.cu-card-title')?.textContent ?? '').trim() === 'Đề xuất lịch chụp');
  return {
    tag: e.tagName.toLowerCase(), role: e.getAttribute('role'), className: e.className || null,
    text: (e.textContent ?? '').trim().replace(/\\s+/g, ' ').slice(0, 80),
    cardPill: card ? (card.querySelector('.cu-pill')?.textContent ?? '').trim() : null,
    index: card ? proposals.indexOf(card) : -1, count: proposals.length,
  };
})()`;
const OVERFLOW = `(() => { const cw = document.documentElement.clientWidth; return { cw, over: document.documentElement.scrollWidth - cw }; })()`;
// Cards whose content is wider than the card (text cut or pushed out).
const CLIPPED = `[...document.querySelectorAll('.cu-card, .cu-pane-head, .cu-notice')].filter(e => e.scrollWidth > e.clientWidth + 1).map(e => e.className.split(' ')[0])`;

// ---------- keyboard ----------
async function tabTo(page, until, { limit = 60, shift = false, fromTop = false } = {}) {
  if (fromTop)
    await page.eval(
      `(document.activeElement?.blur?.(), window.scrollTo(0, 0), document.body.focus(), true)`,
    );
  const stops = [];
  for (let i = 0; i < limit; i++) {
    await page.key('Tab', { shift });
    const f = await page.eval(FOCUS);
    stops.push(f);
    if (
      f &&
      (await page.eval(`(() => { const e = document.activeElement; return Boolean(${until}); })()`))
    )
      return { stops, reached: true };
  }
  return { stops, reached: false };
}
const badStops = (stops) => stops.filter(Boolean).filter((f) => !f.inView || f.coveredBy);
const isId = (id) => `e.id === ${JSON.stringify(id)}`;
const isText = (text) => `e.innerText?.trim() === ${JSON.stringify(text)}`;

// ---------- rendered HTML, AX tree, layout ----------
const RENDERED = [];
async function saveHtml(page, name) {
  const doc = `${await page.eval(`'<!DOCTYPE html>\\n' + document.documentElement.outerHTML`)}\n`;
  if (SECRETS.some((t) => doc.includes(t))) {
    check('env', `rendered ${name}: no token in the HTML`, false);
    return;
  }
  const file = save(`html/${name}.html.txt`, doc);
  RENDERED.push({ name, file, sha256: sha256(doc) });
}

async function axSummary(page, name) {
  const { nodes } = await page.send('Accessibility.getFullAXTree');
  const live = nodes.filter((n) => !n.ignored);
  const role = (n) => n.role?.value ?? '';
  const nameOf = (n) => (n.name?.value ?? '').trim();
  const prop = (n, key) => n.properties?.find((p) => p.name === key)?.value?.value;
  const roles = (r) => live.filter((n) => role(n) === r);
  const NAMED = ['button', 'link', 'textbox', 'checkbox', 'radio', 'combobox', 'spinbutton'];
  const summary = {
    landmarks: Object.fromEntries(
      ['banner', 'navigation', 'main', 'contentinfo', 'complementary', 'region', 'form'].map(
        (r) => [r, roles(r).map(nameOf)],
      ),
    ),
    headings: roles('heading').map((n) => ({ level: prop(n, 'level'), name: nameOf(n) })),
    buttons: roles('button').map((n) => ({
      name: nameOf(n),
      disabled: prop(n, 'disabled') ?? false,
      expanded: prop(n, 'expanded'),
    })),
    log: roles('log').map((n) => ({ name: nameOf(n), focusable: prop(n, 'focusable') ?? false })),
    statuses: [...roles('status'), ...roles('alert')].map((n) => `${role(n)}: ${nameOf(n)}`),
    unnamed: live.filter((n) => NAMED.includes(role(n)) && !nameOf(n)).map(role),
  };
  save(`ax/${name}.json`, summary);
  return summary;
}

// HTML (default profile only), screenshot, AX and layout of what is on screen now.
async function capture(page, name, { html = true, h1 } = {}) {
  const ov = await page.eval(OVERFLOW);
  const clipped = await page.eval(CLIPPED);
  check(
    'ui',
    `layout ${name}: no horizontal scroll, no cut card`,
    ov.over <= 0 && !clipped.length,
    JSON.stringify({ ...ov, clipped }),
  );
  if (html && page.label === 'customer') await saveHtml(page, name);
  await page.shot(`shots/${name}`);
  const ax = await axSummary(page, name);
  const levels = ax.headings.map((h) => h.level);
  const skips = levels.filter((l, i) => i > 0 && l > levels[i - 1] + 1);
  check(
    'ui',
    `AX ${name}: one main, one h1${h1 ? ` "${h1}"` : ''}, no skipped heading level, every control named`,
    ax.landmarks.main.length === 1 &&
      levels.filter((l) => l === 1).length === 1 &&
      (!h1 || ax.headings.find((h) => h.level === 1)?.name === h1) &&
      skips.length === 0 &&
      ax.unnamed.length === 0,
    JSON.stringify({ main: ax.landmarks.main, headings: ax.headings, unnamed: ax.unnamed }),
  );
  return ax;
}

// ---------- flows ----------
// Sign-in through the UI: the protected route sends the signed-out page to /dang-nhap?next=…,
// the form is filled with keys and sent with Enter, and the guard returns to `path`.
async function signIn(page, path, email, ready, width) {
  await page.goto(path, `document.getElementById('login-email')`, width);
  const atLogin = await page.path();
  await page.click(by('#login-email'));
  await page.insertText(email);
  await page.key('Tab');
  await page.insertText(PASSWORD);
  await page.key('Enter');
  const back = await page.waitFor(ready, 15000);
  const now = await page.path();
  check(
    'ui',
    `sign-in ${page.label}: ${path} → /dang-nhap?next=… → UI form → back to ${path}`,
    atLogin.startsWith('/dang-nhap?next=') && back && now === path,
    JSON.stringify({ atLogin, now }),
  );
  const token = await page.eval(`localStorage.getItem('gradstudio.token')`);
  if (token) SECRETS.push(token);
  return token;
}

// Fills the /yeu-cau form with keys only, from the top of the page: "Chưa chọn gói", the shoot
// type, the day and time, the extras, the text; then Enter on Gửi yêu cầu, twice.
async function fillRequestByKeyboard(page, tag, { day, time, extras, text }) {
  const stops = [];
  const step = async (label, until, opts) => {
    const walk = await tabTo(page, until, opts);
    stops.push(...walk.stops);
    if (!walk.reached) throw new Error(`keyboard ${tag}: Tab did not reach ${label}`);
  };
  await step('the package radios', `e.name === 'packageId'`, { fromTop: true });
  // Arrow keys move the checked radio; "Chưa chọn gói" is the last one.
  for (let i = 0; i < 8; i++) {
    if (
      await page.eval(`document.activeElement.value === 'none' && document.activeElement.checked`)
    )
      break;
    await page.key('ArrowDown');
  }
  const none = await page.eval(
    `document.activeElement.value === 'none' && document.activeElement.checked`,
  );
  await step('Loại buổi chụp', isId('yc-shoot'), { limit: 5 });
  await page.insertText('Tốt nghiệp cá nhân');
  await step('Ngày', isId('yc-date'), { limit: 5 });
  await page.typeKeys(day); // en-US segments: MMDDYYYY
  await step('Giờ bắt đầu', isId('yc-time'), { limit: 6 });
  await page.typeKeys(time); // en-US segments: HHMM and A/P
  for (const name of extras) {
    await step(name, `e.type === 'checkbox' && e.value === ${JSON.stringify(name)}`, { limit: 10 });
    await page.key(' ');
  }
  await step('Lời nhắn', isId('yc-text'), { limit: 10 });
  await page.insertText(text);
  const form = await page.eval(`(() => {
    const f = document.querySelector('form.cu-form');
    return {
      packageId: f.querySelector('input[name=packageId]:checked')?.value ?? null,
      shootType: document.getElementById('yc-shoot')?.value ?? null,
      headcount: document.getElementById('yc-headcount')?.value ?? null,
      date: document.getElementById('yc-date').value,
      time: document.getElementById('yc-time').value,
      extras: [...f.querySelectorAll('input[name=extras]:checked')].map((e) => e.value),
      text: document.getElementById('yc-text').value,
    };
  })()`);
  await step('Gửi yêu cầu', isText('Gửi yêu cầu'), { limit: 5 });
  save(`keyboard/${tag}-form-tab-stops.json`, stops);
  check(
    'ui',
    `keyboard ${tag}: every Tab stop of the form on screen and not covered (${stops.length} stops)`,
    badStops(stops).length === 0,
    JSON.stringify(badStops(stops).slice(0, 3)),
  );
  observe(`form ${tag} before sending`, { ...form, none });
  return form;
}

// Enter on the focused Gửi yêu cầu, twice with no pause, then the app's own navigation.
async function submitTwice(page, tag) {
  const before = network.filter(
    (n) => n.method === 'POST' && n.path === '/api/conversations/messages',
  ).length;
  await page.key('Enter', { pause: 0 });
  await page.key('Enter', { pause: 0 });
  const label = await page.eval(
    `document.querySelector('.cu-submit button')?.innerText.trim() ?? null`,
  );
  observe(`submit ${tag}: the button right after two Enter presses`, label);
  const moved = await page.waitFor(`location.pathname === '/chat'`, 15000);
  await page.waitFor(CHAT_READY);
  await sleep(500);
  const posts = network.filter(
    (n) => n.method === 'POST' && n.path === '/api/conversations/messages',
  );
  check(
    'ui',
    `submit ${tag}: two Enter presses send one POST /api/conversations/messages and the app moves to ${CHAT}`,
    moved && posts.length === before + 1 && (await page.path()) === CHAT,
    JSON.stringify({ posts: posts.length - before, path: await page.path() }),
  );
  return posts.at(-1);
}

function stripVolatile(messages) {
  return JSON.stringify(messages);
}

// ---------- Admin (own profile) ----------
async function adminSendProposal(admin) {
  await admin.goto(A1, A1_READY, 1280);
  const log = await admin.eval(`document.querySelector('[role=log]').innerText`);
  const reason = await admin.eval(
    `document.getElementById('a1-booking-reason')?.innerText.trim() ?? null`,
  );
  const when = await admin.eval(
    `({ day: document.getElementById('a1-day')?.value, time: document.getElementById('a1-time')?.value })`,
  );
  check(
    'ui',
    'A1 before the new proposal: the history says the proposal is void; Tạo booking gives the PO 36 reason; the form starts at 27/10 09:00',
    log.includes('Đề xuất đã vô hiệu') &&
      reason === REASON &&
      when.day === '2026-10-27' &&
      when.time === '09:00',
    JSON.stringify({ reason, when }),
  );
  await admin.shot('shots/admin-invalidated-1280');
  // Package combobox with keys (as in checks/pr86-accessibility), the buttons with the mouse.
  const walk = await tabTo(admin, isId('a1-offer-package'), { fromTop: true, limit: 80 });
  if (!walk.reached) throw new Error('A1: Tab did not reach the package combobox');
  await admin.key('Enter');
  const comboActive = () =>
    admin.eval(
      `(() => { const b = document.getElementById('a1-offer-package'); const a = b.getAttribute('aria-activedescendant'); return a ? document.getElementById(a)?.innerText.trim() : null; })()`,
    );
  for (let i = 0; i < 15 && (await comboActive()) !== 'Gói Tốt nghiệp Premium'; i++)
    await admin.key('ArrowDown');
  await admin.key('Enter');
  await admin.click(button('Kiểm tra lịch'));
  const free = await admin.waitFor(
    `document.body.innerText.includes('Người và phòng đều trống ở giờ đã chọn.')`,
  );
  await admin.click(button('Gửi đề xuất vào chat'));
  const sent = await admin.waitFor(
    `document.querySelector('[role=log]').innerText.includes('Đang chờ khách trả lời')`,
  );
  check(
    'ui',
    'A1: Thảo checks 27/10 (free) and sends the new proposal; A1 shows it pending',
    free && sent,
  );
  await admin.shot('shots/admin-new-proposal-pending-1280');
}

async function adminCreateBooking(admin) {
  await admin.reload(A1_READY);
  const agreed = await admin.waitFor(
    `document.querySelector('[role=log]').innerText.includes('Khách đã đồng ý')`,
  );
  const enabled = await admin.eval(`!${button('Tạo booking')}?.disabled`);
  check(
    'ui',
    'A1 after a reload: Khách đã đồng ý in the history, Tạo booking enabled',
    agreed && enabled,
  );
  for (const [id, label] of [
    ['a1-makeup', 'Mai'],
    ['a1-shoot', 'Tuấn'],
    ['a1-edit', 'Tuấn'],
  ]) {
    const walk = await tabTo(admin, isId(id), { fromTop: id === 'a1-makeup', limit: 80 });
    if (!walk.reached) throw new Error(`A1: Tab did not reach ${id}`);
    await admin.key('Enter');
    for (let i = 0; i < 10; i++) {
      const active = await admin.eval(
        `(() => { const b = document.getElementById(${JSON.stringify(id)}); const a = b.getAttribute('aria-activedescendant'); return a ? document.getElementById(a)?.innerText.trim() : ''; })()`,
      );
      if (active?.startsWith(label)) break;
      await admin.key('ArrowDown');
    }
    await admin.key('Enter');
  }
  await admin.click(button('Tạo booking'));
  const made = await admin.waitFor(
    `document.querySelector('.a1-success')?.innerText.includes('GS-')`,
  );
  const code = (await admin.eval(`document.querySelector('.a1-success')?.innerText ?? ''`)).match(
    /GS-\d+/,
  )?.[0];
  check('ui', 'A1: Thảo creates the booking from the new agreement', made && code, code);
  await admin.shot('shots/admin-booked-1280');
  return code;
}

// ---------- scenario: change ----------
async function runChange({ cust, big, admin }) {
  const token = await signIn(cust, CHAT, 'hoa@gradstudio.test', CHAT_READY, 1280);
  const before = await inspectApi(`/api/conversations/${CONV}`, token);
  const conv0 = before.body?.conversation;
  const fresh =
    before.status === 200 &&
    conv0.currentProposal?.proposalId === OLD_PROPOSAL &&
    conv0.currentProposal?.status === 'accepted' &&
    !conv0.bookingCode &&
    conv0.messages.length === 3;
  check(
    'setup',
    `${CONV}: accepted ${OLD_PROPOSAL}, no booking, 3 messages (fresh seed)`,
    fresh,
    before.status,
  );
  if (!fresh) throw new Error('Run setup.mjs (fresh seed) and restart Express first');
  save('api/0-before.json', shape(conv0));

  // 1. The agreed state as Hoa sees it.
  let s = await cust.eval(CHAT_STATE);
  save('ui/0-accepted-1280.json', s);
  check(
    'ui',
    'initial chat: the proposal card says Bạn đã đồng ý with no answer button, the agreed note is shown, status Đã chốt lịch',
    s.cards.some((c) => c.pill === 'Bạn đã đồng ý' && !c.buttons.length) &&
      Boolean(s.agreedNote) &&
      s.statusChip === 'Đã chốt lịch',
    JSON.stringify({ cards: s.cards.map((c) => c.pill), note: s.agreedNote, chip: s.statusChip }),
  );
  await capture(cust, 'accepted-1280', { h1: 'Tin nhắn với studio' });
  await cust.goto(CHAT, CHAT_READY, 360);
  await capture(cust, 'accepted-360', { h1: 'Tin nhắn với studio' });

  // 2. The request form, reached from the chat's own link.
  await cust.goto(CHAT, CHAT_READY, 1280);
  const histBefore = (await cust.history()).entries.length;
  await cust.click(
    `[...document.querySelectorAll('.cu-pane a')].find(a => a.innerText.includes('Gửi yêu cầu đặt lịch'))`,
  );
  await cust.waitFor(FORM_READY);
  const formPath = await cust.path();
  check(
    'ui',
    'chat → Gửi yêu cầu đặt lịch opens /yeu-cau with this thread (conversationId in the query)',
    formPath.startsWith('/yeu-cau?') &&
      new URLSearchParams(formPath.split('?')[1]).get('conversationId') === CONV,
    formPath,
  );
  const prefilled = await cust.eval(
    `({ checked: document.querySelector('input[name=packageId]:checked')?.value ?? null, date: document.getElementById('yc-date').value })`,
  );
  observe('the form as opened from the chat (what is preselected)', prefilled);
  const form = await fillRequestByKeyboard(cust, 'change-1280', {
    day: '10272026',
    time: '0900A',
    extras: ['Trang điểm'],
    text: 'Em muốn đổi sang 09:00 ngày 27/10, còn lại giữ nguyên ạ.',
  });
  check(
    'ui',
    'form before sending: Chưa chọn gói, Tốt nghiệp cá nhân, 2026-10-27 09:00, Trang điểm (only the day differs from the latest request)',
    form.packageId === 'none' &&
      form.shootType === 'Tốt nghiệp cá nhân' &&
      form.date === '2026-10-27' &&
      form.time === '09:00' &&
      JSON.stringify(form.extras) === '["Trang điểm"]' &&
      form.headcount === '',
    JSON.stringify(form),
  );
  await cust.shot('shots/change-form-filled-1280');
  const post = await submitTwice(cust, 'change-1280');
  await sleep(300);
  const sent = { request: post?.requestBody, status: post?.status, response: post?.response };
  save('api/1-request-ui-post.json', sent);
  check(
    'ui',
    'the POST the form sent: kind bookingRequest, conversationId conv-offer-accepted, packageId null, 2026-10-27T09:00:00+07:00, extras [Trang điểm]',
    post?.requestBody?.kind === 'bookingRequest' &&
      post.requestBody.conversationId === CONV &&
      post.requestBody.request?.packageId === null &&
      post.requestBody.request?.preferredStart === '2026-10-27T09:00:00+07:00' &&
      JSON.stringify(post.requestBody.request?.extras) === '["Trang điểm"]',
    JSON.stringify(post?.requestBody),
  );
  check(
    'ui',
    `its answer: 201, receiving conversationId = sent conversationId, Đang tư vấn, ${OLD_PROPOSAL} invalidated with "${REASON}"`,
    post?.status === 201 &&
      post.response?.conversationId === CONV &&
      post.response?.status === 'Đang tư vấn' &&
      post.response?.currentProposal?.proposalId === OLD_PROPOSAL &&
      post.response?.currentProposal?.status === 'invalidated' &&
      post.response?.currentProposal?.invalidationReason === REASON,
    JSON.stringify({
      status: post?.status,
      conv: post?.response?.conversationId,
      cp: post?.response?.currentProposal?.status,
    }),
  );
  const histAfter = (await cust.history()).entries.length;
  observe('history entries: before the link, after the request', { histBefore, histAfter });

  // 3. The chat after the change.
  s = await cust.eval(CHAT_STATE);
  save('ui/1-invalidated-after-submit-1280.json', s);
  check(
    'ui',
    'after submit: the chat shows the thread (not blank), the notice of the request, focus on that notice',
    s.h1 === 'Tin nhắn với studio' &&
      s.cards.length >= 3 &&
      s.notice.startsWith('Đã gửi yêu cầu đặt lịch.') &&
      s.focus?.role === 'status',
    JSON.stringify({ h1: s.h1, notice: s.notice, focus: s.focus }),
  );
  const assessInvalidated = (st, where) => {
    const proposal = st.cards.filter((c) => c.title === 'Đề xuất lịch chụp');
    check(
      'ui',
      `${where}: the old proposal has no Đồng ý/Từ chối, no card says Bạn đã đồng ý, no agreed note, status Đang tư vấn`,
      proposal.length === 1 &&
        !proposal[0].buttons.length &&
        !st.cards.some((c) => c.pill === 'Bạn đã đồng ý') &&
        !st.agreedNote &&
        st.statusChip === 'Đang tư vấn',
      JSON.stringify({
        pills: proposal.map((c) => c.pill),
        note: st.agreedNote,
        chip: st.statusChip,
      }),
    );
    check(
      'ui',
      `${where}: the reason "${REASON}" is shown in words`,
      st.paneText.includes(REASON),
      `pill: ${proposal[0]?.pill}`,
    );
    // Added after the baseline (fix run): the reason is on the current proposal's own card.
    check(
      'ui',
      `${where}: the reason is on the current (invalidated) proposal card itself`,
      proposal.length === 1 && proposal[0].text.includes(REASON),
      proposal[0]?.text.slice(0, 160),
    );
    check(
      'ui',
      `${where}: the old card does not claim a new proposal exists (there is none yet)`,
      proposal[0]?.pill !== 'Đã có đề xuất mới',
      `pill: ${proposal[0]?.pill}`,
    );
    check(
      'ui',
      `${where}: history kept: the 26/10 09:00 request, the 26/10 13:00–14:00 and 14:00–16:00 proposal, "Dạ em chốt lịch 14:00 ạ.", and the new 27/10 request`,
      st.cards[0]?.text.includes('26/10/2026') &&
        st.cards[0]?.text.includes('09:00') &&
        proposal[0]?.text.includes('26/10/2026') &&
        proposal[0]?.text.includes('13:00–14:00') &&
        proposal[0]?.text.includes('14:00–16:00') &&
        st.bubbles.some((b) => b.includes('Dạ em chốt lịch 14:00 ạ.')) &&
        st.cards.at(-1)?.title === 'Yêu cầu đặt lịch' &&
        st.cards.at(-1)?.text.includes('27/10/2026'),
      JSON.stringify(st.cards.map((c) => c.text.slice(0, 90))),
    );
    if (st.listRow !== null)
      check(
        'ui',
        `${where}: the list row does not say there is no proposal (there is one, ended)`,
        !st.listRow.includes('Chưa có đề xuất lịch'),
        st.listRow,
      );
  };
  assessInvalidated(s, 'invalidated 1280');
  const api1 = await inspectApi(`/api/conversations/${CONV}`, token);
  const conv1 = api1.body?.conversation;
  save('api/2-after-request.json', shape(conv1));
  check(
    'api-inspect',
    'GET after the UI request: the first 3 messages are byte-equal to before; 4 messages; the proposal invalidated with the exact reason and the same snapshot',
    stripVolatile(conv1?.messages.slice(0, 3)) === stripVolatile(conv0.messages) &&
      conv1.messages.length === 4 &&
      conv1.currentProposal.status === 'invalidated' &&
      conv1.currentProposal.invalidationReason === REASON &&
      JSON.stringify(conv1.currentProposal.items) === JSON.stringify(conv0.currentProposal.items),
    JSON.stringify({ n: conv1?.messages.length, cp: conv1?.currentProposal?.status }),
  );
  await capture(cust, 'invalidated-1280', { h1: 'Tin nhắn với studio' });

  // 4. Reload, Back, Forward and a direct visit: same thread, same state, no second POST.
  const postsNow = () => network.filter((n) => n.method === 'POST').length;
  const p0 = postsNow();
  await cust.reload(CHAT_READY);
  s = await cust.eval(CHAT_STATE);
  check(
    'ui',
    'reload: same thread, still invalidated, no POST',
    s.path === CHAT && s.statusChip === 'Đang tư vấn' && postsNow() === p0,
    s.path,
  );
  await cust.historyGo(-1, FORM_READY);
  const back = await cust.eval(
    `({ path: location.pathname + location.search, date: document.getElementById('yc-date')?.value, text: document.getElementById('yc-text')?.value })`,
  );
  check(
    'ui',
    'Back: the request form again, empty, nothing sent again',
    back.path === formPath && back.date === '' && back.text === '' && postsNow() === p0,
    JSON.stringify(back),
  );
  await cust.shot('shots/change-back-to-form-1280');
  await cust.historyGo(1, CHAT_READY);
  s = await cust.eval(CHAT_STATE);
  check(
    'ui',
    'Forward: the thread again, still invalidated, no POST',
    s.path === CHAT && s.statusChip === 'Đang tư vấn' && postsNow() === p0,
    s.path,
  );
  for (const width of [360, 768]) {
    await cust.goto(CHAT, CHAT_READY, width);
    s = await cust.eval(CHAT_STATE);
    save(`ui/1-invalidated-${width}.json`, s);
    assessInvalidated(s, `invalidated ${width} (direct visit)`);
    await capture(cust, `invalidated-${width}`, { h1: 'Tin nhắn với studio' });
  }
  check('ui', 'direct visits: no POST', postsNow() === p0);
  // Chrome text size 32 px.
  await signIn(big, CHAT, 'hoa@gradstudio.test', CHAT_READY, 360);
  const font = await big.eval(`getComputedStyle(document.documentElement).fontSize`);
  check('env', 'text-200 profile: root font size 32px (Chrome setting)', font === '32px', font);
  for (const width of [360, 768, 1280]) {
    await big.goto(CHAT, CHAT_READY, width);
    await capture(big, `invalidated-text-200-${width}`, { h1: 'Tin nhắn với studio' });
  }

  // 5. Hoa's chat is open (1280) while Thảo sends a new proposal on A1.
  await cust.goto(CHAT, CHAT_READY, 1280);
  await signIn(admin, A1, 'thao@gradstudio.test', A1_READY, 1280);
  await adminSendProposal(admin);

  // 6. Hoa's open view is not realtime: still the old state until she presses Tải tin mới.
  s = await cust.eval(CHAT_STATE);
  check(
    'ui',
    'before Tải tin mới: the open chat still shows one proposal and no answer button (no polling)',
    s.cards.filter((c) => c.title === 'Đề xuất lịch chụp').length === 1 &&
      !s.cards.some((c) => c.buttons.length),
    JSON.stringify(s.cards.map((c) => c.pill)),
  );
  // A second tab opened now shows the pending proposal; it is used stale in step 8.
  const stale = await cust.browser.newPage();
  await stale.goto(CHAT, CHAT_READY, 1280);
  const walkRefresh = await tabTo(cust, `e.getAttribute('aria-label') === 'Tải tin mới'`, {
    fromTop: true,
  });
  const getsBefore = network.filter(
    (n) => n.method === 'GET' && n.path === `/api/conversations/${CONV}`,
  ).length;
  await cust.key('Enter');
  await cust.waitFor(
    `[...document.querySelectorAll('[role=log] .cu-card')].some(c => c.innerText.includes('Chờ bạn trả lời'))`,
  );
  await sleep(300);
  const getsAfter = network.filter(
    (n) => n.method === 'GET' && n.path === `/api/conversations/${CONV}`,
  ).length;
  s = await cust.eval(CHAT_STATE);
  save('ui/2-pending-1280.json', s);
  const proposals = s.cards.filter((c) => c.title === 'Đề xuất lịch chụp');
  check(
    'ui',
    'Tải tin mới (Tab + Enter): one GET; the new proposal says Chờ bạn trả lời with Đồng ý and Từ chối; the old one has no button',
    walkRefresh.reached &&
      getsAfter === getsBefore + 1 &&
      proposals.length === 2 &&
      !proposals[0].buttons.length &&
      proposals[1].pill === 'Chờ bạn trả lời' &&
      proposals[1].buttons.map((b) => b.text).join(',') === 'Đồng ý,Từ chối',
    JSON.stringify({
      gets: getsAfter - getsBefore,
      pills: proposals.map((c) => c.pill),
      buttons: proposals.map((c) => c.buttons.length),
    }),
  );
  observe('old card label once a new proposal exists', proposals[0]?.pill);
  // Added after the baseline (fix run): the reason belongs to the current proposal only.
  check(
    'ui',
    'after the replacement: neither card carries the old invalidation reason (the new current proposal is pending)',
    proposals.length === 2 && proposals.every((c) => !c.text.includes(REASON)),
    JSON.stringify(proposals.map((c) => c.pill)),
  );
  await capture(cust, 'pending-1280', { h1: 'Tin nhắn với studio' });
  const api2 = await inspectApi(`/api/conversations/${CONV}`, token);
  const newId = api2.body?.conversation?.currentProposal?.proposalId;
  save('api/3-new-proposal.json', shape(api2.body?.conversation));
  check(
    'api-inspect',
    'GET: the current proposal is a new ID, pending, no invalidationReason',
    newId &&
      newId !== OLD_PROPOSAL &&
      api2.body.conversation.currentProposal.status === 'pending' &&
      !('invalidationReason' in api2.body.conversation.currentProposal),
    newId,
  );

  // 7. Đồng ý at 360 px, keys only, Enter twice.
  await cust.goto(CHAT, CHAT_READY, 360);
  await capture(cust, 'pending-360', { h1: 'Tin nhắn với studio' });
  await big.goto(CHAT, CHAT_READY, 360);
  await capture(big, 'pending-text-200-360', { h1: 'Tin nhắn với studio' });
  const walkAgree = await tabTo(cust, isText('Đồng ý'), { fromTop: true, limit: 80 });
  save('keyboard/agree-360-tab-stops.json', walkAgree.stops);
  check(
    'ui',
    `keyboard 360: Tab reaches Đồng ý of the new proposal (${walkAgree.stops.length} stops), every stop on screen and not covered`,
    walkAgree.reached && badStops(walkAgree.stops).length === 0,
    JSON.stringify(badStops(walkAgree.stops).slice(0, 3)),
  );
  await cust.shot('keyboard/agree-focused-360');
  const answers = () =>
    network.filter((n) => n.method === 'POST' && n.path.endsWith('/proposal-answers'));
  const a0 = answers().length;
  await cust.key('Enter', { pause: 0 });
  await cust.key('Enter', { pause: 0 });
  const during = await cust.eval(
    `[...document.querySelectorAll('[role=log] .cu-card button')].map(b => b.innerText.trim() + (b.disabled ? ' (disabled)' : ''))`,
  );
  observe('the answer buttons right after two Enter presses', during);
  await cust.waitFor(
    `[...document.querySelectorAll('[role=log] .cu-card')].some(c => c.innerText.includes('Bạn đã đồng ý'))`,
  );
  await sleep(500);
  const answerPost = answers().at(-1);
  save('api/4-answer-ui-post.json', {
    request: answerPost?.requestBody,
    status: answerPost?.status,
    response: answerPost?.response,
  });
  check(
    'ui',
    'Đồng ý pressed twice: one POST proposal-answers with the new proposal ID and accepted; 201; the answer has it accepted and Đã chốt lịch',
    answers().length === a0 + 1 &&
      answerPost?.requestBody?.proposalId === newId &&
      answerPost.requestBody.decision === 'accepted' &&
      answerPost.status === 201 &&
      answerPost.response?.currentProposal?.proposalId === newId &&
      answerPost.response?.currentProposal?.status === 'accepted' &&
      answerPost.response?.status === 'Đã chốt lịch',
    JSON.stringify({
      posts: answers().length - a0,
      body: answerPost?.requestBody,
      status: answerPost?.status,
    }),
  );
  s = await cust.eval(CHAT_STATE);
  save('ui/3-accepted-360.json', s);
  const after = s.cards.filter((c) => c.title === 'Đề xuất lịch chụp');
  check(
    'ui',
    'after Đồng ý: new card Bạn đã đồng ý, old card unchanged without buttons, agreed note, Đã chốt lịch, no answer button left',
    after.length === 2 &&
      after[1].pill === 'Bạn đã đồng ý' &&
      !after[0].buttons.length &&
      !after[1].buttons.length &&
      Boolean(s.agreedNote) &&
      s.statusChip === 'Đã chốt lịch',
    JSON.stringify({
      pills: after.map((c) => c.pill),
      note: Boolean(s.agreedNote),
      chip: s.statusChip,
    }),
  );
  const focusAfter = await cust.eval(FOCUS);
  observe('focus after Đồng ý (360)', focusAfter);
  check(
    'ui',
    'keyboard 360: after Đồng ý the focus is on an element of the page (not lost to the document)',
    focusAfter !== null,
    JSON.stringify(focusAfter),
  );
  // Added after the baseline (fix run): the focus is the accepted proposal's own heading.
  const focusCard = await cust.eval(FOCUS_CARD);
  check(
    'ui',
    'keyboard 360: after Đồng ý the focus is on the heading of the proposal just accepted (the new card, Bạn đã đồng ý), on screen and not covered',
    focusCard?.tag === 'h3' &&
      focusCard.cardPill === 'Bạn đã đồng ý' &&
      focusCard.index === focusCard.count - 1 &&
      focusAfter?.inView &&
      !focusAfter.coveredBy,
    JSON.stringify({ focusCard, focusAfter }),
  );
  await capture(cust, 'accepted-new-360', { h1: 'Tin nhắn với studio' });

  // 8. The stale tab answers on its old view: the server's refusal and the reread.
  const staleBefore = await stale.eval(CHAT_STATE);
  const staleHas = staleBefore.cards.some((c) => c.buttons.some((b) => b.text === 'Đồng ý'));
  if (staleHas) {
    await stale.click(button('Đồng ý', `document.querySelector('[role=log]')`));
    await stale.waitFor(`document.querySelector('.cu-card-error')`);
    await sleep(500);
    const st = await stale.eval(CHAT_STATE);
    const staleFocus = await stale.eval(FOCUS);
    const staleCard = st.cards.filter((c) => c.title === 'Đề xuất lịch chụp')[1];
    save('ui/4-stale-tab-409-1280.json', { ...st, staleFocus });
    const lastStale = answers().at(-1);
    check(
      'ui',
      'stale tab Đồng ý: 409 shown on the card in words, the thread reread (Bạn đã đồng ý), no button left',
      lastStale?.status === 409 &&
        Boolean(staleCard?.error) &&
        staleCard?.pill === 'Bạn đã đồng ý' &&
        !staleCard.buttons.length,
      JSON.stringify({ status: lastStale?.status, error: staleCard?.error, pill: staleCard?.pill }),
    );
    observe('stale tab: message and focus after the 409', {
      error: staleCard?.error,
      focus: staleFocus,
    });
    // Added after the baseline (fix run): was an observation only.
    const staleFocusCard = await stale.eval(FOCUS_CARD);
    check(
      'ui',
      'stale tab 409: focus on the alert of the card that was answered, with its message, on screen and not covered',
      staleFocusCard?.role === 'alert' &&
        staleFocusCard.text === staleCard?.error &&
        staleFocusCard.index === staleFocusCard.count - 1 &&
        staleFocus?.inView &&
        !staleFocus.coveredBy,
      JSON.stringify({ staleFocusCard, staleFocus }),
    );
    await stale.shot('shots/stale-tab-409-1280');
  } else {
    check(
      'ui',
      'stale tab still showed Đồng ý before the answer (needed for the 409 path)',
      false,
      JSON.stringify(staleBefore.cards.map((c) => c.pill)),
    );
  }

  // 8b. Added after the baseline (fix run): the text-200 tab, still showing the pending
  // proposal it loaded before Hoa's answer, answers with keys only at 360 px.
  const bigBefore = await big.eval(CHAT_STATE);
  if (bigBefore.cards.some((c) => c.buttons.some((b) => b.text === 'Đồng ý'))) {
    const b0 = answers().length;
    const walkBig = await tabTo(big, isText('Đồng ý'), { fromTop: true, limit: 80 });
    save('keyboard/stale-text-200-360-tab-stops.json', walkBig.stops);
    check(
      'ui',
      `keyboard text-200 360: Tab reaches Đồng ý on the stale view (${walkBig.stops.length} stops), every stop on screen and not covered`,
      walkBig.reached && badStops(walkBig.stops).length === 0,
      JSON.stringify(badStops(walkBig.stops).slice(0, 3)),
    );
    await big.key('Enter');
    await big.waitFor(`document.querySelector('.cu-card-error')`);
    await sleep(500);
    const bigFocus = await big.eval(FOCUS_CARD);
    const bigGeom = await big.eval(FOCUS);
    save('ui/4b-stale-text-200-409-360.json', {
      ...(await big.eval(CHAT_STATE)),
      bigFocus,
      bigGeom,
    });
    check(
      'ui',
      'keyboard text-200 360: one POST answered 409; focus on the alert of that card, on screen and not covered',
      answers().length === b0 + 1 &&
        answers().at(-1)?.status === 409 &&
        bigFocus?.role === 'alert' &&
        bigFocus.index === bigFocus.count - 1 &&
        bigGeom?.inView &&
        !bigGeom.coveredBy,
      JSON.stringify({
        posts: answers().length - b0,
        status: answers().at(-1)?.status,
        bigFocus,
        bigGeom,
      }),
    );
    await big.shot('keyboard/stale-text-200-360-409-focus');
  } else {
    check('ui', 'text-200 tab still showed Đồng ý before the answer', false);
  }

  // 9. Thảo creates the booking; Hoa reloads.
  const code = await adminCreateBooking(admin);
  await cust.goto(CHAT, CHAT_READY, 1280);
  // The chat is not realtime: before a refresh it may still show the agreement.
  await cust.reload(CHAT_READY);
  s = await cust.eval(CHAT_STATE);
  save('ui/5-booked-1280.json', s);
  check(
    'ui',
    `booked, after a reload: the header links /lich-chup/${code}, the list row names it, no answer button, no agreed note`,
    code &&
      s.bookingLink === `/lich-chup/${code}` &&
      s.listRow?.includes(code) &&
      !s.cards.some((c) => c.buttons.length) &&
      !s.agreedNote,
    JSON.stringify({ link: s.bookingLink, row: s.listRow, note: s.agreedNote }),
  );
  await capture(cust, 'booked-1280', { h1: 'Tin nhắn với studio' });
  await cust.click(button('Chi tiết'));
  const details = await cust.eval(
    `(() => { const d = document.getElementById('cu-details'); return { open: d.open, text: d.innerText.replace(/\\s+/g, ' '), link: d.querySelector('a[href^="/lich-chup/"]')?.getAttribute('href') ?? null }; })()`,
  );
  check(
    'ui',
    `booked: Chi tiết names Booking ${code} with Xem chi tiết booking`,
    details.open &&
      details.text.includes(`Booking ${code}`) &&
      details.link === `/lich-chup/${code}`,
    JSON.stringify({ link: details.link }),
  );
  await capture(cust, 'booked-1280-details-open', { h1: 'Tin nhắn với studio' });
  await cust.key('Escape');
  const backFocus = await cust.eval(`document.activeElement?.innerText?.trim()`);
  check('ui', 'Esc closes Chi tiết and focus returns to it', backFocus === 'Chi tiết', backFocus);
  await cust.goto(CHAT, CHAT_READY, 360);
  await capture(cust, 'booked-360', { h1: 'Tin nhắn với studio' });
  await big.goto(CHAT, CHAT_READY, 360);
  await capture(big, 'booked-text-200-360', { h1: 'Tin nhắn với studio' });
  const api3 = await inspectApi(`/api/conversations/${CONV}`, token);
  save('api/5-booked.json', shape(api3.body?.conversation));
  check(
    'api-inspect',
    'GET after booking: bookingCode set, current proposal is the new accepted one, the first 4 messages unchanged',
    api3.body?.conversation?.bookingCode === code &&
      api3.body.conversation.currentProposal.proposalId === newId &&
      JSON.stringify(api3.body.conversation.messages.slice(0, 4)) ===
        JSON.stringify(conv1.messages),
    JSON.stringify({ code: api3.body?.conversation?.bookingCode }),
  );
}

// ---------- scenario: costume ----------
async function runCostume({ cust, big }) {
  const token = await signIn(cust, CHAT, 'hoa@gradstudio.test', CHAT_READY, 360);
  const before = await inspectApi(`/api/conversations/${CONV}`, token);
  const conv0 = before.body?.conversation;
  const fresh =
    before.status === 200 &&
    conv0.currentProposal?.status === 'accepted' &&
    !conv0.bookingCode &&
    conv0.messages.length === 3;
  check('setup', `${CONV}: accepted, no booking, 3 messages (fresh seed)`, fresh, before.status);
  if (!fresh) throw new Error('Run setup.mjs (fresh seed) and restart Express first');
  save('api/0-before.json', shape(conv0));
  await capture(cust, 'costume-start-360', { h1: 'Tin nhắn với studio' });

  const assessKept = (st, where) =>
    check(
      'ui',
      `${where}: the agreement stays: Bạn đã đồng ý, agreed note, Đã chốt lịch, no answer button`,
      st.cards.some((c) => c.pill === 'Bạn đã đồng ý') &&
        Boolean(st.agreedNote) &&
        st.statusChip === 'Đã chốt lịch' &&
        !st.cards.some((c) => c.buttons.length),
      JSON.stringify({
        pills: st.cards.map((c) => c.pill),
        note: Boolean(st.agreedNote),
        chip: st.statusChip,
      }),
    );
  const runOne = async (tag, width, extras, text, n) => {
    await cust.goto(CHAT, CHAT_READY, width);
    const toLink = await tabTo(
      cust,
      `e.innerText?.includes('Gửi yêu cầu đặt lịch') && e.tagName === 'A' && e.closest('.cu-pane')`,
      { fromTop: true, limit: 80 },
    );
    await cust.key('Enter');
    await cust.waitFor(FORM_READY);
    check(
      'ui',
      `${tag}: Tab + Enter on Gửi yêu cầu đặt lịch opens /yeu-cau with conversationId=${CONV}`,
      toLink.reached &&
        new URLSearchParams((await cust.path()).split('?')[1]).get('conversationId') === CONV,
      await cust.path(),
    );
    const form = await fillRequestByKeyboard(cust, tag, {
      day: '10262026',
      time: '0900A',
      extras,
      text,
    });
    check(
      'ui',
      `${tag}: form before sending: Chưa chọn gói, Tốt nghiệp cá nhân, 2026-10-26 09:00, ${extras.join(' + ')}`,
      form.packageId === 'none' &&
        form.shootType === 'Tốt nghiệp cá nhân' &&
        form.date === '2026-10-26' &&
        form.time === '09:00' &&
        JSON.stringify(form.extras) === JSON.stringify(extras),
      JSON.stringify(form),
    );
    await cust.shot(`shots/${tag}-form-filled`);
    const post = await submitTwice(cust, tag);
    await sleep(300);
    save(`api/${n}-${tag}-ui-post.json`, {
      request: post?.requestBody,
      status: post?.status,
      response: post?.response,
    });
    check(
      'ui',
      `${tag}: answer 201 to the same thread, proposal still ${conv0.currentProposal.proposalId} accepted with the same snapshot, Đã chốt lịch`,
      post?.status === 201 &&
        post.response?.conversationId === CONV &&
        post.response?.status === 'Đã chốt lịch' &&
        post.response?.currentProposal?.status === 'accepted' &&
        JSON.stringify(post.response.currentProposal) === JSON.stringify(conv0.currentProposal),
      JSON.stringify({
        status: post?.status,
        cp: post?.response?.currentProposal?.status,
        extras: post?.requestBody?.request?.extras,
      }),
    );
    const st = await cust.eval(CHAT_STATE);
    save(`ui/${n}-${tag}.json`, st);
    assessKept(st, tag);
    check(
      'ui',
      `${tag}: the new request card lists ${extras.join(', ')}`,
      st.cards.at(-1)?.title === 'Yêu cầu đặt lịch' &&
        st.cards.at(-1).text.includes(`Dịch vụ thêm ${extras.join(', ')}`),
      st.cards.at(-1)?.text,
    );
    await capture(cust, `${tag}-chat`, { h1: 'Tin nhắn với studio' });
  };
  await runOne(
    'costume-add-360',
    360,
    ['Trang điểm', 'Thuê áo cử nhân'],
    'Em thuê thêm áo cử nhân, giờ giữ nguyên ạ.',
    1,
  );
  await runOne(
    'costume-remove-1280',
    1280,
    ['Trang điểm'],
    'Em không thuê áo cử nhân nữa, giờ giữ nguyên ạ.',
    2,
  );
  const api = await inspectApi(`/api/conversations/${CONV}`, token);
  const conv = api.body?.conversation;
  save('api/3-after.json', shape(conv));
  check(
    'api-inspect',
    'GET after both requests: 5 messages, the first 3 unchanged, proposal accepted with the same snapshot, no booking',
    conv?.messages.length === 5 &&
      JSON.stringify(conv.messages.slice(0, 3)) === JSON.stringify(conv0.messages) &&
      JSON.stringify(conv.currentProposal) === JSON.stringify(conv0.currentProposal) &&
      !conv.bookingCode &&
      conv.status === 'Đã chốt lịch',
    JSON.stringify({ n: conv?.messages.length, cp: conv?.currentProposal?.status }),
  );
  await signIn(big, CHAT, 'hoa@gradstudio.test', CHAT_READY, 360);
  const font = await big.eval(`getComputedStyle(document.documentElement).fontSize`);
  check('env', 'text-200 profile: root font size 32px (Chrome setting)', font === '32px', font);
  await capture(big, 'costume-after-text-200-360', { h1: 'Tin nhắn với studio' });
  observe(
    'not exercised',
    'Thuê áo dài (the second costume of the server list); a booking after a costume-only change (legacy-extras path waiting for Yến)',
  );
}

// ---------- scenario: text-size (added for the F5 layout fix of 10/12/2026) ----------
// Where the chat is when it opens or after a key: the message box (or the read-only foot),
// the last message, how far the page and the message log scroll, horizontal overflow. An
// element counts as covered when another element is on top of the middle of its visible part.
const VIEW = `(() => {
  const vh = window.innerHeight, vw = document.documentElement.clientWidth;
  const geom = (e) => {
    if (!e) return null;
    const r = e.getBoundingClientRect();
    const x0 = Math.max(r.left, 0), x1 = Math.min(r.right, vw), y0 = Math.max(r.top, 0), y1 = Math.min(r.bottom, vh);
    const inView = x1 > x0 && y1 > y0;
    let coveredBy = null;
    if (inView) {
      const hit = document.elementFromPoint((x0 + x1) / 2, (y0 + y1) / 2);
      if (hit && hit !== e && !e.contains(hit) && !hit.contains(e))
        coveredBy = hit.tagName.toLowerCase() + (hit.className ? '.' + String(hit.className).split(' ')[0] : '');
    }
    return { top: Math.round(r.top), bottom: Math.round(r.bottom), inView, coveredBy };
  };
  const se = document.scrollingElement;
  const log = document.querySelector('[role=log]');
  const header = document.querySelector('.pub-header');
  return {
    box: geom(document.querySelector('.cu-composer textarea, .cu-readonly-foot')),
    last: geom([...document.querySelectorAll('[role=log] .cu-messages > li')].at(-1)),
    siteHeaderBottom: header ? Math.round(header.getBoundingClientRect().bottom) : null,
    page: { scrollY: Math.round(window.scrollY), max: se.scrollHeight - vh, over: se.scrollWidth - vw, vh },
    log: log ? { scrollTop: Math.round(log.scrollTop), max: log.scrollHeight - log.clientHeight } : null,
  };
})()`;
const IN_BOX = `e.closest('.cu-composer, .cu-readonly-foot')`;
const IN_HEAD = `e.closest('.cu-pane-head')`;
// A direct visit as a new history entry. Page.navigate to the URL already open keeps the
// entry and its history.state, so the app's ScrollManager restores the entry's last position
// as on a reload; going through about:blank gives the chat a new entry, as a typed URL does.
async function visit(page, width) {
  await page.send('Page.navigate', { url: 'about:blank' });
  await sleep(200);
  await page.goto(CHAT, CHAT_READY, width);
}
// The page's scroll position once it has stopped moving (keyboard scrolling is animated).
async function settledScroll(page) {
  let y = -1;
  for (let i = 0, same = 0; i < 40 && same < 4; i++) {
    await sleep(100);
    const now = await page.eval('Math.round(window.scrollY)');
    same = now === y ? same + 1 : 0;
    y = now;
  }
  return y;
}

async function runTextSize({ cust, big, admin }) {
  const token = await signIn(cust, CHAT, 'hoa@gradstudio.test', CHAT_READY, 1280);
  const before = await inspectApi(`/api/conversations/${CONV}`, token);
  const conv0 = before.body?.conversation;
  const fresh =
    before.status === 200 &&
    conv0.currentProposal?.proposalId === OLD_PROPOSAL &&
    conv0.currentProposal?.status === 'accepted' &&
    !conv0.bookingCode &&
    conv0.messages.length === 3;
  check(
    'setup',
    `${CONV}: accepted ${OLD_PROPOSAL}, no booking, 3 messages (fresh seed)`,
    fresh,
    before.status,
  );
  if (!fresh) throw new Error('Run setup.mjs (fresh seed) and restart Express first');
  await signIn(big, CHAT, 'hoa@gradstudio.test', CHAT_READY, 360);
  const font = await big.eval(`getComputedStyle(document.documentElement).fontSize`);
  check('env', 'text-200 profile: root font size 32px (Chrome setting)', font === '32px', font);
  const answers = () =>
    network.filter((n) => n.method === 'POST' && n.path.endsWith('/proposal-answers'));
  const messagePosts = () =>
    network.filter((n) => n.method === 'POST' && n.path === '/api/conversations/messages');

  // Every profile and width at one state: a direct visit, then the layout, the box at the
  // newest message, Tab from the top to the box and Shift+Tab from the box back to the pane
  // header, every stop on screen and not covered.
  const matrix = async (state) => {
    for (const [page, tag] of [
      [cust, ''],
      [big, 'text-200-'],
    ]) {
      for (const width of [360, 768, 1280]) {
        const name = `${state}-${tag}${width}`;
        await visit(page, width);
        await sleep(300);
        const open = await page.eval(VIEW);
        save(`ui/view-${name}.json`, open);
        check(
          'ui',
          `${name}: opens at the newest message, the box on screen and not covered, no horizontal scroll`,
          open.box?.inView && !open.box.coveredBy && open.last?.inView && open.page.over <= 0,
          JSON.stringify(open),
        );
        await capture(page, name, { h1: 'Tin nhắn với studio' });
        const down = await tabTo(page, IN_BOX, { fromTop: true, limit: 140 });
        save(`keyboard/${name}-tab.json`, down.stops);
        check(
          'ui',
          `${name}: Tab from the top reaches the box (${down.stops.length} stops), every stop on screen and not covered`,
          down.reached && badStops(down.stops).length === 0,
          JSON.stringify(badStops(down.stops).slice(0, 3)),
        );
        const up = await tabTo(page, IN_HEAD, { shift: true, limit: 140 });
        save(`keyboard/${name}-shift-tab.json`, up.stops);
        check(
          'ui',
          `${name}: Shift+Tab from the box back to the pane header (${up.stops.length} stops), every stop on screen and not covered`,
          up.reached && badStops(up.stops).length === 0,
          JSON.stringify(badStops(up.stops).slice(0, 3)),
        );
        if (state === 'pending') {
          const stops = down.stops.filter(Boolean);
          check(
            'ui',
            `${name}: Đồng ý and Từ chối were Tab stops on the way, on screen and not covered`,
            ['Đồng ý', 'Từ chối'].every((t) =>
              stops.some((f) => f.name === t && f.inView && !f.coveredBy),
            ),
            JSON.stringify(stops.filter((f) => ['Đồng ý', 'Từ chối'].includes(f.name))),
          );
        }
      }
    }
  };

  // 1. Hoa changes her request (Tab + Enter on the chat's link, the form with keys, 1280 px).
  await cust.goto(CHAT, CHAT_READY, 1280);
  const toLink = await tabTo(
    cust,
    `e.innerText?.includes('Gửi yêu cầu đặt lịch') && e.tagName === 'A' && e.closest('.cu-pane')`,
    { fromTop: true, limit: 80 },
  );
  await cust.key('Enter');
  if (!toLink.reached || !(await cust.waitFor(FORM_READY)))
    throw new Error('the request form did not open from the chat');
  await fillRequestByKeyboard(cust, 'text-size-1280', {
    day: '10272026',
    time: '0900A',
    extras: ['Trang điểm'],
    text: 'Em muốn đổi sang 09:00 ngày 27/10, còn lại giữ nguyên ạ.',
  });
  const post = await submitTwice(cust, 'text-size-1280');
  check(
    'ui',
    `the request change: 201, ${OLD_PROPOSAL} invalidated with "${REASON}"`,
    post?.status === 201 &&
      post.response?.currentProposal?.status === 'invalidated' &&
      post.response.currentProposal.invalidationReason === REASON,
    JSON.stringify({ status: post?.status, cp: post?.response?.currentProposal?.status }),
  );
  await matrix('invalidated');

  // 2. Thảo's new proposal; the chat while it waits for Hoa.
  await signIn(admin, A1, 'thao@gradstudio.test', A1_READY, 1280);
  await adminSendProposal(admin);
  await matrix('pending');

  // 3. A successful Đồng ý with keys at 32 px and 360 px.
  await visit(big, 360);
  const walk = await tabTo(big, isText('Đồng ý'), { fromTop: true, limit: 80 });
  save('keyboard/accept-text-200-360-tab-stops.json', walk.stops);
  check(
    'ui',
    `keyboard text-200 360: Tab reaches Đồng ý of the pending proposal (${walk.stops.length} stops), every stop on screen and not covered`,
    walk.reached && badStops(walk.stops).length === 0,
    JSON.stringify(badStops(walk.stops).slice(0, 3)),
  );
  await big.shot('keyboard/accept-text-200-360-before');
  const a0 = answers().length;
  await big.key('Enter');
  await big.waitFor(
    `[...document.querySelectorAll('[role=log] .cu-card')].some(c => c.innerText.includes('Bạn đã đồng ý') && c.querySelector('.cu-card-title') === document.activeElement)`,
  );
  await sleep(500);
  const ans = answers().at(-1);
  const focusCard = await big.eval(FOCUS_CARD);
  const focusGeom = await big.eval(FOCUS);
  save('ui/accept-text-200-360.json', {
    ...(await big.eval(CHAT_STATE)),
    focusCard,
    focusGeom,
    answer: { request: ans?.requestBody, status: ans?.status },
  });
  check(
    'ui',
    'keyboard text-200 360: Enter on Đồng ý sends one POST (accepted), 201, Đã chốt lịch',
    answers().length === a0 + 1 &&
      ans?.requestBody?.decision === 'accepted' &&
      ans.status === 201 &&
      ans.response?.currentProposal?.status === 'accepted' &&
      ans.response?.status === 'Đã chốt lịch',
    JSON.stringify({ posts: answers().length - a0, status: ans?.status }),
  );
  check(
    'ui',
    'keyboard text-200 360: after Đồng ý the focus is on the heading of the card just accepted (Bạn đã đồng ý), on screen and not covered',
    focusCard?.tag === 'h3' &&
      focusCard.cardPill === 'Bạn đã đồng ý' &&
      focusCard.index === focusCard.count - 1 &&
      focusGeom?.inView &&
      !focusGeom.coveredBy,
    JSON.stringify({ focusCard, focusGeom }),
  );
  await big.shot('keyboard/accept-text-200-360-after');
  await matrix('accepted');

  // 4. At 32 px: PageDown through the whole thread, then a message sent with keys (360 px).
  for (const width of [360, 768, 1280]) {
    await visit(big, width);
    await big.eval(
      `(document.activeElement?.blur?.(), window.scrollTo(0, 0), document.body.focus(), true)`,
    );
    const ys = [await settledScroll(big)];
    const boxSeen = [];
    let end;
    for (let i = 0; i < 80; i++) {
      await big.key('PageDown', { pause: 0 });
      const y = await settledScroll(big);
      end = await big.eval(VIEW);
      if (end.box?.inView && !end.box.coveredBy) boxSeen.push(y);
      if (y === ys.at(-1)) break;
      ys.push(y);
    }
    const steps = ys.slice(1).map((y, i) => y - ys[i]);
    // The part of the screen below the shared sticky site header: a longer step would move
    // a line from under the header to above the screen without ever showing it.
    const readable = end.page.vh - Math.max(0, end.siteHeaderBottom ?? 0);
    save(`keyboard/pagedown-text-200-${width}.json`, { ys, steps, readable, boxSeen, end });
    check(
      'ui',
      `PageDown text-200 ${width}: from the top to the end of the page in ${steps.length} steps, each step no longer than the screen below the site header, the box on screen and not covered on the way`,
      steps.length > 0 &&
        end.page.scrollY >= end.page.max - 1 &&
        steps.every((s) => s > 0 && s <= readable) &&
        boxSeen.length > 0,
      JSON.stringify({ steps, readable, max: end.page.max, boxSeen }),
    );
  }
  await visit(big, 360);
  const toBox = await tabTo(big, `e.tagName === 'TEXTAREA'`, { fromTop: true, limit: 140 });
  const TEXT = 'Em cảm ơn studio, hẹn gặp ngày 27/10 ạ.';
  await big.insertText(TEXT);
  const m0 = messagePosts().length;
  await big.key('Enter');
  await big.waitFor(
    `[...document.querySelectorAll('[role=log] .cu-bubble')].some(b => b.innerText.includes(${JSON.stringify(TEXT)}))`,
  );
  await sleep(500);
  const sentPost = messagePosts().at(-1);
  const afterSend = await big.eval(VIEW);
  const sendFocus = await big.eval(FOCUS);
  save('ui/send-text-200-360.json', { afterSend, sendFocus, status: sentPost?.status });
  check(
    'ui',
    'send text-200 360: Tab reaches the box, Enter sends one POST (kind text), 201; the new message ends on screen just above the box, below the site header; the focused box on screen and not covered',
    toBox.reached &&
      badStops(toBox.stops).length === 0 &&
      messagePosts().length === m0 + 1 &&
      sentPost?.requestBody?.kind === 'text' &&
      sentPost.status === 201 &&
      (await big.eval(
        `[...document.querySelectorAll('[role=log] .cu-messages > li')].at(-1)?.innerText.includes(${JSON.stringify(TEXT)})`,
      )) &&
      afterSend.last?.bottom > afterSend.siteHeaderBottom &&
      afterSend.last.bottom <= afterSend.box?.top &&
      sendFocus?.tag === 'textarea' &&
      sendFocus.inView &&
      !sendFocus.coveredBy,
    JSON.stringify({
      stops: badStops(toBox.stops).slice(0, 2),
      posts: messagePosts().length - m0,
      status: sentPost?.status,
      last: afterSend.last,
      sendFocus,
    }),
  );
  await big.shot('keyboard/send-text-200-360');

  // 5. Thảo creates the booking; the booked chat.
  const code = await adminCreateBooking(admin);
  await matrix('booked');
  // A reload keeps the position the page had (the app's ScrollManager): here the newest
  // message, where the direct visit opened it.
  await visit(big, 360);
  await big.reload(CHAT_READY);
  await sleep(300);
  const reloaded = await big.eval(VIEW);
  const reloadState = await big.eval(CHAT_STATE);
  check(
    'ui',
    `reload text-200 360: the booked thread (${code}) at its newest message, the box on screen and not covered, no horizontal scroll, the page scrolls`,
    code &&
      reloadState.bookingLink === `/lich-chup/${code}` &&
      reloaded.box?.inView &&
      !reloaded.box.coveredBy &&
      reloaded.page.over <= 0 &&
      reloaded.page.max > 0,
    JSON.stringify({ link: reloadState.bookingLink, view: reloaded }),
  );
  const toDetails = await tabTo(big, isText('Chi tiết'), { fromTop: true, limit: 40 });
  await big.key('Enter');
  await big.waitFor(`document.getElementById('cu-details')?.open`);
  await sleep(300);
  const inDetails = await big.eval(FOCUS);
  const sheet = await big.eval(`(() => {
    const d = document.getElementById('cu-details');
    const r = d.getBoundingClientRect();
    return { open: d.open, top: Math.round(r.top), bottom: Math.round(r.bottom), scrolls: d.scrollHeight > d.clientHeight, focusInside: d.contains(document.activeElement), link: d.querySelector('a[href^="/lich-chup/"]')?.getAttribute('href') ?? null };
  })()`);
  await big.shot('keyboard/details-text-200-360');
  check(
    'ui',
    `Chi tiết text-200 360 (Tab + Enter): the sheet opens with focus inside, on screen and not covered, Xem chi tiết booking ${code}`,
    toDetails.reached &&
      badStops(toDetails.stops).length === 0 &&
      sheet.open &&
      sheet.focusInside &&
      inDetails?.inView &&
      !inDetails.coveredBy &&
      sheet.link === `/lich-chup/${code}`,
    JSON.stringify({ sheet, inDetails }),
  );
  await big.key('Escape');
  await sleep(300);
  const back = await big.eval(FOCUS);
  check(
    'ui',
    'Chi tiết text-200 360: Esc closes it, focus back on Chi tiết, on screen and not covered',
    back?.name === 'Chi tiết' && back.inView && !back.coveredBy,
    JSON.stringify(back),
  );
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
    check('env', 'Nu: output readable', false, String(run.stderr || run.error || '').slice(0, 300));
    return;
  }
  for (const m of messages) m.url = m.url?.replace(/^.*[\\/]html[\\/]/, 'html/');
  const errors = messages.filter((m) => m.type === 'error' || m.subType === 'fatal');
  const warnings = messages.filter((m) => m.type === 'info' && m.subType === 'warning');
  save('w3c.json', {
    checker: {
      name: 'Nu HTML Checker (vnu.jar), local',
      version: version.stdout.trim(),
      sha256: sha256(readFileSync(args.vnu)),
      java: (javaVersion.stderr || javaVersion.stdout).split('\n')[0].trim(),
      command: 'java -jar vnu.jar --format json --html <rendered documents>',
    },
    exitCode: run.status,
    errors: errors.length,
    warnings: warnings.length,
    messages,
    documents: RENDERED.map(({ name, sha256: hash }) => ({ name, sha256: hash })),
  });
  check(
    'ui',
    `Nu: ${RENDERED.length} rendered customer documents, 0 errors (${warnings.length} warnings)`,
    RENDERED.length > 0 && errors.length === 0 && run.status === 0,
    errors
      .slice(0, 4)
      .map((m) => `${m.url}:${m.lastLine} ${m.message}`)
      .join(' | '),
  );
}

// ---------- main ----------
async function main() {
  for (const [name, port] of [
    ['preview', PORT],
    ['DevTools customer', CDP],
    ['DevTools customer-text-200', CDP + 1],
    ['DevTools admin', CDP + 2],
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
  const browsers = {
    cust: new Browser('customer', CDP, 0),
    big: new Browser('customer-text-200', CDP + 1, 32),
    admin: new Browser('admin', CDP + 2, 0),
  };
  const env = { scenario: SCENARIO, node: process.version, build: args.build };
  const started = new Date().toISOString();
  try {
    for (let i = 0; i < 150; i++) {
      try {
        if ((await fetch(BASE)).ok) break;
      } catch {
        await sleep(100);
      }
    }
    env.buildIndexSha256 = sha256(readFileSync(join(args.build, 'index.html')));
    for (const b of Object.values(browsers)) await b.start();
    env.chrome = browsers.cust.version;
    const pages = {
      cust: await browsers.cust.newPage(),
      big: await browsers.big.newPage(),
      admin: await browsers.admin.newPage(),
    };
    if (SCENARIO === 'change') await runChange(pages);
    else if (SCENARIO === 'costume') await runCostume(pages);
    else await runTextSize(pages);
  } catch (err) {
    check('env', 'run completed', false, err.stack ?? err.message);
  } finally {
    check('env', 'no page exceptions', exceptions.length === 0, exceptions.join(' | '));
    check('env', 'no request to another host', foreign.length === 0, foreign.slice(0, 5).join(' '));
    for (const b of Object.values(browsers)) await b.stop();
    preview.kill();
  }
  runVnu();
  const leaked = SECRETS.some((t) => JSON.stringify(network).includes(t));
  check('env', 'network.json holds no token', !leaked);
  if (!leaked)
    save(
      'network.json',
      network.map(({ at, ...rest }) => ({ ...rest, ms: at - Date.parse(started) })),
    );
  const failed = results.filter((r) => !r.ok);
  save('results.json', {
    environment: env,
    started,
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
