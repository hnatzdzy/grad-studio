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
//   prefill-before, prefill, prefill-race, prefill-gone  (added for O1, brief of 10/12/2026
//            18:45; output in checks/customer-request-prefill/, see its README) /yeu-cau opened
//            from a thread must start from the customer's latest stored request of that thread.
//            prefill-before only reads (the build before the fix). prefill: Hoa's costume-only
//            and day changes through the prefilled form, Back/Forward/reload, layout at 16/32 px,
//            the thread's load errors. prefill-race: Linh, with real GET answers held back over
//            CDP (Fetch). prefill-gone: Bảo, a thread without a request, the package query, then
//            his saved package and extra taken out of the catalogue by a fixture of checks/.
//            prefill-refresh (brief of 20:04): Bảo's prefilled form stays open while a fixture
//            changes the catalogue; Tải lại danh sách gói reloads it on the same document.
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
    // prefill-gone only: the env file the catalogue fixture reads DATABASE_URL from.
    'fixture-env': { type: 'string' },
  },
});
const SCENARIO = args.scenario;
const SCENARIOS = ['change', 'costume', 'text-size'];
const PREFILL = ['prefill-before', 'prefill', 'prefill-race', 'prefill-gone', 'prefill-refresh'];
if (![...SCENARIOS, ...PREFILL].includes(SCENARIO))
  throw new Error(`--scenario ${[...SCENARIOS, ...PREFILL].join('|')}`);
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
    this.paused = []; // Fetch.requestPaused events (prefill-race: answers held back)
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
    if (msg.method === 'Fetch.requestPaused') {
      this.paused.push({ requestId: p.requestId, url: p.request.url, sessionId: msg.sessionId });
    } else if (msg.method === 'Runtime.exceptionThrown') {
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
  // Added for O1: Ctrl+A in the focused field (the editing command select-all), so that typing
  // replaces a prefilled value instead of adding to it.
  async selectAll() {
    const key = { key: 'a', code: 'KeyA', windowsVirtualKeyCode: 65, modifiers: 2 };
    await this.send('Input.dispatchKeyEvent', {
      type: 'rawKeyDown',
      ...key,
      commands: ['selectAll'],
    });
    await this.send('Input.dispatchKeyEvent', { type: 'keyUp', ...key });
    await sleep(40);
  }
  // Added for O1 (prefill-race): real answers of matching requests are held at the response
  // stage until release(); nothing is changed, made up or dropped.
  async hold(urlPattern) {
    await this.send('Fetch.enable', { patterns: [{ urlPattern, requestStage: 'Response' }] });
  }
  heldNow() {
    return this.browser.paused.filter((r) => r.sessionId === this.sessionId);
  }
  async waitHeld(ms = 10000) {
    const end = Date.now() + ms;
    while (Date.now() < end && !this.heldNow().length) await sleep(50);
    return this.heldNow().length > 0;
  }
  async release() {
    const held = this.heldNow();
    this.browser.paused = this.browser.paused.filter((r) => r.sessionId !== this.sessionId);
    for (const r of held) await this.send('Fetch.continueResponse', { requestId: r.requestId });
    await this.send('Fetch.disable');
    return held.map((r) => r.url.slice(BASE.length));
  }
  // Added for O1: the next matching request fails as if the network were down (CDP
  // Fetch.failRequest, before it reaches the server).
  async failOnce(urlPattern) {
    await this.send('Fetch.enable', { patterns: [{ urlPattern, requestStage: 'Request' }] });
    return async () => {
      const ok = await this.waitHeld();
      const held = this.heldNow();
      this.browser.paused = this.browser.paused.filter((r) => r.sessionId !== this.sessionId);
      for (const r of held)
        await this.send('Fetch.failRequest', {
          requestId: r.requestId,
          errorReason: 'InternetDisconnected',
        });
      await this.send('Fetch.disable');
      return ok;
    };
  }
  async timezone(timezoneId) {
    await this.send('Emulation.setTimezoneOverride', { timezoneId });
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
// Changed for O1 (the form now starts from the latest stored request): every value is set to
// the one given, whatever the form started with. The shoot type and the text are selected
// (Ctrl+A) before typing, and only the extras whose box differs from `extras` (the whole wanted
// list) get a Space. The values sent and the checks on them are unchanged. `pkg` (default
// "none") and `headcount` were added for the prefill-gone scenario. The prefill itself is
// checked by the callers before this runs.
async function fillRequestByKeyboard(
  page,
  tag,
  { day, time, extras, text, pkg = 'none', shootType = 'Tốt nghiệp cá nhân', headcount },
) {
  const stops = [];
  const step = async (label, until, opts) => {
    const walk = await tabTo(page, until, opts);
    stops.push(...walk.stops);
    if (!walk.reached) throw new Error(`keyboard ${tag}: Tab did not reach ${label}`);
  };
  await step('the package radios', `e.name === 'packageId'`, { fromTop: true });
  // Arrow keys move the checked radio; "Chưa chọn gói" is the last one.
  const onPkg = `document.activeElement.value === ${JSON.stringify(pkg)} && document.activeElement.checked`;
  for (let i = 0; i < 8; i++) {
    if (await page.eval(onPkg)) break;
    await page.key('ArrowDown');
  }
  const none = await page.eval(onPkg);
  if (pkg === 'none') {
    await step('Loại buổi chụp', isId('yc-shoot'), { limit: 5 });
    await page.selectAll();
    await page.insertText(shootType);
  }
  if (headcount !== undefined) {
    await step('Số người', isId('yc-headcount'), { limit: 5 });
    await page.selectAll();
    await page.insertText(headcount);
  }
  await step('Ngày', isId('yc-date'), { limit: 5 });
  await page.typeKeys(day); // en-US segments: MMDDYYYY
  await step('Giờ bắt đầu', isId('yc-time'), { limit: 6 });
  await page.typeKeys(time); // en-US segments: HHMM and A/P
  const boxes = await page.eval(
    `[...document.querySelectorAll('input[name=extras]')].map((e) => ({ name: e.value, checked: e.checked }))`,
  );
  for (const { name } of boxes.filter((b) => b.checked !== extras.includes(b.name))) {
    await step(name, `e.type === 'checkbox' && e.value === ${JSON.stringify(name)}`, { limit: 10 });
    await page.key(' ');
  }
  await step('Lời nhắn', isId('yc-text'), { limit: 10 });
  await page.selectAll();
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
// `chat` (added for O1) is the thread the app must move to; Hoa's by default.
async function submitTwice(page, tag, chat = CHAT) {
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
    `submit ${tag}: two Enter presses send one POST /api/conversations/messages and the app moves to ${chat}`,
    moved && posts.length === before + 1 && (await page.path()) === chat,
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
  // Added for O1: checked before the helper changes anything.
  await checkPrefill(cust, 'change-1280 opened from the chat', latestRequestOf(conv0));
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
    `({ path: location.pathname + location.search, date: document.getElementById('yc-date')?.value, time: document.getElementById('yc-time')?.value, text: document.getElementById('yc-text')?.value })`,
  );
  // Changed for O1: Back opens the form again, which now starts from the latest stored request
  // (the one just sent, 27/10 09:00) with an empty message; before O1 it was empty.
  check(
    'ui',
    'Back: the request form again, from the request just sent (2026-10-27 09:00), empty message, nothing sent again',
    back.path === formPath &&
      back.date === '2026-10-27' &&
      back.time === '09:00' &&
      back.text === '' &&
      postsNow() === p0,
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
    // Added for O1: the form starts from the latest stored request, checked before any key.
    const latest = latestRequestOf(
      (await inspectApi(`/api/conversations/${CONV}`, token)).body?.conversation,
    );
    await checkPrefill(cust, `${tag} opened from the chat`, latest);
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
  // Added for O1: the form starts from the latest stored request, checked before any key.
  await checkPrefill(cust, 'text-size-1280 opened from the chat', latestRequestOf(conv0));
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

// ---------- O1: the request form starts from the latest stored request (brief of 18:45) ----------
const FORM_PATH = `/yeu-cau?conversationId=${CONV}`;
const HOA = 'hoa@gradstudio.test';
const LINH = 'linh@gradstudio.test';
const BAO = 'bao@gradstudio.test';
const FORM_H1 = 'Gửi yêu cầu đặt lịch';
// yc-pkg-gone and yc-extras-missing were added for the catalogue-refresh brief of 20:04.
const NOTICE_IDS = [
  'yc-source',
  'yc-pkg-saved',
  'yc-extras-saved',
  'yc-when-saved',
  'yc-pkg-query',
  'yc-pkg-gone',
  'yc-extras-missing',
];
// What the form shows: the checked package, each field, the checked extras, the notices.
const FORM_STATE = `(() => {
  const f = document.querySelector('form.cu-form');
  if (!f) return null;
  const text = (e) => (e?.innerText ?? '').trim().replace(/\\s+/g, ' ');
  return {
    path: location.pathname + location.search,
    packageId: f.querySelector('input[name=packageId]:checked')?.value ?? null,
    shootType: document.getElementById('yc-shoot')?.value ?? null,
    headcount: document.getElementById('yc-headcount')?.value ?? null,
    date: document.getElementById('yc-date').value,
    time: document.getElementById('yc-time').value,
    extras: [...f.querySelectorAll('input[name=extras]:checked')].map((e) => e.value),
    text: document.getElementById('yc-text').value,
    notices: Object.fromEntries(${JSON.stringify(NOTICE_IDS)}.map((id) => [id, text(document.getElementById(id)) || null])),
  };
})()`;
// The loading and error states of the page (no form).
const PAGE_STATE = `(() => {
  const text = (e) => (e?.innerText ?? '').trim().replace(/\\s+/g, ' ');
  return {
    path: location.pathname + location.search,
    form: Boolean(document.querySelector('form.cu-form')),
    submit: Boolean(document.querySelector('.cu-submit button')),
    status: [...document.querySelectorAll('main [role=status]')].map((e) => e.getAttribute('aria-label') || text(e)),
    alert: text(document.querySelector('main .async-error')) || null,
    retry: Boolean([...document.querySelectorAll('main .async-error button')].find((b) => b.innerText.trim() === 'Thử lại')),
    unbound: [...document.querySelectorAll('main a')].map(text).find((t) => t.includes('không gắn với cuộc trò chuyện')) ?? null,
  };
})()`;
const WAIT_FORM_OR_ERROR = `document.getElementById('yc-text') || document.querySelector('main .async-error')`;

// The latest bookingRequest of the customer in a detail answer (messages oldest first).
function latestRequestOf(conversation) {
  const all = (conversation?.messages ?? []).filter(
    (m) => m.kind === 'bookingRequest' && m.senderId === conversation.customerId,
  );
  return all.at(-1)?.request ?? null;
}
// The form a stored request should give. The day and time are read from the text of
// preferredStart, which the API writes with +07:00 (checked here), not computed like the app.
function expectedForm(request, { perPerson = false } = {}) {
  if (!request) {
    return {
      packageId: null,
      shootType: null,
      headcount: null,
      date: '',
      time: '',
      extras: [],
      text: '',
    };
  }
  const noPackage = request.packageId === null;
  if (!/\+07:00$/.test(request.preferredStart)) throw new Error('preferredStart not at +07:00');
  return {
    packageId: noPackage ? 'none' : request.packageId,
    shootType: noPackage ? request.shootType : null,
    headcount: noPackage || perPerson ? String(request.headcount ?? '') : null,
    date: request.preferredStart.slice(0, 10),
    time: request.preferredStart.slice(11, 16),
    extras: [...request.extras].sort(),
    text: '',
  };
}
const FIELDS = ['packageId', 'shootType', 'headcount', 'date', 'time', 'extras', 'text'];
function formDiff(form, want) {
  if (!form) return ['no form'];
  return FIELDS.filter(
    (k) =>
      JSON.stringify(k === 'extras' ? [...form.extras].sort() : form[k]) !==
      JSON.stringify(want[k]),
  ).map((k) => `${k}: ${JSON.stringify(form[k])} ≠ ${JSON.stringify(want[k])}`);
}
// The form as it is now must equal what `request` gives; saved under ui/form-<file>.json.
async function checkPrefill(page, tag, request, opts = {}) {
  const form = await page.eval(FORM_STATE);
  const want = expectedForm(request, opts);
  const diff = formDiff(form, want);
  save(`ui/form-${tag.replace(/[^a-z0-9-]+/gi, '-').toLowerCase()}.json`, { form, want, diff });
  check(
    'ui',
    `${tag}: the form starts from the latest stored request (${request ? `${want.packageId}, ${want.date} ${want.time}, ${want.extras.join(' + ') || 'no extra'}` : 'none: empty form'}), message empty`,
    diff.length === 0,
    diff.join('; ') || JSON.stringify(form?.notices ?? null),
  );
  return form;
}
const getsOf = (id) =>
  network.filter((n) => n.method === 'GET' && n.path === `/api/conversations/${id}`).length;
// The customer's writes (the sign-in POST is not one).
const postCount = () =>
  network.filter((n) => n.method === 'POST' && n.path.startsWith('/api/conversations')).length;
const deepEqual = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// Hoa's fixture, checked before any action of the prefill scenarios.
async function hoaStart(cust, width = 1280) {
  const token = await signIn(cust, CHAT, HOA, CHAT_READY, width);
  const api = await inspectApi(`/api/conversations/${CONV}`, token);
  const conv0 = api.body?.conversation;
  const request = latestRequestOf(conv0);
  const fresh =
    api.status === 200 &&
    conv0.currentProposal?.status === 'accepted' &&
    conv0.currentProposal?.packageId === 'pkg-tot-nghiep-premium' &&
    !conv0.bookingCode &&
    conv0.messages.length === 3 &&
    request?.packageId === null;
  check(
    'setup',
    `${CONV}: accepted Premium proposal, latest request without a package, no booking, 3 messages (fresh seed)`,
    fresh,
    api.status,
  );
  if (!fresh) throw new Error('Run setup.mjs (fresh seed) and restart Express first');
  save('api/0-source-thread.json', shape(conv0));
  save('api/0-latest-request.json', request);
  return { token, conv0, request };
}

// The four ways into the form of Hoa's thread, each checked against her latest stored request.
// Shared by prefill-before (old build, expected to fail: that is O1) and prefill.
async function openCases(cust, request) {
  // 1. The chat's link (mouse, 1280 px), as the customer reaches it.
  await cust.goto(CHAT, CHAT_READY, 1280);
  const gets0 = getsOf(CONV);
  await cust.click(
    `[...document.querySelectorAll('.cu-pane a')].find(a => a.innerText.includes('Gửi yêu cầu đặt lịch'))`,
  );
  await cust.waitFor(FORM_READY);
  const linkPath = await cust.path();
  const query = Object.fromEntries(new URLSearchParams(linkPath.split('?')[1] ?? ''));
  save('ui/link-query.json', { path: linkPath, query });
  observe('the chat link opens', { path: linkPath, query });
  await checkPrefill(cust, 'from the chat link', request);
  await cust.shot('shots/form-from-chat-1280');
  observe('GET of the thread while the form opened from the chat', getsOf(CONV) - gets0);
  // 2. Reload of that entry.
  await cust.reload(FORM_READY);
  await checkPrefill(cust, 'after a reload', request);
  // 3. Direct URL with the thread only.
  await cust.goto(FORM_PATH, FORM_READY, 1280);
  await checkPrefill(cust, 'direct URL with conversationId', request);
  // 4. Direct URL with Premium in the query as well: the thread's request wins.
  await cust.goto(
    `/yeu-cau?packageId=pkg-tot-nghiep-premium&conversationId=${CONV}`,
    FORM_READY,
    1280,
  );
  const both = await checkPrefill(
    cust,
    'direct URL with packageId=Premium and conversationId',
    request,
  );
  check(
    'ui',
    'with packageId=Premium and conversationId: Premium is not selected and no package-query notice',
    both?.packageId !== 'pkg-tot-nghiep-premium' && !both?.notices['yc-pkg-query'],
    JSON.stringify(both?.packageId),
  );
  await cust.shot('shots/form-both-queries-1280');
}

// ---- prefill-before: the build before the fix, reads only ----
async function runPrefillBefore({ cust }) {
  const { request } = await hoaStart(cust);
  const p0 = postCount();
  await openCases(cust, request);
  check('ui', 'prefill-before: no POST (this scenario only reads)', postCount() === p0);
}

// Opens the form from Hoa's chat with Tab + Enter at `width`.
async function openFromChatByKeys(page, width, chat = CHAT) {
  await page.goto(chat, CHAT_READY, width);
  const walk = await tabTo(
    page,
    `e.innerText?.includes('Gửi yêu cầu đặt lịch') && e.tagName === 'A' && e.closest('.cu-pane')`,
    { fromTop: true, limit: 80 },
  );
  await page.key('Enter');
  const ok = walk.reached && (await page.waitFor(FORM_READY));
  if (!ok) throw new Error(`the form did not open from ${chat} at ${width}px`);
}

// Only the named extras are toggled with Space and the message typed; nothing else is touched.
async function toggleAndSend(page, tag, toggles, text) {
  const stops = [];
  for (const [i, name] of toggles.entries()) {
    const walk = await tabTo(page, `e.type === 'checkbox' && e.value === ${JSON.stringify(name)}`, {
      fromTop: i === 0,
      limit: 40,
    });
    stops.push(...walk.stops);
    if (!walk.reached) throw new Error(`${tag}: Tab did not reach ${name}`);
    await page.key(' ');
  }
  const walk = await tabTo(page, isId('yc-text'), { fromTop: toggles.length === 0, limit: 40 });
  stops.push(...walk.stops);
  if (!walk.reached) throw new Error(`${tag}: Tab did not reach Lời nhắn`);
  await page.insertText(text);
  const form = await page.eval(FORM_STATE);
  const toSubmit = await tabTo(page, isText('Gửi yêu cầu'), { limit: 5 });
  stops.push(...toSubmit.stops);
  save(`keyboard/${tag}-tab-stops.json`, stops);
  check(
    'ui',
    `keyboard ${tag}: every Tab stop on screen and not covered (${stops.length} stops)`,
    toSubmit.reached && badStops(stops).length === 0,
    JSON.stringify(badStops(stops).slice(0, 3)),
  );
  return form;
}

// ---- prefill: Hoa, the fixed build ----
async function runPrefill({ cust, big }) {
  const { token, conv0, request } = await hoaStart(cust);
  await openCases(cust, request);
  const proposal0 = conv0.currentProposal;
  const p0 = postCount();
  check('ui', 'opening, reloading and the direct URLs send no POST', postCount() === p0);

  // Costume-only changes: add Thuê áo cử nhân (360), add Thuê áo dài too (768), remove both (1280).
  const costumeRuns = [
    ['costume-add-360', 360, ['Thuê áo cử nhân'], ['Trang điểm', 'Thuê áo cử nhân']],
    ['costume-both-768', 768, ['Thuê áo dài'], ['Trang điểm', 'Thuê áo cử nhân', 'Thuê áo dài']],
    ['costume-remove-1280', 1280, ['Thuê áo cử nhân', 'Thuê áo dài'], ['Trang điểm']],
  ];
  let n = 1;
  for (const [tag, width, toggles, extras] of costumeRuns) {
    const before = (await inspectApi(`/api/conversations/${CONV}`, token)).body?.conversation;
    const latest = latestRequestOf(before);
    await openFromChatByKeys(cust, width);
    await checkPrefill(cust, `${tag} opened from the chat`, latest);
    const text = `Em chỉ đổi áo (${extras.join(', ')}), còn lại giữ nguyên ạ.`;
    await toggleAndSend(cust, tag, toggles, text);
    await cust.shot(`shots/${tag}-form`);
    const post = await submitTwice(cust, tag);
    await sleep(300);
    save(`api/${n}-${tag}-ui-post.json`, {
      request: post?.requestBody,
      status: post?.status,
      response: post?.response,
    });
    const want = {
      packageId: null,
      preferredStart: '2026-10-26T09:00:00+07:00',
      extras,
      shootType: 'Tốt nghiệp cá nhân',
    };
    const sent = post?.requestBody?.request ?? {};
    check(
      'ui',
      `${tag}: the body differs from the latest request only in its costumes (packageId null, Tốt nghiệp cá nhân, 2026-10-26T09:00:00+07:00, ${extras.join(' + ')}, no headcount) and names ${CONV}`,
      post?.requestBody?.conversationId === CONV &&
        Object.keys(sent).sort().join() === 'extras,packageId,preferredStart,shootType' &&
        sent.packageId === null &&
        sent.shootType === want.shootType &&
        sent.preferredStart === want.preferredStart &&
        deepEqual([...sent.extras].sort(), [...extras].sort()),
      JSON.stringify(post?.requestBody),
    );
    check(
      'ui',
      `${tag}: answer 201 to ${CONV}, proposal ${proposal0.proposalId} still accepted with the same snapshot, Đã chốt lịch`,
      post?.status === 201 &&
        post.response?.conversationId === CONV &&
        post.response?.status === 'Đã chốt lịch' &&
        deepEqual(post.response?.currentProposal, proposal0),
      JSON.stringify({ status: post?.status, cp: post?.response?.currentProposal?.status }),
    );
    n += 1;
  }
  const api1 = (await inspectApi(`/api/conversations/${CONV}`, token)).body?.conversation;
  save('api/4-after-costumes.json', shape(api1));
  check(
    'api-inspect',
    'GET after the three costume-only requests: 6 messages, the first 3 unchanged, proposal accepted with the same snapshot, Đã chốt lịch, no booking',
    api1?.messages.length === 6 &&
      deepEqual(api1.messages.slice(0, 3), conv0.messages) &&
      deepEqual(api1.currentProposal, proposal0) &&
      api1.status === 'Đã chốt lịch' &&
      !api1.bookingCode,
    JSON.stringify({ n: api1?.messages.length, cp: api1?.currentProposal?.status }),
  );

  // A real change: only the day, 26/10 → 27/10 (1280).
  await openFromChatByKeys(cust, 1280);
  await checkPrefill(cust, 'day-change-1280 opened from the chat', latestRequestOf(api1));
  const toDate = await tabTo(cust, isId('yc-date'), { fromTop: true, limit: 40 });
  if (!toDate.reached) throw new Error('Tab did not reach Ngày');
  await cust.typeKeys('10272026');
  await toggleAndSend(
    cust,
    'day-change-1280',
    [],
    'Em muốn đổi sang ngày 27/10, giờ giữ nguyên ạ.',
  );
  const formPath = await cust.path();
  const post = await submitTwice(cust, 'day-change-1280');
  await sleep(300);
  save('api/5-day-change-ui-post.json', {
    request: post?.requestBody,
    status: post?.status,
    response: post?.response,
  });
  const sent = post?.requestBody?.request ?? {};
  check(
    'ui',
    'day-change-1280: the body is the latest request with only preferredStart moved to 2026-10-27T09:00:00+07:00',
    sent.packageId === null &&
      sent.shootType === 'Tốt nghiệp cá nhân' &&
      sent.preferredStart === '2026-10-27T09:00:00+07:00' &&
      deepEqual(sent.extras, ['Trang điểm']) &&
      !('headcount' in sent),
    JSON.stringify(sent),
  );
  check(
    'ui',
    `day-change-1280: answer 201, ${proposal0.proposalId} invalidated with "${REASON}", Đang tư vấn`,
    post?.status === 201 &&
      post.response?.currentProposal?.status === 'invalidated' &&
      post.response.currentProposal.invalidationReason === REASON &&
      post.response.status === 'Đang tư vấn',
    JSON.stringify({ status: post?.status, cp: post?.response?.currentProposal?.status }),
  );
  const api2 = (await inspectApi(`/api/conversations/${CONV}`, token)).body?.conversation;
  save('api/6-after-day-change.json', shape(api2));
  check(
    'api-inspect',
    'GET after the day change: 7 messages, the first 6 unchanged, proposal invalidated with the reason, items unchanged',
    api2?.messages.length === 7 &&
      deepEqual(api2.messages.slice(0, 6), api1.messages) &&
      api2.currentProposal.status === 'invalidated' &&
      api2.currentProposal.invalidationReason === REASON &&
      deepEqual(api2.currentProposal.items, proposal0.items),
    JSON.stringify({ n: api2?.messages.length, cp: api2?.currentProposal?.status }),
  );
  const latest2 = latestRequestOf(api2);

  // Reload, Back, Forward: the latest request again, nothing sent.
  const p1 = postCount();
  await cust.reload(CHAT_READY);
  await cust.historyGo(-1, FORM_READY);
  check(
    'ui',
    'Back from the chat: the form entry again',
    (await cust.path()) === formPath,
    await cust.path(),
  );
  await checkPrefill(cust, 'Back to the form after the day change', latest2);
  await cust.historyGo(1, CHAT_READY);
  check('ui', 'Forward: the chat again', (await cust.path()) === CHAT, await cust.path());
  await cust.goto(FORM_PATH, FORM_READY, 1280);
  await checkPrefill(
    cust,
    'direct URL after the day change (two requests later than the seed)',
    latest2,
  );
  check('ui', 'reload, Back, Forward and the direct URL send no POST', postCount() === p1);

  // Layout, keyboard and HTML of the prefilled form: 360/768/1280 at Chrome text 16 and 32 px.
  await signIn(big, FORM_PATH, HOA, FORM_READY, 360);
  const font = await big.eval(`getComputedStyle(document.documentElement).fontSize`);
  check('env', 'text-200 profile: root font size 32px (Chrome setting)', font === '32px', font);
  for (const [page, size] of [
    [cust, 16],
    [big, 32],
  ]) {
    for (const width of [360, 768, 1280]) {
      const tag = `form-text-${size}-${width}`;
      await page.goto(FORM_PATH, FORM_READY, width);
      await checkPrefill(page, `${tag}`, latest2);
      await capture(page, tag, { h1: FORM_H1 });
      const walk = await tabTo(page, isText('Gửi yêu cầu'), { fromTop: true, limit: 60 });
      save(`keyboard/${tag}-tab-stops.json`, walk.stops);
      check(
        'ui',
        `keyboard ${tag}: Tab from the top reaches Gửi yêu cầu (${walk.stops.length} stops), every stop on screen and not covered`,
        walk.reached && badStops(walk.stops).length === 0,
        JSON.stringify(badStops(walk.stops).slice(0, 3)),
      );
      // The message is empty: Enter on Gửi yêu cầu shows the error, focus on Lời nhắn.
      if (width === 360) {
        const p2 = postCount();
        await page.key('Enter');
        await sleep(300);
        const err = await page.eval(`(() => {
          const t = document.getElementById('yc-text');
          return {
            summary: document.querySelector('.cu-form-error')?.innerText.trim() ?? null,
            message: document.getElementById('yc-text-error')?.innerText.trim() ?? null,
            invalid: t.getAttribute('aria-invalid'),
            describedBy: t.getAttribute('aria-describedby'),
          };
        })()`);
        const focus = await page.eval(FOCUS);
        save(`ui/${tag}-empty-message-error.json`, { err, focus });
        check(
          'ui',
          `${tag}: Enter with an empty message sends nothing, shows the field error tied to Lời nhắn and focuses it, on screen and not covered`,
          postCount() === p2 &&
            err.message === 'Nhập lời nhắn cho studio.' &&
            err.invalid === 'true' &&
            err.describedBy.includes('yc-text-error') &&
            focus?.id === 'yc-text' &&
            focus.inView &&
            !focus.coveredBy,
          JSON.stringify({ err, focus }),
        );
        await capture(page, `${tag}-error`, { h1: FORM_H1 });
      }
    }
  }

  // The thread cannot be read: 403 (Linh's thread), 404, a network failure. Never an empty form.
  for (const [tag, id, code] of [
    ['forbidden', 'conv-linh-1024', 403],
    ['not-found', 'conv-khong-co', 404],
  ]) {
    const g0 = getsOf(id);
    const p2 = postCount();
    await cust.goto(`/yeu-cau?conversationId=${id}`, WAIT_FORM_OR_ERROR, 1280);
    const st = await cust.eval(PAGE_STATE);
    save(`ui/thread-${tag}.json`, st);
    const status = network.filter((x) => x.path === `/api/conversations/${id}`).at(-1)?.status;
    check(
      'ui',
      `thread ${tag} (${code}): an error with Thử lại and a link to a request without the thread; no form, no other thread, no POST`,
      status === code &&
        !st.form &&
        st.alert?.startsWith('Chưa tải được yêu cầu trước') &&
        st.retry &&
        Boolean(st.unbound) &&
        st.path === `/yeu-cau?conversationId=${id}` &&
        postCount() === p2,
      JSON.stringify({ status, ...st }),
    );
    await capture(cust, `thread-${tag}-1280`, { h1: FORM_H1 });
    const walk = await tabTo(cust, isText('Thử lại'), { fromTop: true, limit: 40 });
    await cust.key('Enter');
    await cust.waitFor(WAIT_FORM_OR_ERROR);
    await sleep(300);
    const again = await cust.eval(PAGE_STATE);
    check(
      'ui',
      `thread ${tag}: Thử lại by keyboard sends one more GET and shows the error again, no form`,
      walk.reached && getsOf(id) === g0 + 2 && !again.form && Boolean(again.alert),
      JSON.stringify({ gets: getsOf(id) - g0, form: again.form }),
    );
  }
  // Network failure (interfered: the first GET of the thread is failed by CDP before it is
  // sent), then Thử lại recovers with the real answer.
  const g1 = getsOf(CONV);
  const fail = await cust.failOnce(`*/api/conversations/${CONV}`);
  await cust.size(360);
  await cust.send('Page.navigate', { url: `${BASE}${FORM_PATH}` });
  const failed = await fail();
  await cust.waitFor(WAIT_FORM_OR_ERROR);
  await sleep(300);
  const down = await cust.eval(PAGE_STATE);
  save('ui/thread-network-failed.json', down);
  check(
    'ui',
    'network failure (interfered over CDP): the thread error with Thử lại, no form, no link away (Thử lại can help)',
    failed &&
      !down.form &&
      down.alert?.includes('Không kết nối được máy chủ') &&
      down.retry &&
      !down.unbound,
    JSON.stringify(down),
  );
  await cust.shot('shots/thread-network-failed-360');
  const toRetry = await tabTo(cust, isText('Thử lại'), { fromTop: true, limit: 40 });
  await cust.key('Enter');
  await cust.waitFor(FORM_READY);
  await checkPrefill(cust, 'after Thử lại following the network failure', latest2);
  const focusAfter = await cust.eval(FOCUS);
  check(
    'ui',
    'Thử lại: one real GET recovers the form; focus was moved to the page title, not lost',
    toRetry.reached && getsOf(CONV) === g1 + 2 && focusAfter?.tag === 'h1',
    JSON.stringify({ gets: getsOf(CONV) - g1, focus: focusAfter }),
  );

  // The day and time do not depend on the browser's time zone.
  for (const zone of ['America/Los_Angeles', 'Pacific/Kiritimati', 'UTC']) {
    await cust.timezone(zone);
    await cust.goto(FORM_PATH, FORM_READY, 1280);
    const offset = await cust.eval(`new Date('2026-10-27T02:00:00Z').getTimezoneOffset()`);
    await checkPrefill(cust, `browser time zone ${zone} (offset ${-offset} min)`, latest2);
  }
  await cust.timezone('');
  check(
    'ui',
    'prefill: no POST beyond the 4 sent through the form',
    postCount() === p0 + 4,
    postCount() - p0,
  );
}

// ---- prefill-race: Linh, real GET answers held back over CDP (interfered network) ----
// Linh's threads on the seed: conv-linh-pending (Premium, 24/10 09:00) and conv-linh-1020
// (Chân dung CV, 17/10 09:00). Every switch of thread below is a real browser Back/Forward
// (a popstate on the same mounted form); the only entry not made by the app is the one that
// history.pushState adds for conv-linh-1020, because no link goes from one thread's form to
// another's. Results are tagged in their names as "(held answer)".
async function runPrefillRace({ cust }) {
  const A = 'conv-linh-pending';
  const B = 'conv-linh-1020';
  const formOf = (id) => `/yeu-cau?conversationId=${id}`;
  const token = await signIn(cust, formOf(A), LINH, FORM_READY, 1280);
  const reqA = latestRequestOf(
    (await inspectApi(`/api/conversations/${A}`, token)).body?.conversation,
  );
  const reqB = latestRequestOf(
    (await inspectApi(`/api/conversations/${B}`, token)).body?.conversation,
  );
  save('api/0-latest-requests.json', { [A]: reqA, [B]: reqB });
  check(
    'setup',
    `Linh's two threads hold different requests (${reqA?.packageId} ${reqA?.preferredStart}; ${reqB?.packageId} ${reqB?.preferredStart})`,
    reqA &&
      reqB &&
      reqA.packageId !== reqB.packageId &&
      reqA.preferredStart !== reqB.preferredStart,
  );
  const p0 = postCount();
  await checkPrefill(cust, `race: ${A} opened directly`, reqA);
  // A draft in A's form.
  await cust.click(by('#yc-text'));
  await cust.insertText('Nháp trong form của cuộc trò chuyện đang tư vấn');
  // Entry B after A (pushState), then back to A: a real popstate, same thread, the draft stays.
  await cust.eval(`(history.pushState(null, '', ${JSON.stringify(formOf(B))}), true)`);
  await cust.historyGo(-1, FORM_READY);
  const kept = await cust.eval(FORM_STATE);
  check(
    'ui',
    'race: Back to the same thread on the same form keeps what was typed (not filled again)',
    kept?.text === 'Nháp trong form của cuộc trò chuyện đang tư vấn' &&
      kept.date === reqA.preferredStart.slice(0, 10),
    JSON.stringify(kept),
  );
  // Forward to B with B's answer held: B loads, nothing of A shows, nothing can be sent.
  await cust.hold(`*/api/conversations/${B}`);
  await cust.historyGo(1);
  const heldB = await cust.waitHeld();
  const loadingB = await cust.eval(PAGE_STATE);
  save('ui/race-b-held.json', loadingB);
  check(
    'ui',
    `race (held answer): Forward to ${B} shows "Đang tải yêu cầu trước của bạn", no form and no submit button while its answer is held`,
    heldB &&
      loadingB.path === formOf(B) &&
      !loadingB.form &&
      !loadingB.submit &&
      loadingB.status.includes('Đang tải yêu cầu trước của bạn'),
    JSON.stringify(loadingB),
  );
  // Back to A while B's answer is still held: A is read again and filled afresh.
  await cust.historyGo(-1, FORM_READY);
  await checkPrefill(cust, `race (held answer): Back to ${A} while ${B}'s answer is held`, reqA);
  await cust.click(by('#yc-text'));
  await cust.insertText('Nháp mới ở A');
  const released = await cust.release();
  await sleep(800);
  const afterLate = await cust.eval(FORM_STATE);
  save('ui/race-after-late-b.json', { released, form: afterLate });
  check(
    'ui',
    `race (held answer): ${B}'s late answer changes nothing in ${A}'s form (package, day, extras, the new draft)`,
    released.some((u) => u === `/api/conversations/${B}`) &&
      formDiff({ ...afterLate, text: '' }, expectedForm(reqA)).length === 0 &&
      afterLate.text === 'Nháp mới ở A' &&
      afterLate.path === formOf(A),
    JSON.stringify(afterLate),
  );
  // Forward to B again (not held): B's own request, nothing of A's draft.
  await cust.historyGo(1, FORM_READY);
  await checkPrefill(cust, `race: Forward to ${B} on the same form (no answer held)`, reqB);

  // A thread that cannot be read, then the app's own link to a request without a thread, then
  // Back with the 404 held and Forward before it arrives: the plain form stays plain.
  await cust.goto(formOf('conv-khong-co'), WAIT_FORM_OR_ERROR, 1280);
  await cust.click(
    `[...document.querySelectorAll('main a')].find(a => a.innerText.includes('không gắn với cuộc trò chuyện'))`,
  );
  await cust.waitFor(FORM_READY);
  const plain0 = await checkPrefill(
    cust,
    'race: the link to a request without a thread (/yeu-cau)',
    null,
  );
  check(
    'ui',
    'race: that link stays on the same page at /yeu-cau',
    plain0?.path === '/yeu-cau',
    plain0?.path,
  );
  await cust.hold('*/api/conversations/conv-khong-co');
  await cust.historyGo(-1);
  const held404 = await cust.waitHeld();
  await cust.historyGo(1, FORM_READY);
  const released404 = await cust.release();
  await sleep(800);
  const plain = await cust.eval(FORM_STATE);
  const plainPage = await cust.eval(PAGE_STATE);
  check(
    'ui',
    'race (held answer): the late 404 of the earlier entry shows no error on /yeu-cau and fills nothing',
    held404 &&
      released404.length === 1 &&
      plainPage.path === '/yeu-cau' &&
      !plainPage.alert &&
      formDiff(plain, expectedForm(null)).length === 0,
    JSON.stringify({ plainPage, plain }),
  );

  // Leaving the route: the chat's link with the thread's answer held, then Back to the chat.
  await cust.goto(`/chat?conversationId=${A}`, CHAT_READY, 1280);
  await cust.hold(`*/api/conversations/${A}`);
  await cust.click(
    `[...document.querySelectorAll('.cu-pane a')].find(a => a.innerText.includes('Gửi yêu cầu đặt lịch'))`,
  );
  // The chat itself may read the thread again; hold whatever matches, then go Back.
  const heldLeave = await cust.waitHeld();
  const onForm = await cust.path();
  await cust.historyGo(-1);
  await cust.release();
  await cust.waitFor(CHAT_READY);
  await sleep(800);
  const leftPath = await cust.path();
  check(
    'ui',
    'race (held answer): Back to the chat before the form had its answer; the late answer moves nothing and shows no form',
    heldLeave &&
      onForm.startsWith('/yeu-cau?') &&
      leftPath === `/chat?conversationId=${A}` &&
      !(await cust.eval(`Boolean(document.querySelector('form.cu-form'))`)),
    JSON.stringify({ onForm, leftPath }),
  );

  // Signing out while the answer is held: nothing comes back after the late answer.
  await cust.goto(`/chat?conversationId=${A}`, CHAT_READY, 1280);
  await cust.hold(`*/api/conversations/${A}`);
  await cust.click(
    `[...document.querySelectorAll('.cu-pane a')].find(a => a.innerText.includes('Gửi yêu cầu đặt lịch'))`,
  );
  const heldOut = await cust.waitHeld();
  await cust.click(
    `[...document.querySelectorAll('header button')].find(b => b.innerText.trim() === 'Đăng xuất')`,
  );
  await sleep(500);
  const outPath = await cust.path();
  await cust.release();
  await sleep(800);
  const outState = await cust.eval(
    `({ path: location.pathname + location.search, form: Boolean(document.querySelector('form.cu-form')), token: Boolean(localStorage.getItem('gradstudio.token')) })`,
  );
  save('ui/race-signed-out.json', { outPath, outState });
  check(
    'ui',
    'race (held answer): Đăng xuất before the answer; the late answer opens no form and moves nowhere',
    heldOut && !outState.form && !outState.token && outState.path === outPath,
    JSON.stringify({ outPath, outState }),
  );
  check('ui', 'prefill-race: no POST', postCount() === p0);
}

// ---- prefill-gone: Bảo, no request, the package query, a saved package and extra removed ----
async function runPrefillGone({ cust }) {
  const T = 'conv-first-reply';
  const chat = `/chat?conversationId=${T}`;
  const formT = `/yeu-cau?conversationId=${T}`;
  const token = await signIn(cust, chat, BAO, CHAT_READY, 1280);
  const conv0 = (await inspectApi(`/api/conversations/${T}`, token)).body?.conversation;
  const fresh = conv0?.messages.length === 1 && !latestRequestOf(conv0) && !conv0.currentProposal;
  check('setup', `${T}: Bảo's thread, 1 text message, no request, no proposal (fresh seed)`, fresh);
  if (!fresh) throw new Error('Run setup.mjs (fresh seed) and restart Express first');
  // A thread without a request: the form is empty, also with a package in the query.
  await cust.click(
    `[...document.querySelectorAll('.cu-pane a')].find(a => a.innerText.includes('Gửi yêu cầu đặt lịch'))`,
  );
  await cust.waitFor(FORM_READY);
  const none1 = await checkPrefill(cust, 'no request: from the chat link', null);
  check(
    'ui',
    'no request: the form says the thread has no request yet',
    none1?.notices['yc-source']?.startsWith('Cuộc trò chuyện này chưa có yêu cầu đặt lịch'),
    none1?.notices['yc-source'],
  );
  await capture(cust, 'no-request-1280', { h1: FORM_H1 });
  await cust.goto(`/yeu-cau?packageId=pkg-ky-yeu&conversationId=${T}`, FORM_READY, 1280);
  await checkPrefill(
    cust,
    'no request: packageId=pkg-ky-yeu and conversationId (the query is not used)',
    null,
  );
  // Without a thread: the package query as before, and the plain form; no thread is read.
  const g0 = network.filter((x) => x.path.startsWith('/api/conversations/')).length;
  await cust.goto('/yeu-cau?packageId=pkg-ky-yeu', FORM_READY, 1280);
  const fromPackage = await cust.eval(FORM_STATE);
  check(
    'ui',
    'package page entry (/yeu-cau?packageId=pkg-ky-yeu): that package selected, no thread notice',
    fromPackage?.packageId === 'pkg-ky-yeu' && !fromPackage.notices['yc-source'],
    JSON.stringify(fromPackage),
  );
  await capture(cust, 'package-query-1280', { h1: FORM_H1 });
  await cust.goto('/yeu-cau', FORM_READY, 1280);
  await checkPrefill(cust, 'new form (/yeu-cau)', null);
  check(
    'ui',
    'the package and plain entries read no conversation',
    network.filter((x) => x.path.startsWith('/api/conversations/')).length === g0,
  );

  // Bảo sends a request with Gói Kỷ yếu lớp (12 people), 28/10 06:30, Trang điểm and Thuê áo dài.
  await cust.goto(formT, FORM_READY, 1280);
  const form = await fillRequestByKeyboard(cust, 'gone-send-1280', {
    pkg: 'pkg-ky-yeu',
    headcount: '12',
    day: '10282026',
    time: '0630A',
    extras: ['Trang điểm', 'Thuê áo dài'],
    text: 'Lớp em 12 người, chụp sáng sớm ạ.',
  });
  observe("Bảo's first request, as typed", form);
  const post1 = await submitTwice(cust, 'gone-send-1280', chat);
  save('api/1-first-request-ui-post.json', { request: post1?.requestBody, status: post1?.status });
  const conv1 = (await inspectApi(`/api/conversations/${T}`, token)).body?.conversation;
  const saved = latestRequestOf(conv1);
  save('api/1-latest-request.json', saved);
  check(
    'api-inspect',
    'the stored request: pkg-ky-yeu, 12 people, 2026-10-28T06:30:00+07:00, Trang điểm + Thuê áo dài',
    saved?.packageId === 'pkg-ky-yeu' &&
      saved.headcount === 12 &&
      saved.preferredStart === '2026-10-28T06:30:00+07:00' &&
      deepEqual([...saved.extras].sort(), ['Thuê áo dài', 'Trang điểm']),
    JSON.stringify(saved),
  );
  // 06:30 in Vietnam is 23:30 UTC the day before and 16:30 the day before in Los Angeles.
  for (const zone of ['UTC', 'America/Los_Angeles']) {
    await cust.timezone(zone);
    await cust.goto(formT, FORM_READY, 1280);
    await checkPrefill(cust, `per-person request in browser time zone ${zone}`, saved, {
      perPerson: true,
    });
  }
  await cust.timezone('');

  // The fixture takes the package and the extra out of the catalogue.
  if (!args['fixture-env'])
    throw new Error('--fixture-env <server/.env> is needed for prefill-gone');
  const fixture = spawnSync(
    process.execPath,
    [
      `--env-file=${args['fixture-env']}`,
      join(here, '..', 'customer-request-prefill', 'catalogue-gone.mjs'),
    ],
    { encoding: 'utf8' },
  );
  save('api/2-fixture.json', { exitCode: fixture.status, stdout: fixture.stdout.trim() });
  check(
    'setup',
    'fixture catalogue-gone: pkg-ky-yeu and Thuê áo dài removed from the catalogue',
    fixture.status === 0,
    fixture.stdout.trim(),
  );
  const cat = await inspectApi('/api/catalogue', token);
  check(
    'api-inspect',
    'GET /api/catalogue after the fixture: no pkg-ky-yeu, no Thuê áo dài',
    cat.status === 200 &&
      !cat.body.packages.some((x) => x.packageId === 'pkg-ky-yeu') &&
      !cat.body.extras.some((x) => x.name === 'Thuê áo dài'),
  );

  // The form names what is gone, selects no package and does not send.
  await cust.goto(formT, FORM_READY, 1280);
  const g = await cust.eval(FORM_STATE);
  const described = await cust.eval(`({
    radio: document.getElementById('yc-pkg-0').getAttribute('aria-describedby'),
    box: document.getElementById('yc-extra-0').getAttribute('aria-describedby'),
  })`);
  save('ui/form-gone.json', { form: g, described });
  check(
    'ui',
    'gone: the package notice names Gói Kỷ yếu lớp, no package selected, the extras notice names Thuê áo dài, Trang điểm kept, 28/10 06:30 kept, message empty',
    g?.packageId === null &&
      g.notices['yc-pkg-saved']?.includes('Gói Kỷ yếu lớp') &&
      g.notices['yc-extras-saved']?.includes('Thuê áo dài') &&
      deepEqual(g.extras, ['Trang điểm']) &&
      g.date === '2026-10-28' &&
      g.time === '06:30' &&
      g.text === '' &&
      !g.notices['yc-when-saved'],
    JSON.stringify(g),
  );
  check(
    'ui',
    'gone: the package radios and the extra boxes are described by those notices',
    described.radio?.includes('yc-pkg-saved') && described.box?.includes('yc-extras-saved'),
    JSON.stringify(described),
  );
  await capture(cust, 'gone-1280', { h1: FORM_H1 });
  // Only the message typed, then Gửi yêu cầu: refused in the form, focus on the package.
  const p0 = postCount();
  const toText = await tabTo(cust, isId('yc-text'), { fromTop: true, limit: 40 });
  await cust.insertText('Em gửi lại yêu cầu ạ.');
  const toSend = await tabTo(cust, isText('Gửi yêu cầu'), { limit: 5 });
  await cust.key('Enter');
  await sleep(400);
  const refused = await cust.eval(`({
    message: document.getElementById('yc-pkg-error')?.innerText.trim() ?? null,
    focus: document.activeElement?.id ?? null,
  })`);
  check(
    'ui',
    'gone: sending without choosing is refused in the form (package error, focus on the first package), no POST',
    toText.reached &&
      toSend.reached &&
      postCount() === p0 &&
      refused.message &&
      refused.focus === 'yc-pkg-0',
    JSON.stringify(refused),
  );
  await capture(cust, 'gone-refused-1280', { h1: FORM_H1 });
  // The customer chooses Chưa chọn gói (arrow keys from the focused first radio): the shoot type
  // and head count of the saved request are there to see, then the request is sent.
  for (let i = 0; i < 6; i++) {
    if (
      await cust.eval(`document.activeElement.value === 'none' && document.activeElement.checked`)
    )
      break;
    await cust.key('ArrowDown');
  }
  const chosen = await cust.eval(FORM_STATE);
  check(
    'ui',
    'gone: after Chưa chọn gói the shoot type (Kỷ yếu lớp) and head count (12) of the saved request show, the notice goes',
    chosen.packageId === 'none' &&
      chosen.shootType === 'Kỷ yếu lớp' &&
      chosen.headcount === '12' &&
      !chosen.notices['yc-pkg-saved'],
    JSON.stringify(chosen),
  );
  const toSend2 = await tabTo(cust, isText('Gửi yêu cầu'), { limit: 20 });
  if (!toSend2.reached) throw new Error('Tab did not reach Gửi yêu cầu');
  const post2 = await submitTwice(cust, 'gone-resend-1280', chat);
  save('api/3-resend-ui-post.json', { request: post2?.requestBody, status: post2?.status });
  check(
    'ui',
    'gone: the body is what the form showed (packageId null, Kỷ yếu lớp, 12, 2026-10-28T06:30:00+07:00, Trang điểm); 201',
    post2?.status === 201 &&
      deepEqual(post2.requestBody?.request, {
        packageId: null,
        preferredStart: '2026-10-28T06:30:00+07:00',
        extras: ['Trang điểm'],
        shootType: 'Kỷ yếu lớp',
        headcount: 12,
      }),
    JSON.stringify(post2?.requestBody?.request),
  );
  check('ui', 'prefill-gone: exactly 2 POSTs, both from the form', postCount() === 2, postCount());
}

// ---- prefill-refresh (brief of 10/12/2026 20:04): the catalogue reloaded on the open form ----
// Bảo, conv-first-reply. The only control that reloads the catalogue without leaving the form is
// Tải lại danh sách gói, shown after the server refuses a request whose package is gone. The
// fixture checks/customer-request-prefill/catalogue-refresh.mjs changes the test catalogue while
// the form stays open; nothing reloads the page between filling the form and the checks.
async function runPrefillRefresh({ cust }) {
  const T = 'conv-first-reply';
  const chat = `/chat?conversationId=${T}`;
  const formT = `/yeu-cau?conversationId=${T}`;
  if (!args['fixture-env']) throw new Error('--fixture-env <server/.env> is needed');
  const fixture = (step) => {
    const run = spawnSync(
      process.execPath,
      [
        `--env-file=${args['fixture-env']}`,
        join(here, '..', 'customer-request-prefill', 'catalogue-refresh.mjs'),
        step,
      ],
      { encoding: 'utf8' },
    );
    save(`api/fixture-${step}.json`, { exitCode: run.status, stdout: run.stdout.trim() });
    check(
      'setup',
      `fixture ${step}`,
      run.status === 0,
      run.stdout.trim() || run.stderr.slice(0, 200),
    );
  };
  const token = await signIn(cust, chat, BAO, CHAT_READY, 1280);
  const conv0 = (await inspectApi(`/api/conversations/${T}`, token)).body?.conversation;
  const fresh = conv0?.messages.length === 1 && !latestRequestOf(conv0);
  check('setup', `${T}: Bảo's thread, 1 text message, no request (fresh seed)`, fresh);
  if (!fresh) throw new Error('Run setup.mjs (fresh seed) and restart Express first');
  fixture('add-test-package');

  // Bảo's stored request: Gói Kỷ yếu lớp, 12 people, 28/10 06:30, the three extras.
  await cust.goto(formT, FORM_READY, 1280);
  await fillRequestByKeyboard(cust, 'refresh-first-request', {
    pkg: 'pkg-ky-yeu',
    headcount: '12',
    day: '10282026',
    time: '0630A',
    extras: ['Trang điểm', 'Thuê áo cử nhân', 'Thuê áo dài'],
    text: 'Lớp em 12 người, cần trang điểm và thuê áo ạ.',
  });
  await submitTwice(cust, 'refresh-first-request', chat);
  const saved = latestRequestOf(
    (await inspectApi(`/api/conversations/${T}`, token)).body?.conversation,
  );
  save('api/1-latest-request.json', saved);

  // The form, filled from that request with the whole catalogue.
  await cust.goto(formT, FORM_READY, 1280);
  await cust.eval(`(window.__sameDocument = 'refresh', true)`);
  const start = await checkPrefill(cust, 'refresh: opened with the whole catalogue', saved, {
    perPerson: true,
  });
  check(
    'ui',
    'refresh: no notice of anything gone when the form is filled',
    !start?.notices['yc-extras-saved'] &&
      !start?.notices['yc-extras-missing'] &&
      !start?.notices['yc-pkg-saved'],
    JSON.stringify(start?.notices),
  );
  // Bảo's draft, with keys: the day 28 → 29/10, Thuê áo cử nhân taken out, a message.
  const toDate = await tabTo(cust, isId('yc-date'), { fromTop: true, limit: 40 });
  if (!toDate.reached) throw new Error('Tab did not reach Ngày');
  await cust.typeKeys('10292026');
  const message = 'Em đổi sang 29/10 và không thuê áo cử nhân nữa ạ.';
  await toggleAndSend(cust, 'refresh-draft', ['Thuê áo cử nhân'], message);
  const draftOf = (f) => ({
    date: f?.date,
    time: f?.time,
    text: f?.text,
    extras: [...(f?.extras ?? [])].sort(),
  });
  const draft = draftOf(await cust.eval(FORM_STATE));
  check(
    'ui',
    'refresh: the draft before any reload (29/10 06:30, Thuê áo dài + Trang điểm, the message)',
    deepEqual(draft, {
      date: '2026-10-29',
      time: '06:30',
      text: message,
      extras: ['Thuê áo dài', 'Trang điểm'],
    }),
    JSON.stringify(draft),
  );

  // Round A: pkg-ky-yeu leaves the catalogue; the extras do not change.
  const reloadRound = async (tag) => {
    const posts0 = postCount();
    const cat0 = network.filter((n) => n.method === 'GET' && n.path === '/api/catalogue').length;
    const conv = getsOf(T);
    const toSend = await tabTo(cust, isText('Gửi yêu cầu'), { fromTop: true, limit: 60 });
    await cust.key('Enter');
    const shown = await cust.waitFor(
      `[...document.querySelectorAll('button')].some(b => b.innerText.trim() === 'Tải lại danh sách gói')`,
    );
    await sleep(300);
    const refused = network
      .filter((n) => n.method === 'POST' && n.path === '/api/conversations/messages')
      .at(-1);
    save(`api/${tag}-refused-post.json`, {
      request: refused?.requestBody,
      status: refused?.status,
      response: refused?.response,
    });
    check(
      'ui',
      `${tag}: Gửi yêu cầu with the removed package: one POST answered 400 request.packageId, nothing appended, the form stays with Tải lại danh sách gói`,
      toSend.reached &&
        shown &&
        postCount() === posts0 + 1 &&
        refused?.status === 400 &&
        'request.packageId' in (refused.response?.error?.details?.fields ?? {}) &&
        (await cust.path()) === formT,
      JSON.stringify({
        status: refused?.status,
        fields: refused?.response?.error?.details?.fields,
      }),
    );
    const toReload = await tabTo(cust, isText('Tải lại danh sách gói'), { limit: 30 });
    await cust.key('Enter');
    await cust.waitFor(FORM_READY);
    await sleep(500);
    const same = await cust.eval(`window.__sameDocument === 'refresh'`);
    check(
      'ui',
      `${tag}: Tải lại danh sách gói (keys) sends one GET /api/catalogue on the same document, and does not read the thread again`,
      toReload.reached &&
        same &&
        network.filter((n) => n.method === 'GET' && n.path === '/api/catalogue').length ===
          cat0 + 1 &&
        getsOf(T) === conv,
      JSON.stringify({ same, conv: getsOf(T) - conv }),
    );
    return cust.eval(FORM_STATE);
  };

  fixture('drop-ky-yeu');
  const a = await reloadRound('refresh-a');
  save('ui/refresh-a-after-reload.json', a);
  check(
    'ui',
    'refresh-a (extras unchanged): the draft stays (29/10 06:30, message, Thuê áo dài + Trang điểm), Thuê áo cử nhân not brought back, no extra notice',
    deepEqual(draftOf(a), draft) &&
      !a.notices['yc-extras-missing'] &&
      !a.notices['yc-extras-saved'],
    JSON.stringify(a),
  );
  check(
    'ui',
    'refresh-a: the chosen package that is gone is named and no package is selected',
    a.packageId === null && Boolean(a.notices['yc-pkg-gone']),
    JSON.stringify({ packageId: a.packageId, notice: a.notices['yc-pkg-gone'] }),
  );
  await capture(cust, 'refresh-a-1280', { h1: FORM_H1 });
  // Bảo chooses the test package (per person): the head count he typed is there.
  await tabTo(cust, `e.name === 'packageId'`, { fromTop: true, limit: 40 });
  for (let i = 0; i < 8; i++) {
    if (
      await cust.eval(
        `document.activeElement.value === 'pkg-thu-nghiem' && document.activeElement.checked`,
      )
    )
      break;
    await cust.key('ArrowDown');
  }
  const a2 = await cust.eval(FORM_STATE);
  check(
    'ui',
    'refresh-a: after choosing Gói thử nghiệm (per person) the head count 12 is still there',
    a2.packageId === 'pkg-thu-nghiem' && a2.headcount === '12' && deepEqual(draftOf(a2), draft),
    JSON.stringify(a2),
  );

  // Round B: the chosen package and Trang điểm leave the catalogue.
  fixture('drop-test-package');
  const b = await reloadRound('refresh-b');
  const dropButton = await cust.eval(
    `(() => { const b = document.getElementById('yc-extras-drop'); return b ? { text: b.innerText.trim(), describedBy: b.getAttribute('aria-describedby') } : null; })()`,
  );
  save('ui/refresh-b-after-reload.json', { form: b, dropButton });
  check(
    'ui',
    'refresh-b (Trang điểm removed while chosen): a notice names Trang điểm and what leaving it out changes, with a button to take it out',
    Boolean(b.notices['yc-extras-missing']?.includes('Trang điểm')) &&
      b.notices['yc-extras-missing'].includes('studio có thể phải đề xuất lại') &&
      dropButton?.text === 'Bỏ Trang điểm khỏi yêu cầu',
    JSON.stringify({ notice: b.notices['yc-extras-missing'], dropButton }),
  );
  check(
    'ui',
    'refresh-b: the rest of the draft stays (29/10 06:30, message, Thuê áo dài), Thuê áo cử nhân not brought back',
    b.date === '2026-10-29' &&
      b.time === '06:30' &&
      b.text === message &&
      deepEqual(b.extras, ['Thuê áo dài']),
    JSON.stringify(b),
  );
  await capture(cust, 'refresh-b-1280', { h1: FORM_H1 });
  await cust.size(360);
  await capture(cust, 'refresh-b-360', { h1: FORM_H1 });
  await cust.size(1280);
  // Chưa chọn gói: the shoot type and head count are there.
  await tabTo(cust, `e.name === 'packageId'`, { fromTop: true, limit: 40 });
  for (let i = 0; i < 8; i++) {
    if (
      await cust.eval(`document.activeElement.value === 'none' && document.activeElement.checked`)
    )
      break;
    await cust.key('ArrowDown');
  }
  const b2 = await cust.eval(FORM_STATE);
  check(
    'ui',
    'refresh-b: after Chưa chọn gói the shoot type (Kỷ yếu lớp) and head count (12) are there',
    b2.packageId === 'none' && b2.shootType === 'Kỷ yếu lớp' && b2.headcount === '12',
    JSON.stringify(b2),
  );
  // Sending now must not leave Trang điểm out on its own.
  const posts1 = postCount();
  const toSend = await tabTo(cust, isText('Gửi yêu cầu'), { limit: 40 });
  await cust.key('Enter');
  await sleep(1500);
  if ((await cust.path()) !== formT) {
    const silent = network
      .filter((n) => n.method === 'POST' && n.path === '/api/conversations/messages')
      .at(-1);
    save('api/refresh-b-sent-without-notice.json', {
      request: silent?.requestBody,
      status: silent?.status,
    });
    check(
      'ui',
      'refresh-b: Gửi yêu cầu is refused in the form while Trang điểm is chosen and gone (no POST, focus on the button that takes it out)',
      false,
      `sent: ${JSON.stringify(silent?.requestBody?.request)} → ${silent?.status}`,
    );
    return;
  }
  const blocked = await cust.eval(`({
    focus: document.activeElement?.id ?? null,
    error: document.getElementById('yc-extras-error')?.innerText.trim() ?? null,
  })`);
  const focusBlocked = await cust.eval(FOCUS);
  check(
    'ui',
    'refresh-b: Gửi yêu cầu is refused in the form while Trang điểm is chosen and gone (no POST, focus on the button that takes it out)',
    toSend.reached &&
      postCount() === posts1 &&
      blocked.focus === 'yc-extras-drop' &&
      blocked.error?.includes('Trang điểm') &&
      focusBlocked.inView &&
      !focusBlocked.coveredBy,
    JSON.stringify({ blocked, focusBlocked }),
  );
  await capture(cust, 'refresh-b-blocked-1280', { h1: FORM_H1 });
  // Bảo takes it out himself (Enter on the focused button).
  await cust.key('Enter');
  await sleep(400);
  const b3 = await cust.eval(FORM_STATE);
  const focusAfter = await cust.eval(`document.activeElement?.id ?? null`);
  check(
    'ui',
    'refresh-b: the button takes Trang điểm out; it is then listed as left out, focus on that note; the rest stays',
    !b3.notices['yc-extras-missing'] &&
      b3.notices['yc-extras-saved']?.includes('Trang điểm') &&
      focusAfter === 'yc-extras-saved' &&
      deepEqual(b3.extras, ['Thuê áo dài']) &&
      b3.text === message &&
      b3.date === '2026-10-29',
    JSON.stringify({ b3, focusAfter }),
  );
  await capture(cust, 'refresh-b-dropped-1280', { h1: FORM_H1 });
  const toSend2 = await tabTo(cust, isText('Gửi yêu cầu'), { limit: 20 });
  if (!toSend2.reached) throw new Error('Tab did not reach Gửi yêu cầu');
  const post = await submitTwice(cust, 'refresh-b-send', chat);
  save('api/2-sent-after-refresh.json', { request: post?.requestBody, status: post?.status });
  check(
    'ui',
    'refresh-b: the body is what the form showed (packageId null, Kỷ yếu lớp, 12, 2026-10-29T06:30:00+07:00, Thuê áo dài, the message); 201',
    post?.status === 201 &&
      post.requestBody?.text === message &&
      deepEqual(post.requestBody?.request, {
        packageId: null,
        preferredStart: '2026-10-29T06:30:00+07:00',
        extras: ['Thuê áo dài'],
        shootType: 'Kỷ yếu lớp',
        headcount: 12,
      }),
    JSON.stringify(post?.requestBody?.request),
  );
  const conv2 = (await inspectApi(`/api/conversations/${T}`, token)).body?.conversation;
  save('api/3-thread-after.json', shape(conv2));
  check(
    'api-inspect',
    'GET: 3 messages (the text, the first request, the last one); the two refused POSTs appended nothing',
    conv2?.messages.length === 3 &&
      conv2.messages.filter((m) => m.kind === 'bookingRequest').length === 2,
    JSON.stringify({ n: conv2?.messages.length }),
  );
  check(
    'ui',
    'prefill-refresh: 4 POSTs, all from the form (1 sent, 2 refused, 1 sent)',
    postCount() === 4,
    postCount(),
  );
}

// ---------- Nu ----------
function runVnu() {
  if (!args.vnu) {
    observe('Nu HTML Checker', 'not run: no --vnu');
    return;
  }
  // Added for O1: prefill-before and prefill-race save no document.
  if (!RENDERED.length) {
    observe('Nu HTML Checker', 'not run: this scenario saves no rendered document');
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
    else if (SCENARIO === 'text-size') await runTextSize(pages);
    else if (SCENARIO === 'prefill-before') await runPrefillBefore(pages);
    else if (SCENARIO === 'prefill') await runPrefill(pages);
    else if (SCENARIO === 'prefill-race') await runPrefillRace(pages);
    else if (SCENARIO === 'prefill-gone') await runPrefillGone(pages);
    else await runPrefillRefresh(pages);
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
