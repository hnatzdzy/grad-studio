// Customer final verification (brief docs/brief/entries/pa4/2026-12-10T23-09-hang-customer-final-
// verification-gaps.md, committed in 6b573f0): the cases the earlier customer reports left open.
//
//   decline        Phúc (conv-reschedule-offer). For each of 360/768/1280 px with Chrome text at 16
//                  and 32 px: Thảo sends a new proposal on A1 (Admin UI, setup), then Phúc reaches
//                  Từ chối with Tab and presses Enter. One POST declined for that proposalId, the
//                  answer buttons gone, focus on the heading of that card, readable, on screen and
//                  not covered.
//   pending-leave  Linh (conv-linh-pending, conv-linh-1024). The real answer of POST
//                  …/proposal-answers is held at the response stage over CDP (Fetch) and released
//                  unchanged after Linh (a) follows the header link Thông báo, (b) picks another
//                  thread in the list, (c) presses Đăng xuất. Nothing of the old thread may move
//                  focus, the URL or the new view; coming back reads the truth, with no new POST.
//   catalogue-32   Bảo (conv-first-reply), Chrome text 32 px. A fixture of this folder changes the
//                  test catalogue while the request form stays open; Tải lại danh sách gói reloads
//                  it. The notice of a chosen extra that was removed at 360/768/1280, Tab and
//                  Shift+Tab, the refused send, the removal by the customer, then the same extra
//                  put back (the captured rows) and a second reload on the same form.
//
// Node built-ins only. Headless Chrome over the DevTools protocol; the built client is served by
// the repo's own `vite preview`, whose /api proxy reaches Express on localhost:3001. The CDP
// driver, sign-in, keyboard, capture and Nu code are copied from
// checks/customer-po36-ui/customer-po36-ui.browser.mjs (that file is not changed).
//
//   node --env-file=server/.env checks/customer-po36-ui/setup.mjs <abs upload dir>
//   # Express on :3001 against that database (checks/customer-po36-ui/README.md#run)
//   node checks/customer-final-verification/customer-final-verification.browser.mjs \
//     --scenario decline|pending-leave|catalogue-32 --build <abs vite build> \
//     [--fixture-env server/.env] [--vnu <abs vnu.jar> --java <java>] [--out <dir>]
//
// Result kinds: 'ui' (what a page shows or does after CDP input), 'api-inspect' (a GET by the
// harness with the token the UI sign-in stored), 'setup' (Admin UI or fixture DB), 'cdp' (the
// network interference: an answer held and released unchanged), 'env'.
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
    scenario: { type: 'string' },
    build: { type: 'string' },
    client: { type: 'string', default: join(here, '..', '..', 'client') },
    out: { type: 'string' },
    port: { type: 'string', default: process.env.CF_PREVIEW_PORT ?? '5311' },
    'cdp-port': { type: 'string', default: process.env.CF_CDP_PORT ?? '9453' },
    chrome: { type: 'string', default: process.env.CHROME_PATH },
    vnu: { type: 'string' },
    java: { type: 'string', default: 'java' },
    // catalogue-32 only: the env file the catalogue fixture reads DATABASE_URL from.
    'fixture-env': { type: 'string' },
  },
});
const SCENARIO = args.scenario;
const SCENARIOS = ['decline', 'pending-leave', 'catalogue-32', 'catalogue-16'];
if (!SCENARIOS.includes(SCENARIO)) throw new Error(`--scenario ${SCENARIOS.join('|')}`);
if (!args.build || !isAbsolute(args.build) || !existsSync(join(args.build, 'index.html')))
  throw new Error('--build must be the absolute folder of a vite build (index.html inside)');
const OUT = resolve(args.out ?? join(here, 'results', SCENARIO));
const PORT = Number(args.port);
const CDP = Number(args['cdp-port']);
const BASE = `http://127.0.0.1:${PORT}`;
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
// The Admin profile's API requests: method, path and status only (A1 setup evidence).
const adminNetwork = [];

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
    this.paused = []; // Fetch.requestPaused events (answers held back)
  }
  async start() {
    this.profile = mkdtempSync(join(tmpdir(), `customer-final-${this.label}-`));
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
      // Changed in this copy: the method, the stage and the server's status are kept.
      this.paused.push({
        requestId: p.requestId,
        url: p.request.url,
        method: p.request.method,
        stage: p.responseStatusCode === undefined ? 'Request' : 'Response',
        status: p.responseStatusCode ?? null,
        sessionId: msg.sessionId,
      });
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
        // Only the customer's conversation writes keep their body: never the sign-in body.
        if (
          this.label !== 'admin' &&
          p.request.method === 'POST' &&
          path.startsWith('/api/conversations')
        ) {
          try {
            entry.requestBody = JSON.parse(p.request.postData ?? 'null');
          } catch {
            entry.requestBody = '(unreadable)';
          }
        }
        this.requests.set(p.requestId, { entry, sessionId: msg.sessionId });
        if (this.label !== 'admin') network.push(entry);
        else adminNetwork.push(entry); // method, path, status only are saved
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
  // Real answers of matching requests are held at the response stage until release(); nothing
  // is changed, made up or dropped (Fetch.continueResponse with no override).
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
    // Added for the CSS fix brief of 23:38: a stop inside the site header itself.
    inHeader: Boolean(e.closest('.pub-header')), vh,
  };
})()`;
const OVERFLOW = `(() => { const cw = document.documentElement.clientWidth; return { cw, over: document.documentElement.scrollWidth - cw }; })()`;
// Cards whose content is wider than the card (text cut or pushed out).
const CLIPPED = `[...document.querySelectorAll('.cu-card, .cu-pane-head, .cu-notice')].filter(e => e.scrollWidth > e.clientWidth + 1).map(e => e.className.split(' ')[0])`;

// ---------- keyboard ----------
// Changed in this copy: `shotOnBad` saves a screenshot of a stop that is off screen or covered.
async function tabTo(page, until, { limit = 60, shift = false, fromTop = false, shotOnBad } = {}) {
  if (fromTop)
    await page.eval(
      `(document.activeElement?.blur?.(), window.scrollTo(0, 0), document.body.focus(), true)`,
    );
  const stops = [];
  for (let i = 0; i < limit; i++) {
    await page.key('Tab', { shift });
    const f = await page.eval(FOCUS);
    stops.push(f);
    if (shotOnBad && f && (!f.inView || f.coveredBy))
      await page.shot(`${shotOnBad}-stop-${stops.length}`);
    if (
      f &&
      (await page.eval(`(() => { const e = document.activeElement; return Boolean(${until}); })()`))
    )
      return { stops, reached: true };
  }
  return { stops, reached: false };
}
const badStops = (stops) => stops.filter(Boolean).filter((f) => !f.inView || f.coveredBy);
// Added for the CSS fix brief of 23:38: stops outside the site header that would fit below it
// but whose top edge is above its bottom (part of the control or its focus ring hidden). The
// centre test of badStops misses a control that is only partly under the header. (A first
// version also required the bottom on the screen; Chrome scrolls a focused textarea only to its
// caret, so that part measured the browser, not the header, and was dropped.)
const underHeader = (stops, header) =>
  stops
    .filter(Boolean)
    .filter((f) => !f.inHeader && f.rect.h <= f.vh - header)
    .filter((f) => f.rect.y < header - 1);
const HEADER_BOTTOM = `Math.round(document.querySelector('.pub-header')?.getBoundingClientRect().bottom ?? 0)`;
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

// HTML, screenshot, AX and layout of what is on screen now. Changed in this copy: the HTML is
// saved from either customer profile (the names say which).
async function capture(page, name, { html = true, h1 } = {}) {
  const ov = await page.eval(OVERFLOW);
  const clipped = await page.eval(CLIPPED);
  check(
    'ui',
    `layout ${name}: no horizontal scroll, no cut card`,
    ov.over <= 0 && !clipped.length,
    JSON.stringify({ ...ov, clipped }),
  );
  if (html && page.label !== 'admin') await saveHtml(page, name);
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

// Enter on the focused Gửi yêu cầu, twice with no pause, then the app's own navigation to `chat`.
async function submitTwice(page, tag, chat) {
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

// ---------- the request form (copied from the O1 part of the customer harness) ----------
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

// ---------- shared by the three scenarios (new in this harness) ----------
const PHUC = 'phuc@gradstudio.test';
const LINH = 'linh@gradstudio.test';
const BAO = 'bao@gradstudio.test';
const THAO = 'thao@gradstudio.test';
const H1_CHAT = 'Tin nhắn với studio';
const PILL = { accepted: 'Bạn đã đồng ý', declined: 'Bạn đã từ chối' };
const answers = () =>
  network.filter((n) => n.method === 'POST' && n.path.endsWith('/proposal-answers'));

// A typed URL as a new history entry (through about:blank, as the text-size scenario does).
async function visitPath(page, path, ready, width) {
  await page.send('Page.navigate', { url: 'about:blank' });
  await sleep(200);
  await page.goto(path, ready, width);
}

const CARD = (id) =>
  `[...document.querySelectorAll('[role=log] article[data-proposal-id]')].find((a) => a.dataset.proposalId === ${JSON.stringify(id)})`;
// One proposal card: its place among the proposal cards, its state pill, its buttons, its alert.
const CARD_STATE = (id) => `(() => {
  const c = ${CARD(id)};
  const text = (e) => (e?.textContent ?? '').trim().replace(/\\s+/g, ' ');
  const all = [...document.querySelectorAll('[role=log] article[data-proposal-id]')];
  return c ? {
    index: all.indexOf(c), count: all.length, pill: text(c.querySelector('.cu-pill')),
    buttons: [...c.querySelectorAll('button')].map((b) => ({ text: text(b), disabled: b.disabled })),
    error: text(c.querySelector('.cu-card-error')) || null,
  } : null;
})()`;
const ANSWER_BUTTONS = `[...document.querySelectorAll('[role=log] button')].filter((b) => ['Đồng ý', 'Từ chối'].includes(b.innerText.trim())).length`;
// The focused element, the proposal card that holds it and the texts that describe it.
const FOCUS_INFO = `(() => {
  const e = document.activeElement;
  if (!e || e === document.body || e === document.documentElement) return null;
  const text = (x) => (x?.textContent ?? '').trim().replace(/\\s+/g, ' ');
  const card = e.closest('article[data-proposal-id]');
  return {
    tag: e.tagName.toLowerCase(), id: e.id || null,
    className: typeof e.className === 'string' ? e.className : null,
    text: text(e).slice(0, 80),
    proposalId: card?.dataset.proposalId ?? null,
    describedBy: (e.getAttribute('aria-describedby') ?? '').split(/\\s+/).filter(Boolean).map((id) => text(document.getElementById(id))),
  };
})()`;
// The accessibility node Chrome gives the focused element (document.activeElement): role,
// name and description. (The first run searched the whole tree for a `focused` property and
// got the document's RootWebArea, which also has it: a harness error, fixed here.)
async function axFocused(page) {
  const { result } = await page.send('Runtime.evaluate', { expression: 'document.activeElement' });
  if (!result?.objectId) return null;
  const { nodes } = await page.send('Accessibility.getPartialAXTree', {
    objectId: result.objectId,
    fetchRelatives: false,
  });
  const n = nodes.find((x) => !x.ignored) ?? nodes[0];
  return n
    ? { role: n.role?.value, name: n.name?.value ?? '', description: n.description?.value ?? '' }
    : null;
}
// Where an element is, after scrolling it to the middle of the screen: on screen, the element at
// its middle (elementFromPoint), the site header's bottom, cut or outside the screen width.
const GEOM = (expr) => `(() => {
  const e = ${expr};
  if (!e) return null;
  e.scrollIntoView({ block: 'center' });
  const vw = document.documentElement.clientWidth, vh = window.innerHeight;
  const r = e.getBoundingClientRect();
  const x0 = Math.max(r.left, 0), x1 = Math.min(r.right, vw), y0 = Math.max(r.top, 0), y1 = Math.min(r.bottom, vh);
  const inView = x1 > x0 && y1 > y0;
  const header = document.querySelector('.pub-header');
  let coveredBy = null;
  if (inView) {
    const hit = document.elementFromPoint((x0 + x1) / 2, (y0 + y1) / 2);
    if (hit && hit !== e && !e.contains(hit) && !hit.contains(e))
      coveredBy = hit.tagName.toLowerCase() + (typeof hit.className === 'string' && hit.className ? '.' + hit.className.split(' ')[0] : '');
  }
  return {
    rect: { x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) },
    inView, coveredBy, vw, vh,
    headerBottom: header ? Math.round(header.getBoundingClientRect().bottom) : null,
    fontSize: getComputedStyle(e).fontSize,
    cut: e.scrollWidth > e.clientWidth + 1,
    outside: r.left < -0.5 || r.right > vw + 0.5,
  };
})()`;
// Every line box of the text of element `id`: each one is brought to the middle of the screen,
// then the element at its middle must be inside that text (not the site header or anything
// else on top), and the line must be inside the screen width.
async function textLines(page, id) {
  const sel = `document.getElementById(${JSON.stringify(id)})`;
  const rectsOf = `(() => { const p = ${sel}; const range = document.createRange(); range.selectNodeContents(p); return [...range.getClientRects()].filter((r) => r.width > 0 && r.height > 0); })()`;
  const n = await page.eval(`${sel} ? ${rectsOf}.length : -1`);
  if (n < 0) return null;
  const head = await page.eval(
    `(() => { const p = ${sel}; return { text: p.innerText.trim().replace(/\\s+/g, ' '), fontSize: getComputedStyle(p).fontSize, vw: document.documentElement.clientWidth }; })()`,
  );
  const lines = [];
  for (let i = 0; i < n; i++) {
    lines.push(
      await page.eval(`(() => {
        const p = ${sel};
        let r = ${rectsOf}[${i}];
        window.scrollBy(0, r.top + r.height / 2 - window.innerHeight / 2);
        r = ${rectsOf}[${i}];
        const vw = document.documentElement.clientWidth, vh = window.innerHeight;
        const x = r.left + r.width / 2, y = r.top + r.height / 2;
        const hit = y >= 0 && y < vh && x >= 0 && x < vw ? document.elementFromPoint(x, y) : null;
        return {
          left: Math.round(r.left), right: Math.round(r.right), top: Math.round(r.top), height: Math.round(r.height),
          own: Boolean(hit && p.contains(hit)),
          hit: hit && !p.contains(hit) ? hit.tagName.toLowerCase() + (typeof hit.className === 'string' && hit.className ? '.' + hit.className.split(' ')[0] : '') : null,
        };
      })()`),
    );
  }
  return {
    ...head,
    lines,
    outside: lines.filter((l) => l.left < 0 || l.right > head.vw).length,
    notOwn: lines.filter((l) => !l.own).length,
  };
}
// The layout of a form: a callout, field or fieldset whose content is wider than its box, with
// the descendants that stick out of it on the right (how far, and their text).
const FORM_CLIPPED = `[...document.querySelectorAll('.cu-callout, .cu-callout p, .cu-field, .cu-form fieldset, .cu-hint, .cu-form-error')].filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => {
  const box = e.getBoundingClientRect();
  const out = [...e.querySelectorAll('*')].map((c) => ({ c, r: c.getBoundingClientRect() })).filter(({ r }) => r.width > 0 && r.right > box.right + 1).slice(0, 4);
  return {
    el: e.id || e.className.split(' ')[0], legend: (e.querySelector('legend')?.textContent ?? '').trim(),
    scrollWidth: e.scrollWidth, clientWidth: e.clientWidth, right: Math.round(box.right),
    out: out.map(({ c, r }) => ({ tag: c.tagName.toLowerCase(), cls: typeof c.className === 'string' ? c.className.split(' ')[0] : '', by: Math.round(r.right - box.right), text: (c.textContent ?? '').trim().replace(/\\s+/g, ' ').slice(0, 40) })),
  };
})`;

// Thảo, on A1 in her own profile: Kiểm tra lịch, then Gửi đề xuất vào chat (the checked time or
// the suggested one). This is setup through the Admin UI, recorded as 'setup'.
async function adminPropose(admin, path, tag) {
  await visitPath(admin, path, A1_READY, 1280);
  const pkgText = await admin.eval(
    `document.getElementById('a1-offer-package')?.innerText.trim() ?? null`,
  );
  if (!pkgText?.includes('Gói Tốt nghiệp Premium')) {
    const walk = await tabTo(admin, isId('a1-offer-package'), { fromTop: true, limit: 80 });
    if (!walk.reached) throw new Error('A1: Tab did not reach the package combobox');
    await admin.key('Enter');
    const active = () =>
      admin.eval(
        `(() => { const b = document.getElementById('a1-offer-package'); const a = b.getAttribute('aria-activedescendant'); return a ? document.getElementById(a)?.innerText.trim() : null; })()`,
      );
    for (let i = 0; i < 15 && (await active()) !== 'Gói Tốt nghiệp Premium'; i++)
      await admin.key('ArrowDown');
    await admin.key('Enter');
  }
  const sendButton = button('Gửi đề xuất vào chat');
  const posts0 = adminNetwork.filter(
    (n) => n.method === 'POST' && n.path.endsWith('/proposals'),
  ).length;
  await admin.click(button('Kiểm tra lịch'));
  const ready = await admin.waitFor(`${sendButton} && !${sendButton}.disabled`, 15000);
  const checked = await admin.eval(
    `(document.querySelector('[aria-live=polite]')?.innerText ?? '').trim().replace(/\\s+/g, ' ').slice(0, 300)`,
  );
  if (!ready) throw new Error(`A1 ${tag}: no proposal to send (${checked})`);
  await admin.click(sendButton);
  let post;
  for (let i = 0; i < 150 && !post?.status; i++) {
    post = adminNetwork.filter((n) => n.method === 'POST' && n.path.endsWith('/proposals'))[posts0];
    await sleep(100);
  }
  await admin.shot(`shots/admin-${tag}`);
  check(
    'setup',
    `A1 (Admin UI, Thảo) ${tag}: Kiểm tra lịch, Gửi đề xuất vào chat: POST …/proposals 201`,
    post?.status === 201,
    JSON.stringify({ path: post?.path, status: post?.status, checked }),
  );
  return post?.status === 201;
}

// ---------- case 1: decline with keys (Phúc) ----------
async function runDecline({ cust, big, admin }) {
  const T = 'conv-reschedule-offer';
  const chat = `/chat?conversationId=${T}`;
  const a1 = `/admin/hoi-thoai?conversationId=${T}`;
  const token = await signIn(cust, chat, PHUC, CHAT_READY, 1280);
  const conv0 = (await inspectApi(`/api/conversations/${T}`, token)).body?.conversation;
  const fresh =
    conv0?.currentProposal?.proposalId === 'prop-reschedule-offer' &&
    conv0.currentProposal.status === 'declined' &&
    !conv0.bookingCode &&
    conv0.messages.length === 3;
  check(
    'setup',
    `${T}: prop-reschedule-offer declined, no booking, 3 messages (fresh seed)`,
    fresh,
  );
  if (!fresh) throw new Error('Run setup.mjs (fresh seed) and restart Express first');
  save('api/0-thread.json', shape(conv0));
  await signIn(big, chat, PHUC, CHAT_READY, 360);
  const font = await big.eval(`getComputedStyle(document.documentElement).fontSize`);
  check('env', 'text-32 profile: root font size 32px (Chrome setting)', font === '32px', font);
  await signIn(admin, a1, THAO, A1_READY, 1280);

  const seen = new Set(['prop-reschedule-offer']);
  for (const [page, px] of [
    [cust, 16],
    [big, 32],
  ]) {
    for (const width of [360, 768, 1280]) {
      const tag = `text-${px}-${width}`;
      await adminPropose(admin, a1, `decline-${tag}`);
      const before = (await inspectApi(`/api/conversations/${T}`, token)).body?.conversation;
      const P = before?.currentProposal?.proposalId;
      const pending = before?.currentProposal?.status === 'pending' && P && !seen.has(P);
      check(
        'api-inspect',
        `decline ${tag}: GET shows a new pending proposal (${P}), one per decline`,
        pending,
        JSON.stringify(before?.currentProposal?.status),
      );
      if (!pending) continue;
      seen.add(P);
      await visitPath(page, chat, CHAT_READY, width);
      await sleep(300);
      const walk = await tabTo(
        page,
        `e.innerText?.trim() === 'Từ chối' && e.closest('article[data-proposal-id]')?.dataset.proposalId === ${JSON.stringify(P)}`,
        { fromTop: true, limit: 160 },
      );
      save(`keyboard/decline-${tag}-tab-stops.json`, walk.stops);
      check(
        'ui',
        `decline ${tag}: Tab from the top reaches Từ chối of ${P} (${walk.stops.length} stops), every stop on screen and not covered`,
        walk.reached && badStops(walk.stops).length === 0,
        JSON.stringify(badStops(walk.stops).slice(0, 3)),
      );
      if (!walk.reached) continue;
      const cardBefore = await page.eval(CARD_STATE(P));
      await page.shot(`keyboard/decline-${tag}-before`);
      const a0 = answers().length;
      await page.key('Enter');
      await page.waitFor(
        `(() => { const c = ${CARD(P)}; return c && c.querySelector('.cu-pill')?.textContent.trim() === 'Bạn đã từ chối' && c.querySelector('.cu-card-title') === document.activeElement; })()`,
      );
      await sleep(700);
      const posted = answers().slice(a0);
      const ans = posted[0];
      save(`api/decline-${tag}-answer.json`, {
        path: ans?.path,
        request: ans?.requestBody,
        status: ans?.status,
        response: ans?.response,
      });
      check(
        'ui',
        `decline ${tag}: Enter sends one POST …/proposal-answers {proposalId: ${P}, decision: declined}, 201, the answer has ${P} declined`,
        posted.length === 1 &&
          ans.path === `/api/conversations/${T}/proposal-answers` &&
          deepEqual(ans.requestBody, { proposalId: P, decision: 'declined' }) &&
          ans.status === 201 &&
          ans.response?.currentProposal?.proposalId === P &&
          ans.response.currentProposal.status === 'declined',
        JSON.stringify({
          posts: posted.length,
          status: ans?.status,
          conversation: ans?.response?.status,
        }),
      );
      const after = await page.eval(CARD_STATE(P));
      const left = await page.eval(ANSWER_BUTTONS);
      check(
        'ui',
        `decline ${tag}: the card reads Bạn đã từ chối, no Đồng ý or Từ chối left in the thread`,
        after?.pill === 'Bạn đã từ chối' && after.buttons.length === 0 && left === 0,
        JSON.stringify({ after, left }),
      );
      const info = await page.eval(FOCUS_INFO);
      const geom = await page.eval(FOCUS);
      const ax = await axFocused(page);
      save(`ui/decline-${tag}-focus.json`, { info, geom, ax, cardBefore, cardAfter: after });
      check(
        'ui',
        `decline ${tag}: focus on the heading of ${P} (the card just declined, the last proposal card), described by Bạn đã từ chối, on screen and not covered`,
        info?.tag === 'h3' &&
          info.className?.includes('cu-card-title') &&
          info.proposalId === P &&
          info.describedBy.some((t) => t.includes('Bạn đã từ chối')) &&
          after.index === after.count - 1 &&
          geom?.inView &&
          !geom.coveredBy,
        JSON.stringify({ info, geom }),
      );
      check(
        'ui',
        `decline ${tag}: Chrome's AX tree: the focused node is a heading with a name, its description has Bạn đã từ chối`,
        ax?.role === 'heading' && Boolean(ax.name) && ax.description.includes('Bạn đã từ chối'),
        JSON.stringify(ax),
      );
      await page.shot(`keyboard/decline-${tag}-after`);
      await capture(page, `declined-${tag}`, { h1: H1_CHAT });
      const conv = (await inspectApi(`/api/conversations/${T}`, token)).body?.conversation;
      save(`api/decline-${tag}-thread.json`, shape(conv));
      const last = conv?.messages.at(-1);
      check(
        'api-inspect',
        `decline ${tag}: GET: ${P} declined, the last message is its proposalAnswer (declined), no booking`,
        conv?.currentProposal?.proposalId === P &&
          conv.currentProposal.status === 'declined' &&
          last?.kind === 'proposalAnswer' &&
          last.proposalId === P &&
          last.decision === 'declined' &&
          !conv.bookingCode,
        JSON.stringify({ status: conv?.status, last: last?.kind }),
      );
    }
  }
  check(
    'ui',
    'decline: 6 POST …/proposal-answers in all, each declined, each from Enter on Từ chối',
    answers().length === 6 && answers().every((a) => a.requestBody?.decision === 'declined'),
    answers().length,
  );
}

// ---------- case 2: leaving the view while the answer is out (Linh) ----------
async function runPendingLeave({ cust, admin }) {
  const A = 'conv-linh-pending';
  const B = 'conv-linh-1024';
  const chatA = `/chat?conversationId=${A}`;
  const a1 = `/admin/hoi-thoai?conversationId=${A}`;
  let token = await signIn(cust, chatA, LINH, CHAT_READY, 1280);
  const convA = (await inspectApi(`/api/conversations/${A}`, token)).body?.conversation;
  const convB = (await inspectApi(`/api/conversations/${B}`, token)).body?.conversation;
  const fresh =
    convA?.currentProposal?.proposalId === 'prop-linh-pending' &&
    convA.currentProposal.status === 'pending' &&
    !convA.bookingCode &&
    convA.messages.length === 2 &&
    convB?.bookingCode === 'GS-1024';
  check(
    'setup',
    `${A}: prop-linh-pending pending, no booking, 2 messages; ${B}: GS-1024 (fresh seed)`,
    fresh,
  );
  if (!fresh) throw new Error('Run setup.mjs (fresh seed) and restart Express first');
  save('api/0-threads.json', { [A]: shape(convA), [B]: shape(convB) });
  await signIn(admin, a1, THAO, A1_READY, 1280);

  const SNAP = (P) => `(() => {
    const text = (e) => (e?.textContent ?? '').trim().replace(/\\s+/g, ' ');
    const a = document.activeElement;
    const rowA = [...document.querySelectorAll('#cu-side a')].find((x) => x.getAttribute('href')?.includes(${JSON.stringify(A)}));
    return {
      path: location.pathname + location.search,
      h1: text(document.querySelector('h1')),
      threadTitle: text(document.getElementById('cu-thread-title')) || null,
      notice: text(document.querySelector('.cu-notice')) || null,
      focus: a && a !== document.body && a !== document.documentElement ? { tag: a.tagName.toLowerCase(), id: a.id || null, text: text(a).slice(0, 60) } : null,
      cardOfP: Boolean([...document.querySelectorAll('article[data-proposal-id]')].find((x) => x.dataset.proposalId === ${JSON.stringify(P)})),
      cardError: text(document.querySelector('.cu-card-error')) || null,
      alerts: [...document.querySelectorAll('[role=alert]')].map(text).filter(Boolean),
      chatPane: Boolean(document.querySelector('.cu-pane')),
      signedIn: Boolean(localStorage.getItem('gradstudio.token')),
      listRowA: rowA ? text(rowA) : null,
      scrollY: Math.round(window.scrollY),
    };
  })()`;
  const visible = (sel, textOrHref, by = 'text') =>
    `[...document.querySelectorAll(${JSON.stringify(sel)})].find((x) => (${by === 'text' ? `x.innerText.trim() === ${JSON.stringify(textOrHref)}` : `x.getAttribute('href') === ${JSON.stringify(textOrHref)}`}) && x.getBoundingClientRect().width > 0)`;

  const variants = [
    {
      key: 'route',
      decision: 'accepted',
      propose: false,
      leaveBy: 'header link Thông báo (mouse): the app navigates to /thong-bao',
      leave: async () => {
        await cust.click(visible('.pub-header a', '/thong-bao', 'href'));
        return cust.waitFor(`location.pathname === '/thong-bao' && document.querySelector('h1')`);
      },
      backBy: 'browser Back (history) to the chat entry',
      back: async () => {
        await cust.historyGo(-1, CHAT_READY);
      },
    },
    {
      key: 'thread',
      decision: 'declined',
      propose: true,
      leaveBy: `the row of ${B} in the thread list (mouse), same mounted /chat page`,
      leave: async () => {
        await cust.click(
          `[...document.querySelectorAll('#cu-side a')].find((x) => x.getAttribute('href')?.includes(${JSON.stringify(B)}))`,
        );
        return cust.waitFor(
          `location.search.includes(${JSON.stringify(B)}) && document.querySelector('[role=log] .cu-messages') && document.activeElement?.id === 'cu-thread-title'`,
        );
      },
      backBy: `the row of ${A} in the thread list (mouse)`,
      back: async () => {
        await cust.click(
          `[...document.querySelectorAll('#cu-side a')].find((x) => x.getAttribute('href')?.includes(${JSON.stringify(A)}))`,
        );
        await cust.waitFor(`location.search.includes(${JSON.stringify(A)}) && ${CHAT_READY}`);
      },
    },
    {
      key: 'sign-out',
      decision: 'accepted',
      propose: true,
      leaveBy: 'Đăng xuất in the site header (mouse): the app signs out and moves to /dang-nhap',
      leave: async () => {
        await cust.click(visible('.pub-header button', 'Đăng xuất'));
        return cust.waitFor(
          `location.pathname === '/dang-nhap' && document.getElementById('login-email')`,
        );
      },
      backBy: `${chatA} typed, the route guard, the sign-in form (keys), back to the thread`,
      back: async () => {
        token = await signIn(cust, chatA, LINH, CHAT_READY, 1280);
      },
    },
  ];

  for (const v of variants) {
    const key = `leave-${v.key}`;
    if (v.propose) await adminPropose(admin, a1, key);
    const before = (await inspectApi(`/api/conversations/${A}`, token)).body?.conversation;
    const P = before?.currentProposal?.proposalId;
    check(
      'api-inspect',
      `${key}: GET shows the pending proposal ${P} on ${A}`,
      before?.currentProposal?.status === 'pending',
      JSON.stringify(before?.currentProposal?.status),
    );
    await visitPath(cust, chatA, CHAT_READY, 1280);
    await sleep(300);
    const label = v.decision === 'accepted' ? 'Đồng ý' : 'Từ chối';
    const walk = await tabTo(
      cust,
      `e.innerText?.trim() === ${JSON.stringify(label)} && e.closest('article[data-proposal-id]')?.dataset.proposalId === ${JSON.stringify(P)}`,
      { fromTop: true, limit: 160 },
    );
    if (!walk.reached) throw new Error(`${key}: Tab did not reach ${label}`);
    // The answer of the real POST is held in the browser after the server sent it.
    await cust.hold('*/proposal-answers');
    const a0 = answers().length;
    const getsA0 = network.filter(
      (n) => n.method === 'GET' && n.path === `/api/conversations/${A}`,
    ).length;
    await cust.key('Enter');
    const held = await cust.waitHeld();
    const heldInfo = cust.heldNow().map((h) => ({
      path: h.url.slice(BASE.length),
      method: h.method,
      stage: h.stage,
      status: h.status,
    }));
    const whileHeld = await cust.eval(CARD_STATE(P));
    check(
      'cdp',
      `${key}: the answer of POST …/proposal-answers (${v.decision}, Enter on ${label}) is held at the response stage, the server's status ${heldInfo[0]?.status}; the card's buttons wait`,
      held &&
        heldInfo.length === 1 &&
        heldInfo[0].method === 'POST' &&
        heldInfo[0].stage === 'Response' &&
        heldInfo[0].status === 201 &&
        whileHeld?.buttons.length > 0 &&
        whileHeld.buttons.every((b) => b.disabled),
      JSON.stringify({ heldInfo, whileHeld }),
    );
    const moved = await v.leave();
    await sleep(500);
    const beforeRelease = await cust.eval(SNAP(P));
    await cust.shot(`shots/${key}-before-release`);
    const released = await cust.release();
    await sleep(1500);
    const afterRelease = await cust.eval(SNAP(P));
    const focusGeom = await cust.eval(FOCUS);
    await cust.shot(`shots/${key}-after-release`);
    const posts = answers().slice(a0);
    save(`ui/${key}.json`, {
      proposalId: P,
      decision: v.decision,
      leaveBy: v.leaveBy,
      held: heldInfo,
      whileHeld,
      beforeRelease,
      released,
      afterRelease,
      focusGeom,
      post: { path: posts[0]?.path, request: posts[0]?.requestBody, status: posts[0]?.status },
    });
    check(
      'ui',
      `${key}: ${v.leaveBy}, before the answer is released`,
      moved,
      JSON.stringify(beforeRelease),
    );
    const same =
      afterRelease.path === beforeRelease.path &&
      deepEqual(afterRelease.focus, beforeRelease.focus) &&
      afterRelease.threadTitle === beforeRelease.threadTitle &&
      afterRelease.notice === beforeRelease.notice &&
      afterRelease.scrollY === beforeRelease.scrollY &&
      !afterRelease.cardOfP &&
      !afterRelease.cardError &&
      deepEqual(afterRelease.alerts, beforeRelease.alerts);
    const specific =
      v.key === 'route'
        ? afterRelease.path === '/thong-bao' && !afterRelease.chatPane
        : v.key === 'thread'
          ? afterRelease.path === `/chat?conversationId=${B}` &&
            afterRelease.focus?.id === 'cu-thread-title'
          : afterRelease.path === '/dang-nhap' && !afterRelease.signedIn && !afterRelease.chatPane;
    check(
      'ui',
      `${key}: after the held answer is released (${released.length} released unchanged), nothing moves: same URL, focus, heading, notice and scroll; no card, alert or notice of ${A}`,
      released.length === 1 && same && specific,
      JSON.stringify({ beforeRelease, afterRelease }),
    );
    check(
      'ui',
      `${key}: one POST …/proposal-answers {proposalId: ${P}, decision: ${v.decision}}, status 201 once released`,
      posts.length === 1 &&
        deepEqual(posts[0].requestBody, { proposalId: P, decision: v.decision }) &&
        posts[0].status === 201,
      JSON.stringify({ posts: posts.length, status: posts[0]?.status }),
    );
    if (v.key === 'thread')
      observe(
        `${key}: the list row of ${A} after the release (not re-read)`,
        afterRelease.listRowA,
      );
    // Coming back reads the thread: the server's answer, no new POST.
    await v.back();
    await cust.waitFor(CARD(P));
    await sleep(600);
    const backCard = await cust.eval(CARD_STATE(P));
    const backFocus = await cust.eval(FOCUS_INFO);
    const getsA = network.filter(
      (n) => n.method === 'GET' && n.path === `/api/conversations/${A}`,
    ).length;
    save(`ui/${key}-back.json`, { backBy: v.backBy, backCard, backFocus, path: await cust.path() });
    check(
      'ui',
      `${key}: back on ${A} (${v.backBy}): the thread is read again (GET), the card reads ${PILL[v.decision]}, no answer button, no new POST, focus not on that card`,
      (await cust.path()) === chatA &&
        getsA > getsA0 &&
        backCard?.pill === PILL[v.decision] &&
        backCard.buttons.length === 0 &&
        answers().length === a0 + 1 &&
        backFocus?.proposalId !== P,
      JSON.stringify({ backCard, backFocus, gets: getsA - getsA0 }),
    );
    await capture(cust, `${key}-back-1280`, { h1: H1_CHAT });
    const truth = (await inspectApi(`/api/conversations/${A}`, token)).body?.conversation;
    save(`api/${key}-thread.json`, shape(truth));
    check(
      'api-inspect',
      `${key}: GET ${A}: ${P} ${v.decision}, its proposalAnswer stored once`,
      truth?.currentProposal?.proposalId === P &&
        truth.currentProposal.status === v.decision &&
        truth.messages.filter((m) => m.kind === 'proposalAnswer' && m.proposalId === P).length ===
          1,
      JSON.stringify(truth?.currentProposal?.status),
    );
  }
  check(
    'ui',
    'pending-leave: 3 POST …/proposal-answers in all, none sent again',
    answers().length === 3,
    answers().length,
  );
}

// ---------- cases 3 and 4: the removed extra at 32 px, then put back (Bảo) ----------
// Changed for the CSS fix brief of 23:38: the same steps can run with the form in the 16 px
// profile (scenario catalogue-16, a control). With px = 32 every check name, file name and step
// is the one of the first run (scenario catalogue-32).
async function runCatalogue({ cust, big }, px) {
  const C = `cat${px}`;
  const TX = `text-${px}`;
  const fp = px === 32 ? big : cust;
  const T = 'conv-first-reply';
  const chat = `/chat?conversationId=${T}`;
  const formT = `/yeu-cau?conversationId=${T}`;
  if (!args['fixture-env']) throw new Error('--fixture-env <server/.env> is needed');
  const capturePath = join(OUT, 'api', 'fixture-captured-trang-diem.json');
  mkdirSync(dirname(capturePath), { recursive: true });
  const fixture = (step) => {
    const run = spawnSync(
      process.execPath,
      [`--env-file=${args['fixture-env']}`, join(here, 'catalogue-fixture.mjs'), step, capturePath],
      { encoding: 'utf8' },
    );
    save(`api/fixture-${step}.json`, { exitCode: run.status, stdout: run.stdout.trim() });
    check(
      'setup',
      `fixture DB test: ${step}`,
      run.status === 0,
      run.stdout.trim() || run.stderr.slice(0, 300),
    );
    if (run.status !== 0) throw new Error(`fixture ${step} failed`);
  };
  const catalogue = async (tag) => {
    const cat = await inspectApi('/api/catalogue', token);
    const view = {
      packages: cat.body?.packages?.map((p) => p.packageId),
      extras: cat.body?.extras,
    };
    save(`api/catalogue-${tag}.json`, view);
    return view;
  };
  const token = await signIn(cust, chat, BAO, CHAT_READY, 1280);
  const conv0 = (await inspectApi(`/api/conversations/${T}`, token)).body?.conversation;
  const fresh = conv0?.messages.length === 1 && !latestRequestOf(conv0);
  check('setup', `${T}: Bảo's thread, 1 text message, no request (fresh seed)`, fresh);
  if (!fresh) throw new Error('Run setup.mjs (fresh seed) and restart Express first');
  fixture('add-test-packages');
  const cat0 = await catalogue('0-start');

  // Bảo's stored request (16 px profile, keys, 1280 px).
  await cust.goto(formT, FORM_READY, 1280);
  await fillRequestByKeyboard(cust, `${C}-first-request`, {
    pkg: 'pkg-thu-nghiem-mot',
    headcount: '12',
    day: '10282026',
    time: '0630A',
    extras: ['Trang điểm', 'Thuê áo cử nhân', 'Thuê áo dài'],
    text: 'Lớp em 12 người, cần trang điểm và thuê áo ạ.',
  });
  const first = await submitTwice(cust, `${C}-first-request`, chat);
  save('api/1-first-request-post.json', { request: first?.requestBody, status: first?.status });
  const saved = latestRequestOf(
    (await inspectApi(`/api/conversations/${T}`, token)).body?.conversation,
  );
  save('api/1-latest-request.json', saved);
  check(
    'api-inspect',
    'the stored request: pkg-thu-nghiem-mot, 12 people, 2026-10-28T06:30:00+07:00, the three extras',
    first?.status === 201 &&
      saved?.packageId === 'pkg-thu-nghiem-mot' &&
      saved.headcount === 12 &&
      saved.preferredStart === '2026-10-28T06:30:00+07:00' &&
      saved.extras.length === 3,
    JSON.stringify(saved),
  );

  // The 32 px profile opens the form from that request and keeps it open from here on (with
  // px = 16, the same 16 px page as the first request, by a typed URL).
  if (px === 32) await signIn(fp, formT, BAO, FORM_READY, 1280);
  else await fp.goto(formT, FORM_READY, 1280);
  const font = await fp.eval(`getComputedStyle(document.documentElement).fontSize`);
  check('env', `${TX} profile: root font size ${px}px (Chrome setting)`, font === `${px}px`, font);
  await sleep(500);
  await fp.eval(`(window.__sameDocument = '${C}', true)`);
  await checkPrefill(fp, `${C}: the form at ${px} px opens from the stored request`, saved, {
    perPerson: true,
  });
  const toDate = await tabTo(fp, isId('yc-date'), { fromTop: true, limit: 60 });
  if (!toDate.reached) throw new Error('Tab did not reach Ngày');
  await fp.typeKeys('10292026');
  const message = 'Em đổi sang 29/10 và không thuê áo cử nhân nữa ạ.';
  await toggleAndSend(fp, `${C}-draft`, ['Thuê áo cử nhân'], message);
  const draftOf = (f) => ({
    date: f?.date,
    time: f?.time,
    text: f?.text,
    extras: [...(f?.extras ?? [])].sort(),
  });
  const draft = draftOf(await fp.eval(FORM_STATE));
  check(
    'ui',
    `${C}: the draft (29/10 06:30, Thuê áo dài + Trang điểm, the message), keys only at ${px} px`,
    deepEqual(draft, {
      date: '2026-10-29',
      time: '06:30',
      text: message,
      extras: ['Thuê áo dài', 'Trang điểm'],
    }),
    JSON.stringify(draft),
  );

  // Gửi yêu cầu (refused by the server: the package is gone), then Tải lại danh sách gói.
  const reloadRound = async (tag) => {
    const posts0 = postCount();
    const cat = network.filter((n) => n.method === 'GET' && n.path === '/api/catalogue').length;
    const conv = getsOf(T);
    const toSend = await tabTo(fp, isText('Gửi yêu cầu'), { fromTop: true, limit: 80 });
    await fp.key('Enter');
    const shown = await fp.waitFor(
      `[...document.querySelectorAll('button')].some((b) => b.innerText.trim() === 'Tải lại danh sách gói')`,
    );
    await sleep(400);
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
      `${tag}: Gửi yêu cầu (keys) with the removed package: one POST answered 400 request.packageId, the form stays with Tải lại danh sách gói`,
      toSend.reached &&
        shown &&
        postCount() === posts0 + 1 &&
        refused?.status === 400 &&
        'request.packageId' in (refused.response?.error?.details?.fields ?? {}) &&
        (await fp.path()) === formT,
      JSON.stringify({
        status: refused?.status,
        fields: refused?.response?.error?.details?.fields,
      }),
    );
    const toReload = await tabTo(fp, isText('Tải lại danh sách gói'), { limit: 40 });
    await fp.key('Enter');
    await fp.waitFor(FORM_READY);
    await sleep(600);
    const same = await fp.eval(`window.__sameDocument === '${C}'`);
    check(
      'ui',
      `${tag}: Tải lại danh sách gói (keys) sends one GET /api/catalogue on the same document (marker kept), no new read of the thread`,
      toReload.reached &&
        same &&
        network.filter((n) => n.method === 'GET' && n.path === '/api/catalogue').length ===
          cat + 1 &&
        getsOf(T) === conv,
      JSON.stringify({ same, conv: getsOf(T) - conv }),
    );
    return fp.eval(FORM_STATE);
  };
  const choose = async (value) => {
    await tabTo(fp, `e.name === 'packageId'`, { fromTop: true, limit: 60 });
    for (let i = 0; i < 10; i++) {
      if (
        await fp.eval(
          `document.activeElement.value === ${JSON.stringify(value)} && document.activeElement.checked`,
        )
      )
        break;
      await fp.key('ArrowDown');
    }
    return fp.eval(FORM_STATE);
  };

  // ---- case 3: Trang điểm removed while chosen ----
  fixture('drop-first');
  const cat1 = await catalogue('1-after-drop-first');
  check(
    'api-inspect',
    'GET /api/catalogue after drop-first: no pkg-thu-nghiem-mot, no Trang điểm, pkg-thu-nghiem-hai there',
    cat0.extras?.some((e) => e.name === 'Trang điểm') &&
      !cat1.packages?.includes('pkg-thu-nghiem-mot') &&
      cat1.packages?.includes('pkg-thu-nghiem-hai') &&
      !cat1.extras?.some((e) => e.name === 'Trang điểm'),
  );
  const r1 = await reloadRound(`${C}-round-1`);
  const dropButton = await fp.eval(
    `(() => { const b = document.getElementById('yc-extras-drop'); return b ? { text: b.innerText.trim(), describedBy: b.getAttribute('aria-describedby') } : null; })()`,
  );
  save(`ui/${C}-round-1-after-reload.json`, { form: r1, dropButton });
  check(
    'ui',
    `${C}-round-1: the notice names Trang điểm and what leaving it out changes; the button reads Bỏ Trang điểm khỏi yêu cầu`,
    Boolean(r1.notices['yc-extras-missing']?.includes('Trang điểm')) &&
      r1.notices['yc-extras-missing'].includes('studio có thể phải đề xuất lại') &&
      dropButton?.text === 'Bỏ Trang điểm khỏi yêu cầu',
    JSON.stringify({ notice: r1.notices['yc-extras-missing'], dropButton }),
  );
  check(
    'ui',
    `${C}-round-1: the draft stays (29/10 06:30, message, Thuê áo dài), Thuê áo cử nhân not brought back, no package selected and the gone-package notice shown`,
    r1.date === '2026-10-29' &&
      r1.time === '06:30' &&
      r1.text === message &&
      deepEqual(r1.extras, ['Thuê áo dài']) &&
      r1.packageId === null &&
      Boolean(r1.notices['yc-pkg-gone']),
    JSON.stringify(r1),
  );
  const picked = await choose('pkg-thu-nghiem-hai');
  check(
    'ui',
    `${C}: Bảo chooses Gói thử nghiệm hai with the arrow keys; the head count 12 and the draft stay`,
    picked.packageId === 'pkg-thu-nghiem-hai' &&
      picked.headcount === '12' &&
      picked.date === '2026-10-29' &&
      picked.text === message,
    JSON.stringify(picked),
  );

  for (const width of [1280, 768, 360]) {
    await fp.size(width);
    await sleep(500);
    const lines = await textLines(fp, 'yc-extras-missing-text');
    const callout = await fp.eval(GEOM(`document.getElementById('yc-extras-missing')`));
    const drop = await fp.eval(GEOM(`document.getElementById('yc-extras-drop')`));
    await fp.shot(`shots/${C}-notice-drop-${width}`);
    await fp.eval(
      `(() => { const c = document.getElementById('yc-extras-missing'); const h = document.querySelector('.pub-header'); window.scrollBy(0, c.getBoundingClientRect().top - (h ? h.getBoundingClientRect().bottom : 0) - 8); return true; })()`,
    );
    await fp.shot(`shots/${C}-notice-top-${width}`);
    const ov = await fp.eval(OVERFLOW);
    const clipped = await fp.eval(FORM_CLIPPED);
    save(`ui/${C}-notice-${width}.json`, { lines, callout, drop, ov, clipped });
    check(
      'ui',
      `${C} ${TX} ${width}: the notice names Trang điểm and its effect; each of its ${lines?.lines.length} line boxes inside the screen width and on top at its middle (elementFromPoint); no horizontal scroll, no cut callout or field`,
      lines?.text.includes('Trang điểm') &&
        lines.text.includes('studio có thể phải đề xuất lại') &&
        lines.outside === 0 &&
        lines.notOwn === 0 &&
        ov.over <= 0 &&
        clipped.length === 0 &&
        !callout?.outside,
      JSON.stringify({
        fontSize: lines?.fontSize,
        outside: lines?.outside,
        notOwn: lines?.lines.filter((l) => !l.own).slice(0, 3),
        ov,
        clipped,
      }),
    );
    check(
      'ui',
      `${C} ${TX} ${width}: Bỏ Trang điểm khỏi yêu cầu brought to the middle: on screen, not covered, not cut`,
      drop?.inView && !drop.coveredBy && !drop.cut && !drop.outside,
      JSON.stringify(drop),
    );
    const t1 = await tabTo(fp, isId('yc-extras-drop'), {
      fromTop: true,
      limit: 100,
      shotOnBad: `keyboard/${C}-${width}-tab`,
    });
    const t2 = await tabTo(fp, isText('Gửi yêu cầu'), {
      limit: 40,
      shotOnBad: `keyboard/${C}-${width}-tab-on`,
    });
    const t3 = await tabTo(fp, isId('yc-extras-drop'), {
      shift: true,
      limit: 40,
      shotOnBad: `keyboard/${C}-${width}-shift-tab`,
    });
    const header = await fp.eval(
      `Math.round(document.querySelector('.pub-header')?.getBoundingClientRect().bottom ?? 0)`,
    );
    observe(
      `${C} ${TX} ${width}: Shift+Tab stops whose top is above the site header's bottom (${header}px), centre test aside`,
      t3.stops
        .filter((f) => f && f.rect.y < header)
        .map((f) => ({ name: f.name, y: f.rect.y, h: f.rect.h })),
    );
    save(`keyboard/${C}-${width}-tab.json`, {
      toDrop: t1.stops,
      toSend: t2.stops,
      back: t3.stops,
    });
    check(
      'ui',
      `${C} ${TX} ${width}: Tab from the top to Bỏ Trang điểm khỏi yêu cầu (${t1.stops.length} stops), then to Gửi yêu cầu (${t2.stops.length}), Shift+Tab back to it (${t3.stops.length}): every stop on screen and not covered by the header`,
      t1.reached &&
        t2.reached &&
        t3.reached &&
        badStops([...t1.stops, ...t2.stops, ...t3.stops]).length === 0,
      JSON.stringify(badStops([...t1.stops, ...t2.stops, ...t3.stops]).slice(0, 3)),
    );
    // Added for the CSS fix brief of 23:38.
    const partly = underHeader([...t1.stops, ...t2.stops, ...t3.stops], header);
    check(
      'ui',
      `${C} ${TX} ${width} (added): the same Tab and Shift+Tab stops outside the header start below the header's bottom (${header}px)`,
      partly.length === 0,
      JSON.stringify(partly.slice(0, 3)),
    );
    // Sending while Trang điểm is chosen and gone: refused in the form.
    const t4 = await tabTo(fp, isText('Gửi yêu cầu'), { limit: 40 });
    const p0 = postCount();
    await fp.key('Enter');
    await sleep(1200);
    const blocked = await fp.eval(`({
      path: location.pathname + location.search,
      focus: document.activeElement?.id ?? null,
      error: document.getElementById('yc-extras-error')?.innerText.trim() ?? null,
    })`);
    const focusGeom = await fp.eval(FOCUS);
    save(`ui/${C}-blocked-${width}.json`, { blocked, focusGeom });
    check(
      'ui',
      `${C} ${TX} ${width}: Gửi yêu cầu (keys) while Trang điểm is chosen and gone: no POST, focus on Bỏ Trang điểm khỏi yêu cầu, on screen and not covered, the error names Trang điểm`,
      t4.reached &&
        postCount() === p0 &&
        blocked.path === formT &&
        blocked.focus === 'yc-extras-drop' &&
        blocked.error?.includes('Trang điểm') &&
        focusGeom?.inView &&
        !focusGeom.coveredBy,
      JSON.stringify({ blocked, focusGeom }),
    );
    // Added for the CSS fix brief of 23:38.
    check(
      'ui',
      `${C} ${TX} ${width} (added): after the refused send the focused Bỏ Trang điểm khỏi yêu cầu starts below the header's bottom (${header}px) and ends on the screen`,
      underHeader([focusGeom], header).length === 0,
      JSON.stringify({ rect: focusGeom?.rect, header }),
    );
    await fp.shot(`keyboard/${C}-blocked-${width}`);
    await capture(fp, `${C}-blocked-${TX}-${width}`, { h1: FORM_H1 });
  }

  // Bảo takes it out himself: Enter on the focused button (360 px).
  await fp.key('Enter');
  await sleep(600);
  const dropped = await fp.eval(FORM_STATE);
  const noteFocus = await fp.eval(FOCUS);
  save(`ui/${C}-dropped.json`, { dropped, noteFocus });
  check(
    'ui',
    `${C} ${TX} 360: Enter on Bỏ Trang điểm khỏi yêu cầu: the notice goes, the left-out note names Trang điểm and has focus, on screen and not covered`,
    !dropped.notices['yc-extras-missing'] &&
      dropped.notices['yc-extras-saved']?.includes('Trang điểm') &&
      noteFocus?.id === 'yc-extras-saved' &&
      noteFocus.inView &&
      !noteFocus.coveredBy,
    JSON.stringify({ notices: dropped.notices, noteFocus }),
  );
  check(
    'ui',
    `${C}: after the removal the draft stays: 29/10 06:30, Gói thử nghiệm hai, 12 people, Thuê áo dài, the message`,
    dropped.date === '2026-10-29' &&
      dropped.time === '06:30' &&
      dropped.packageId === 'pkg-thu-nghiem-hai' &&
      dropped.headcount === '12' &&
      deepEqual(dropped.extras, ['Thuê áo dài']) &&
      dropped.text === message,
    JSON.stringify(dropped),
  );
  // Added for the CSS fix brief of 23:38: the first line of the focused note, where reading
  // starts, below the header and on top at its middle (the centre test above passes even
  // when that line is under the header).
  const firstLine = await fp.eval(`(() => {
    const p = document.getElementById('yc-extras-saved');
    if (!p) return null;
    const range = document.createRange();
    range.selectNodeContents(p);
    const r = [...range.getClientRects()].find((x) => x.width > 0 && x.height > 0);
    const hit = r ? document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2) : null;
    return { top: Math.round(r?.top ?? -1), height: Math.round(r?.height ?? 0), own: Boolean(hit && p.contains(hit)), hit: hit && !p.contains(hit) ? hit.tagName.toLowerCase() + '.' + String(hit.className).split(' ')[0] : null, header: ${HEADER_BOTTOM}, focused: document.activeElement === p };
  })()`);
  save(`ui/${C}-dropped-first-line.json`, firstLine);
  check(
    'ui',
    `${C} ${TX} 360 (added): the first line of the focused left-out note starts below the header's bottom and is on top at its middle`,
    firstLine?.focused && firstLine.own && firstLine.top >= firstLine.header - 1,
    JSON.stringify(firstLine),
  );
  await fp.shot(`keyboard/${C}-dropped-360`);
  for (const width of [360, 768, 1280]) {
    await fp.size(width);
    await sleep(500);
    const lines = await textLines(fp, 'yc-extras-saved');
    const clippedNow = await fp.eval(FORM_CLIPPED);
    save(`ui/${C}-left-out-${width}.json`, { lines, clipped: clippedNow });
    observe(
      `${C} ${TX} ${width} after the removal: wider-than-box form parts (same measure)`,
      clippedNow,
    );
    check(
      'ui',
      `${C} ${TX} ${width}: the left-out note's ${lines?.lines.length} line boxes inside the screen width and on top at their middle`,
      lines?.text.includes('Trang điểm') && lines.outside === 0 && lines.notOwn === 0,
      JSON.stringify({ outside: lines?.outside, notOwn: lines?.lines.filter((l) => !l.own) }),
    );
    await capture(fp, `${C}-dropped-${TX}-${width}`, { h1: FORM_H1 });
  }

  // ---- case 4: the same extra put back, then a second reload on the same form ----
  fixture('restore-extra');
  const cat2 = await catalogue('2-after-restore');
  const before = cat0.extras?.find((e) => e.name === 'Trang điểm');
  const again = cat2.extras?.find((e) => e.name === 'Trang điểm');
  check(
    'api-inspect',
    'GET /api/catalogue after restore-extra: Trang điểm back exactly as before (name, description, place), pkg-thu-nghiem-hai gone',
    before &&
      deepEqual(before, again) &&
      cat0.extras.findIndex((e) => e.name === 'Trang điểm') ===
        cat2.extras.findIndex((e) => e.name === 'Trang điểm') &&
      !cat2.packages?.includes('pkg-thu-nghiem-hai'),
    JSON.stringify({ before, again }),
  );
  await fp.size(1280);
  await sleep(400);
  const r2 = await reloadRound(`${C}-round-2`);
  const box = await fp.eval(
    `(() => { const b = [...document.querySelectorAll('input[name=extras]')].find((e) => e.value === 'Trang điểm'); return b ? { id: b.id, checked: b.checked } : null; })()`,
  );
  save(`ui/${C}-round-2-after-reload.json`, { form: r2, box });
  check(
    'ui',
    `${C}-round-2: Trang điểm is offered again, its box not ticked; no removed-extra notice and no left-out note`,
    box &&
      !box.checked &&
      !r2.notices['yc-extras-missing'] &&
      !r2.notices['yc-extras-saved'] &&
      !r2.extras.includes('Trang điểm'),
    JSON.stringify({ box, notices: r2.notices }),
  );
  check(
    'ui',
    `${C}-round-2: the draft stays (29/10 06:30, Thuê áo dài, the message), no package selected and the gone-package notice shown`,
    r2.date === '2026-10-29' &&
      r2.time === '06:30' &&
      r2.text === message &&
      deepEqual(r2.extras, ['Thuê áo dài']) &&
      r2.packageId === null &&
      Boolean(r2.notices['yc-pkg-gone']),
    JSON.stringify(r2),
  );
  const none = await choose('none');
  check(
    'ui',
    `${C}-round-2: after Chưa chọn gói the shoot type (Kỷ yếu lớp) and head count (12) are there, Trang điểm still not ticked`,
    none.packageId === 'none' &&
      none.shootType === 'Kỷ yếu lớp' &&
      none.headcount === '12' &&
      deepEqual(none.extras, ['Thuê áo dài']),
    JSON.stringify(none),
  );
  for (const width of [1280, 768, 360]) {
    await fp.size(width);
    await sleep(500);
    const toBox = await tabTo(fp, `e.type === 'checkbox' && e.value === 'Trang điểm'`, {
      fromTop: true,
      limit: 100,
    });
    const boxFocus = await fp.eval(FOCUS);
    save(`keyboard/${C}-restored-${width}-tab.json`, toBox.stops);
    // Added for the CSS fix brief of 23:38.
    const headerNow = await fp.eval(HEADER_BOTTOM);
    const partlyNow = underHeader(toBox.stops, headerNow);
    check(
      'ui',
      `${C} ${TX} ${width} (added): those Tab stops outside the header start below the header's bottom (${headerNow}px)`,
      partlyNow.length === 0,
      JSON.stringify(partlyNow.slice(0, 3)),
    );
    const clippedNow = await fp.eval(FORM_CLIPPED);
    save(`ui/${C}-restored-${width}-layout.json`, { clipped: clippedNow });
    observe(
      `${C} ${TX} ${width} after the restore: wider-than-box form parts (same measure)`,
      clippedNow,
    );
    check(
      'ui',
      `${C} ${TX} ${width}: Tab from the top reaches the Trang điểm box (unticked), every stop on screen and not covered`,
      toBox.reached &&
        badStops(toBox.stops).length === 0 &&
        !(await fp.eval(`document.activeElement.checked`)),
      JSON.stringify({ bad: badStops(toBox.stops).slice(0, 3), boxFocus }),
    );
    await capture(fp, `${C}-restored-${TX}-${width}`, { h1: FORM_H1 });
  }
  const conv = (await inspectApi(`/api/conversations/${T}`, token)).body?.conversation;
  save('api/3-thread-after.json', shape(conv));
  check(
    'api-inspect',
    'GET: 2 messages (the text and the first request); the two refused POSTs appended nothing',
    conv?.messages.length === 2,
    JSON.stringify({ n: conv?.messages.length }),
  );
  check(
    'ui',
    `catalogue-${px}: 3 POSTs in all (1 sent, 2 refused by the server), none while the extra was missing`,
    postCount() === 3,
    postCount(),
  );
}

// ---------- Nu ----------
function runVnu() {
  if (!args.vnu) {
    observe('Nu HTML Checker', 'not run: no --vnu');
    return;
  }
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
    ['DevTools customer-text-32', CDP + 1],
    ['DevTools admin', CDP + 2],
  ])
    if (!(await portFree(port))) {
      console.error(`${name} port ${port} is in use`);
      process.exit(2);
    }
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
    big: new Browser('customer-text-32', CDP + 1, 32),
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
    if (SCENARIO === 'decline') await runDecline(pages);
    else if (SCENARIO === 'pending-leave') await runPendingLeave(pages);
    else if (SCENARIO === 'catalogue-32') await runCatalogue(pages, 32);
    else await runCatalogue(pages, 16);
  } catch (err) {
    check('env', 'run completed', false, err.stack ?? err.message);
  } finally {
    check('env', 'no page exceptions', exceptions.length === 0, exceptions.join(' | '));
    check('env', 'no request to another host', foreign.length === 0, foreign.slice(0, 5).join(' '));
    for (const b of Object.values(browsers)) await b.stop();
    preview.kill();
  }
  runVnu();
  const leaked = SECRETS.some(
    (t) => JSON.stringify(network).includes(t) || JSON.stringify(adminNetwork).includes(t),
  );
  check('env', 'network.json holds no token', !leaked);
  if (!leaked) {
    save(
      'network.json',
      network.map(({ at, ...rest }) => ({ ...rest, ms: at - Date.parse(started) })),
    );
    save(
      'network-admin.json',
      adminNetwork.map(({ method, path, status, at }) => ({
        method,
        path,
        status,
        ms: at - Date.parse(started),
      })),
    );
  }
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
