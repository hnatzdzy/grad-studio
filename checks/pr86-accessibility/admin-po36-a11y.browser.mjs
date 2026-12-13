// Rendered HTML, accessibility tree and keyboard checks of the Admin PO 36 flow on A1
// (/admin/hoi-thoai?conversationId=conv-offer-accepted), on Express and a freshly seeded database.
//
// Node built-ins only. Headless Chrome is driven over the DevTools protocol (global WebSocket); the
// built client is served by the repo's own `vite preview`, whose /api proxy reaches Express on
// localhost:3001 (client/vite.config.js). No package, no test runner, no request to another host.
//
//   node --env-file=server/.env checks/pr86-accessibility/setup.mjs <abs upload dir>
//   # Express on :3001 against that database (see checks/pr86-accessibility/README.md)
//   node checks/pr86-accessibility/admin-po36-a11y.browser.mjs --build <abs vite build> \
//     [--vnu <abs vnu.jar> --java <java>] [--out <dir>] [--port 5199] [--cdp-port 9333] \
//     [--chrome <path>]
//
// States, all reached through real endpoints, in this order (the run changes the database, so
// it needs a fresh seed each time; it refuses to start otherwise):
//   invalidated  Hoa's POST /api/conversations/messages (customer API, not her UI) moves her
//                request; the accepted proposal is invalidated by the server.
//   pending      Thảo, keyboard only on A1, chooses the package, checks and sends a new proposal.
//   accepted     Hoa's POST /api/conversations/conv-offer-accepted/proposal-answers (API).
//   booked       Thảo, keyboard only on A1, chooses the three people and creates the booking.
//
// Two Chrome processes with their own temporary profiles: `default` and `text-200`. The second
// profile's Preferences file sets Chrome's font-size setting (webkit.webprefs.default_font_size,
// the value of Settings > Appearance > Customize fonts > Font size) to 32 px, twice the default.
// That is the browser's text-size preference, not page zoom and not a root font-size written by
// the page or the harness; the harness verifies that it took effect before using it.
//
// Output (--out, default checks/pr86-accessibility/results): results.json (checks, observations,
// environment), html/*.html.txt (rendered documents after render and interaction, for Nu), ax/*.json
// (accessibility-tree summaries), keyboard/*.json (Tab stops with geometry), *.png, w3c.json.
// The HTML documents are written as html/*.html.txt, byte for byte, and checked to contain no
// token. Run `npx prettier --write <out>/**/*.json` afterwards: the repo check formats JSON.
// No token, cookie or secret is written: tokens stay in memory and are injected into the pages.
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
    build: { type: 'string' },
    client: { type: 'string', default: join(here, '..', '..', 'client') },
    out: { type: 'string', default: join(here, 'results') },
    port: { type: 'string', default: process.env.A11Y_PREVIEW_PORT ?? '5199' },
    'cdp-port': { type: 'string', default: process.env.A11Y_CDP_PORT ?? '9333' },
    chrome: { type: 'string', default: process.env.CHROME_PATH },
    vnu: { type: 'string' },
    java: { type: 'string', default: 'java' },
  },
});
if (!args.build || !isAbsolute(args.build) || !existsSync(join(args.build, 'index.html')))
  throw new Error('--build must be the absolute folder of a vite build (index.html inside)');
const OUT = resolve(args.out);
const PORT = Number(args.port);
const CDP = Number(args['cdp-port']);
const BASE = `http://127.0.0.1:${PORT}`;
const ROUTE = '/admin/hoi-thoai?conversationId=conv-offer-accepted';
const CONV = 'conv-offer-accepted';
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
function check(name, ok, detail = '') {
  results.push({ name, ok: Boolean(ok), detail: String(detail).slice(0, 600) });
  console.info(
    `${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ` — ${String(detail).slice(0, 240)}` : ''}`,
  );
}
function observe(name, value) {
  observations.push({ name, value });
  console.info(`NOTE ${name}: ${JSON.stringify(value).slice(0, 240)}`);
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
  return res.body.token;
}

// ---------- CDP ----------
const KEYS = {
  Tab: [9, 'Tab'],
  Enter: [13, 'Enter', '\r'],
  ' ': [32, 'Space', ' '],
  Escape: [27, 'Escape'],
  ArrowDown: [40, 'ArrowDown'],
  ArrowUp: [38, 'ArrowUp'],
  Home: [36, 'Home'],
  End: [35, 'End'],
  PageDown: [34, 'PageDown'],
};
const exceptions = [];
const foreign = [];

class Browser {
  constructor(label, port, fontPx) {
    Object.assign(this, { label, port, fontPx, seq: 0, waiting: new Map() });
  }
  async start() {
    this.profile = mkdtempSync(join(tmpdir(), `pr86-a11y-${this.label}-`));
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
      } else if (msg.method === 'Network.requestWillBeSent') {
        const url = msg.params.request.url;
        if (!url.startsWith(BASE) && !url.startsWith('data:') && !url.startsWith('blob:'))
          foreign.push(url);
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
  async open(width, height = 900) {
    await this.send('Emulation.setDeviceMetricsOverride', {
      width,
      height,
      deviceScaleFactor: 1,
      mobile: false,
    });
    await this.send('Page.navigate', { url: `${BASE}${ROUTE}` });
    await sleep(200);
    const ready = await this.waitFor(READY);
    if (!ready) throw new Error(`A1 did not render (${this.label}, ${width}px)`);
    await sleep(150);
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
  async shot(name) {
    const { data } = await this.send('Page.captureScreenshot', { format: 'png' });
    save(`${name}.png`, Buffer.from(data, 'base64'));
  }
}

// ---------- page expressions ----------
const READY = `document.querySelector('[role=log]') && document.querySelector('.a1-booking')`;
const NARROW = `(() => { const t = document.querySelector('.a1-tabs'); return Boolean(t && t.getClientRects().length && getComputedStyle(t).display !== 'none'); })()`;
// The focused element, its geometry, whether something else is drawn over its visible centre,
// and whether a fixed or sticky header overlaps it.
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
    if (hit && hit !== e && !e.contains(hit) && !hit.contains(e))
      coveredBy = hit.tagName.toLowerCase() + (hit.className ? '.' + String(hit.className).split(' ')[0] : '');
  }
  const header = document.querySelector('header');
  const hs = header ? getComputedStyle(header) : null;
  const hr = header?.getBoundingClientRect();
  const headerOverlap = Boolean(hs && ['fixed', 'sticky'].includes(hs.position) && !header.contains(e) && r.top < hr.bottom && r.bottom > hr.top);
  const cs = getComputedStyle(e);
  return {
    tag: e.tagName.toLowerCase(), id: e.id || null, role: e.getAttribute('role'),
    name: (e.getAttribute('aria-label') || e.innerText || e.value || '').trim().replace(/\\s+/g, ' ').slice(0, 60),
    rect: { x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) },
    viewport: { w: vw, h: vh }, inView, coveredBy, headerOverlap,
    outline: cs.outlineStyle + ' ' + cs.outlineWidth, boxShadow: cs.boxShadow !== 'none',
    expanded: e.getAttribute('aria-expanded'), activedescendant: e.getAttribute('aria-activedescendant'),
  };
})()`;
const OVERFLOW = `(() => { const cw = document.documentElement.clientWidth; return { cw, over: document.documentElement.scrollWidth - cw }; })()`;
const html = `'<!DOCTYPE html>\\n' + document.documentElement.outerHTML`;

// ---------- HTML, AX and layout of one view ----------
// Saved as .html.txt (Prettier leaves it byte for byte; Nu reads it with --html). The tokens
// injected into the pages must never appear in a saved document.
const RENDERED = [];
const SECRETS = [];
async function saveHtml(page, name) {
  const doc = `${await page.eval(html)}\n`;
  if (SECRETS.some((t) => doc.includes(t))) {
    check(`rendered ${name}: no token in the HTML`, false);
    return;
  }
  const file = save(`html/${name}.html.txt`, doc);
  RENDERED.push({ name, file, sha256: sha256(doc) });
}

async function axSummary(page, name) {
  const { nodes } = await page.send('Accessibility.getFullAXTree');
  const byId = new Map(nodes.map((n) => [n.nodeId, n]));
  const live = nodes.filter((n) => !n.ignored);
  const role = (n) => n.role?.value ?? '';
  const nameOf = (n) => (n.name?.value ?? '').trim();
  const prop = (n, key) => n.properties?.find((p) => p.name === key)?.value?.value;
  const roles = (r) => live.filter((n) => role(n) === r);
  const textUnder = (root) => {
    const out = [];
    const walk = (n) => {
      if (!n) return;
      if (!n.ignored && role(n) === 'StaticText' && nameOf(n)) out.push(nameOf(n));
      for (const c of n.childIds ?? []) walk(byId.get(c));
    };
    walk(root);
    return out.join(' ').replace(/\s+/g, ' ');
  };
  const FIELDS = ['combobox', 'textbox', 'checkbox', 'spinbutton', 'searchbox', 'listbox'];
  const NAMED = ['button', 'link', 'option', ...FIELDS];
  const create = roles('button').find((n) => nameOf(n) === 'Tạo booking');
  const log = roles('log')[0];
  const summary = {
    landmarks: Object.fromEntries(
      ['banner', 'navigation', 'main', 'contentinfo', 'complementary', 'region', 'form'].map(
        (r) => [r, roles(r).map(nameOf)],
      ),
    ),
    headings: roles('heading').map((n) => ({ level: prop(n, 'level'), name: nameOf(n) })),
    fields: live
      .filter((n) => FIELDS.includes(role(n)))
      .map((n) => ({
        role: role(n),
        name: nameOf(n),
        description: n.description?.value ?? null,
        disabled: prop(n, 'disabled') ?? false,
        expanded: prop(n, 'expanded'),
        invalid: prop(n, 'invalid'),
        required: prop(n, 'required'),
      })),
    // Native date and time inputs are exposed as a named group of spinbuttons by Chrome.
    labelled: live
      .filter((n) => !['StaticText', 'LabelText', 'InlineTextBox'].includes(role(n)))
      .filter((n) => ['Ngày chụp', 'Giờ bắt đầu'].includes(nameOf(n)))
      .map((n) => `${role(n)}:${nameOf(n)}`),
    options: roles('option').map((n) => ({ name: nameOf(n), selected: prop(n, 'selected') })),
    unnamed: live.filter((n) => NAMED.includes(role(n)) && !nameOf(n)).map(role),
    createBooking: create
      ? {
          disabled: prop(create, 'disabled') ?? false,
          description: create.description?.value ?? null,
        }
      : null,
    log: log ? { name: nameOf(log), focusable: prop(log, 'focusable') ?? false } : null,
    logText: log ? textUnder(log) : '',
    statuses: [...roles('status'), ...roles('alert')].map((n) => `${role(n)}: ${textUnder(n)}`),
    pressed: roles('button')
      .filter((n) => prop(n, 'pressed') !== undefined)
      .map((n) => `${nameOf(n)}=${prop(n, 'pressed')}`),
    // The header's "Menu" disclosure (a <summary>), which holds the main navigation below 80rem.
    menus: live
      .filter((n) => nameOf(n) === 'Menu' && !['StaticText', 'LabelText'].includes(role(n)))
      .map((n) => `${role(n)}:expanded=${prop(n, 'expanded')}`),
    expandedButtons: live
      .filter((n) => ['button', 'DisclosureTriangle'].includes(role(n)))
      .filter((n) => prop(n, 'expanded') !== undefined)
      .map((n) => `${nameOf(n)}=${prop(n, 'expanded')}`),
  };
  save(`ax/${name}.json`, summary);
  return summary;
}

// Checks every view of one state, for one browser profile and one width. At a narrow layout the
// three A1 tabs are opened one by one (each is a different document for Nu and the AX tree).
async function inspect(page, state, width, expect, { html: keepHtml }) {
  await page.open(width);
  const tag = `${state}-${page.label}-${width}`;
  const narrow = await page.eval(NARROW);
  const views = narrow ? ['chat', 'schedule', 'booking'] : ['wide'];
  const ov = await page.eval(OVERFLOW);
  check(`layout ${tag}: no horizontal scroll`, ov.over <= 0, JSON.stringify(ov));
  for (const view of views) {
    if (view !== 'wide') {
      const label = { chat: 'Chat', schedule: 'Lịch', booking: 'Booking' }[view];
      await page.eval(
        `[...document.querySelectorAll('.a1-tabs button')].find(b => b.textContent.trim() === ${JSON.stringify(label)}).click()`,
      );
      await sleep(150);
    }
    const name = `${tag}-${view}`;
    if (keepHtml) await saveHtml(page, name);
    await page.shot(`shots/${name}`);
    const ax = await axSummary(page, name);
    const levels = ax.headings.map((h) => h.level);
    const skips = levels.filter((l, i) => i > 0 && l > levels[i - 1] + 1);
    check(
      `AX ${name}: banner, main, contentinfo, and the header's main navigation or its Menu disclosure`,
      ax.landmarks.banner.length >= 1 &&
        ax.landmarks.main.length === 1 &&
        ax.landmarks.contentinfo.length >= 1 &&
        (ax.landmarks.navigation.includes('Điều hướng chính') || ax.menus.length >= 1),
      JSON.stringify({ ...ax.landmarks, menus: ax.menus }),
    );
    check(
      `AX ${name}: one h1 "Hội thoại & xếp lịch", no skipped level`,
      levels.filter((l) => l === 1).length === 1 &&
        ax.headings.find((h) => h.level === 1)?.name === 'Hội thoại & xếp lịch' &&
        skips.length === 0,
      JSON.stringify(ax.headings),
    );
    check(
      `AX ${name}: every button, link, option and field has a name`,
      ax.unnamed.length === 0,
      ax.unnamed.join(', '),
    );
    if (view === 'wide' || view === 'chat') {
      check(
        `AX ${name}: the chat log is a focusable log named "Nội dung hội thoại"`,
        ax.log?.name === 'Nội dung hội thoại' && ax.log.focusable === true,
        JSON.stringify(ax.log),
      );
      const missing = expect.history.filter((t) => !ax.logText.includes(t));
      check(
        `AX ${name}: the history says in words: ${expect.history.join(' / ')}`,
        missing.length === 0,
        missing.length ? `missing ${missing.join(', ')}` : '',
      );
    }
    if (view === 'wide' || view === 'booking') {
      if (expect.booked) {
        check(
          `AX ${name}: no Tạo booking; the booking code ${expect.booked} is a status`,
          ax.createBooking === null &&
            ax.statuses.some((s) => s.startsWith('status:') && s.includes(expect.booked)),
          JSON.stringify(ax.statuses),
        );
      } else {
        check(
          `AX ${name}: Tạo booking ${expect.reason ? `disabled, described "${expect.reason}"` : 'enabled'}`,
          ax.createBooking &&
            (expect.reason
              ? ax.createBooking.disabled === true && ax.createBooking.description === expect.reason
              : ax.createBooking.disabled === false),
          JSON.stringify(ax.createBooking),
        );
      }
      if (expect.assign) {
        const names = ax.fields.filter((f) => f.role === 'combobox').map((f) => f.name);
        check(
          `AX ${name}: the assignment comboboxes are named ${expect.assign.join(', ')}`,
          expect.assign.every((n) => names.includes(n)),
          names.join(', '),
        );
      }
    }
    if ((view === 'wide' || view === 'schedule') && expect.planner) {
      const combo = ax.fields.filter((f) => f.role === 'combobox').map((f) => f.name);
      check(
        `AX ${name}: the proposal form's package combobox and day/time fields have names`,
        combo.includes('Gói chụp') &&
          ax.labelled.some((f) => f.endsWith(':Ngày chụp')) &&
          ax.labelled.some((f) => f.endsWith(':Giờ bắt đầu')),
        JSON.stringify({ combo, labelled: ax.labelled }),
      );
    }
    if (view === 'booking' || view === 'wide') {
      // The reason must be readable at this text size: on screen and not cut.
      const reason = await page.eval(`(() => {
        const p = document.getElementById('a1-booking-reason');
        if (!p || !p.getClientRects().length) return null;
        const r = p.getBoundingClientRect();
        return { right: Math.round(r.right), cw: document.documentElement.clientWidth, clipped: p.scrollWidth > p.clientWidth + 1 };
      })()`);
      if (expect.reason)
        check(
          `layout ${name}: the Tạo booking reason is on screen and not cut`,
          reason && reason.right <= reason.cw && !reason.clipped,
          JSON.stringify(reason),
        );
    }
  }
}

async function inspectState(pages, state, expect) {
  for (const page of pages)
    for (const width of [360, 768, 1280])
      await inspect(page, state, width, expect, { html: page.label === 'default' });
}

// ---------- keyboard ----------
// Presses Tab (or Shift+Tab) until `until` (an expression on document.activeElement, `e`) is
// true, recording every stop. Fails when not reached within `limit` presses.
async function tabTo(page, name, until, { limit = 80, shift = false, fromTop = false } = {}) {
  if (fromTop)
    await page.eval(
      `(document.activeElement?.blur?.(), window.scrollTo(0, 0), document.body.focus(), true)`,
    );
  const stops = [];
  for (let i = 0; i < limit; i++) {
    await page.key('Tab', { shift });
    const f = await page.eval(FOCUS);
    stops.push(f);
    if (f && (await page.eval(`(() => { const e = document.activeElement; return ${until}; })()`)))
      return { stops, reached: true, focus: f };
  }
  return { stops, reached: false, focus: null };
}
const same = (a, b) => Boolean(a && b && a.tag === b.tag && a.id === b.id && a.name === b.name);
function stopsOk(stops) {
  const real = stops.filter(Boolean);
  return real.filter((f) => !f.inView || f.coveredBy || f.headerOverlap);
}
const isId = (id) => `e.id === ${JSON.stringify(id)}`;
const isText = (text) => `e.innerText?.trim() === ${JSON.stringify(text)}`;
const comboState = (id) => `(() => {
  const b = document.getElementById(${JSON.stringify(id)});
  const list = document.getElementById(b.getAttribute('aria-controls') || '');
  const active = b.getAttribute('aria-activedescendant');
  return { expanded: b.getAttribute('aria-expanded'), list: Boolean(list), focused: document.activeElement === b,
    value: b.innerText.trim(), active: active ? document.getElementById(active)?.innerText.trim() : null };
})()`;

// Opens, moves, closes and chooses in one studio combobox, keys only. Returns the log of states.
async function comboboxKeys(page, name, id, choose) {
  const states = { start: await page.eval(comboState(id)) };
  await page.key('Enter');
  states.enter = await page.eval(comboState(id));
  await saveHtml(page, `${name}-listbox-open`);
  const ax = await axSummary(page, `${name}-listbox-open`);
  states.options = ax.options.map((o) => o.name);
  await page.key('ArrowDown');
  states.arrowDown = await page.eval(comboState(id));
  await page.key('Escape');
  states.escape = await page.eval(comboState(id));
  await page.key(' ');
  states.space = await page.eval(comboState(id));
  await page.key('Escape');
  states.escape2 = await page.eval(comboState(id));
  check(
    `keyboard ${name}: Enter opens the listbox, ArrowDown moves the active option, Escape closes it with the value and focus kept`,
    states.enter.expanded === 'true' &&
      states.enter.list &&
      states.arrowDown.active &&
      states.arrowDown.active !== states.enter.active &&
      states.escape.expanded === 'false' &&
      !states.escape.list &&
      states.escape.focused &&
      states.escape.value === states.start.value,
    JSON.stringify({ enter: states.enter, arrowDown: states.arrowDown, escape: states.escape }),
  );
  check(
    `keyboard ${name}: Space opens the listbox and it stays open`,
    states.space.expanded === 'true' && states.space.list,
    JSON.stringify(states.space),
  );
  check(
    `AX ${name}: the open listbox has named options`,
    states.options.length > 0 && states.options.every(Boolean),
    states.options.join(', '),
  );
  if (choose) {
    await page.key('Enter');
    let guard = 0;
    while ((await page.eval(comboState(id))).active !== choose && guard++ < 15)
      await page.key('ArrowDown');
    states.beforeChoose = await page.eval(comboState(id));
    await page.key('Enter');
    states.chosen = await page.eval(comboState(id));
    check(
      `keyboard ${name}: ArrowDown to "${choose}" and Enter chooses it, closes the list and keeps focus on the combobox`,
      states.chosen.value.includes(choose) &&
        states.chosen.expanded === 'false' &&
        states.chosen.focused,
      JSON.stringify(states.chosen),
    );
  }
  save(`keyboard/${name}-combobox.json`, states);
  return states;
}

async function runKeyboardInvalidated(page) {
  // Desktop, 1280 px, default text: from the top of the page to the package combobox.
  await page.open(1280);
  const walk = await tabTo(page, 'invalidated-1280', isId('a1-offer-package'), { fromTop: true });
  save('keyboard/invalidated-default-1280-tab-to-package.json', walk.stops);
  const bad = stopsOk(walk.stops);
  check(
    `keyboard invalidated-default-1280: Tab reaches the package combobox (${walk.stops.length} stops), every stop on screen and not covered`,
    walk.reached && bad.length === 0,
    JSON.stringify(bad.slice(0, 3)),
  );
  const back = await tabTo(page, 'back', 'true', { limit: 1, shift: true });
  const fwd = await tabTo(page, 'fwd', isId('a1-offer-package'), { limit: 1 });
  check(
    'keyboard invalidated-default-1280: Shift+Tab leaves the combobox to the previous stop, Tab returns',
    back.stops[0]?.id !== 'a1-offer-package' &&
      same(back.stops[0], walk.stops.at(-2)) &&
      fwd.reached,
    JSON.stringify({ back: back.stops[0], expected: walk.stops.at(-2) }),
  );
  await page.shot('keyboard/package-focused-1280');
  observe('focus ring of the package combobox (computed style only)', walk.focus);
  await comboboxKeys(page, 'package-1280', 'a1-offer-package', 'Gói Tốt nghiệp Premium');
  // Tab while open closes the list and moves on.
  await page.key('Enter');
  const openBefore = await page.eval(comboState('a1-offer-package'));
  await page.key('Tab');
  const after = await page.eval(
    `({ closed: document.getElementById('a1-offer-package').getAttribute('aria-expanded'), now: document.activeElement.id || document.activeElement.innerText?.trim().slice(0, 30) })`,
  );
  check(
    'keyboard package-1280: Tab with the list open closes it and moves focus on',
    openBefore.expanded === 'true' && after.closed === 'false' && after.now !== 'a1-offer-package',
    JSON.stringify(after),
  );
  // Check and send, keys only.
  const toCheck = await tabTo(page, 'check', isText('Kiểm tra lịch'), { limit: 25 });
  check(
    'keyboard invalidated-default-1280: Tab reaches Kiểm tra lịch, on screen and not covered',
    toCheck.reached && stopsOk(toCheck.stops).length === 0,
    JSON.stringify(stopsOk(toCheck.stops).slice(0, 3)),
  );
  await page.key('Enter');
  const free = await page.waitFor(
    `document.body.innerText.includes('Người và phòng đều trống ở giờ đã chọn.')`,
  );
  check('A1 check: Người và phòng đều trống ở giờ đã chọn.', free);
  const toSend = await tabTo(page, 'send', isText('Gửi đề xuất vào chat'), { limit: 25 });
  check(
    'keyboard invalidated-default-1280: Tab reaches Gửi đề xuất vào chat, on screen and not covered',
    toSend.reached && stopsOk(toSend.stops).length === 0,
    JSON.stringify(stopsOk(toSend.stops).slice(0, 3)),
  );
  await page.shot('keyboard/send-focused-1280');
  await page.key('Enter');
  const sent = await page.waitFor(
    `document.querySelector('[role=log]').innerText.includes('Đang chờ khách trả lời')`,
  );
  check('A1 send by keyboard: the new proposal is pending in the chat', sent);
  await sleep(300);
  const afterSend = await page.eval(FOCUS);
  observe('focus after sending the proposal (1280)', afterSend);
  check(
    'keyboard invalidated-default-1280: after Gửi đề xuất vào chat the focus stays on an element of the page (not lost to the document)',
    afterSend !== null,
    JSON.stringify(afterSend),
  );
}

async function runKeyboardNarrow(page, state) {
  // 360 px: header menu, inbox toggle, the A1 tabs, the package combobox (no state change).
  await page.open(360);
  const tag = `${state}-${page.label}-360`;
  const toMenu = await tabTo(
    page,
    tag,
    `e.tagName === 'SUMMARY' && e.getAttribute('aria-label') === 'Menu'`,
    {
      fromTop: true,
      limit: 20,
    },
  );
  await page.key('Enter');
  const menu = await page.eval(
    `({ open: document.querySelector('.studio-mobile-menu').open, focus: document.activeElement.getAttribute('aria-label') })`,
  );
  if (page.label === 'default') await saveHtml(page, `${tag}-header-menu-open`);
  await page.shot(`keyboard/${tag}-header-menu-open`);
  const openAx = await axSummary(page, `${tag}-header-menu-open`);
  check(
    `AX ${tag}: with the Menu open, its navigation landmark "Menu" and its links are in the tree`,
    openAx.landmarks.navigation.includes('Menu') && openAx.menus.some((m) => m.endsWith('=true')),
    JSON.stringify({ navigation: openAx.landmarks.navigation, menus: openAx.menus }),
  );
  await page.key('Escape');
  const menuClosed = await page.eval(
    `({ open: document.querySelector('.studio-mobile-menu').open, focus: document.activeElement.getAttribute('aria-label') })`,
  );
  check(
    `keyboard ${tag}: Enter opens the header Menu, Escape closes it with focus back on its summary`,
    toMenu.reached &&
      menu.open === true &&
      menuClosed.open === false &&
      menuClosed.focus === 'Menu',
    JSON.stringify({ menu, menuClosed }),
  );
  const toInbox = await tabTo(page, tag, `e.classList.contains('a1-toggle')`, { limit: 30 });
  await page.key('Enter');
  const inbox = await page.eval(
    `({ expanded: document.querySelector('.a1-toggle').getAttribute('aria-expanded'), visible: document.getElementById('a1-list').getClientRects().length > 0 })`,
  );
  if (page.label === 'default') await saveHtml(page, `${tag}-inbox-open`);
  await page.key('Enter');
  const inboxClosed = await page.eval(
    `document.querySelector('.a1-toggle').getAttribute('aria-expanded')`,
  );
  check(
    `keyboard ${tag}: Chọn hội thoại opens and closes the list with Enter (aria-expanded follows)`,
    toInbox.reached && inbox.expanded === 'true' && inbox.visible && inboxClosed === 'false',
    JSON.stringify({ reached: toInbox.reached, inbox, inboxClosed }),
  );
  const toTab = await tabTo(page, tag, `e.closest('.a1-tabs') && e.innerText.trim() === 'Lịch'`, {
    limit: 40,
  });
  await page.key('Enter');
  const pressed = await page.eval(
    `[...document.querySelectorAll('.a1-tabs button')].map(b => b.innerText.trim() + '=' + b.getAttribute('aria-pressed')).join(' ')`,
  );
  const toPkg = await tabTo(page, tag, isId('a1-offer-package'), { limit: 40 });
  const all = [...toMenu.stops, ...toInbox.stops, ...toTab.stops, ...toPkg.stops];
  save(`keyboard/${tag}-tab-stops.json`, all);
  const bad = stopsOk(all);
  check(
    `keyboard ${tag}: Tab reaches the Lịch tab and, after Enter on it, the package combobox; every stop on screen and not covered`,
    toTab.reached && pressed.includes('Lịch=true') && toPkg.reached && bad.length === 0,
    JSON.stringify({ pressed, bad: bad.slice(0, 3) }),
  );
  if (toPkg.reached) {
    await page.shot(`keyboard/${tag}-package-focused`);
    await comboboxKeys(page, `package-${tag}`, 'a1-offer-package', null);
  }
}

async function runKeyboardLog(page, state, width) {
  await page.open(width);
  const tag = `${state}-${page.label}-${width}`;
  if (await page.eval(NARROW))
    await page.eval(
      `[...document.querySelectorAll('.a1-tabs button')].find(b => b.textContent.trim() === 'Chat').click()`,
    );
  const walk = await tabTo(page, tag, `e.getAttribute('role') === 'log'`, { fromTop: true });
  const bad = stopsOk(walk.stops);
  await page.eval(`(document.querySelector('[role=log]').scrollTop = 0, true)`);
  const steps = [];
  for (let i = 0; i < 40; i++) {
    const s = await page.eval(
      `(() => { const l = document.querySelector('[role=log]'); return { top: Math.round(l.scrollTop), max: l.scrollHeight - l.clientHeight, view: l.clientHeight }; })()`,
    );
    steps.push(s);
    if (s.top >= s.max - 1) break;
    await page.key('PageDown');
    // Keyboard scrolling may animate: measure once the position stops moving.
    let prev = -1;
    for (let k = 0; k < 40; k++) {
      const now = await page.eval(`document.querySelector('[role=log]').scrollTop`);
      if (now === prev) break;
      prev = now;
      await sleep(50);
    }
  }
  const cards = await page.eval(
    `[...document.querySelectorAll('[role=log] .a1-proposal')].map(c => Math.round(c.getBoundingClientRect().height))`,
  );
  save(`keyboard/${tag}-log.json`, { stops: walk.stops, steps, cards });
  await page.shot(`keyboard/${tag}-log-end`);
  const last = steps.at(-1);
  const jumps = steps.slice(1).map((s, i) => s.top - steps[i].top);
  check(
    `keyboard ${tag}: Tab reaches the chat log (${walk.stops.length} stops, none covered), PageDown scrolls it to the end in steps no larger than its view`,
    walk.reached &&
      bad.length === 0 &&
      last.top >= last.max - 1 &&
      jumps.every((j) => j > 0 && j <= last.view),
    JSON.stringify({ reached: walk.reached, bad: bad.slice(0, 2), last, jumps, cards }),
  );
}

async function runKeyboardBooking(page) {
  await page.open(1280);
  const picks = {};
  let all = [];
  for (const [id, label] of [
    ['a1-makeup', 'Mai'],
    ['a1-shoot', 'Tuấn'],
    ['a1-edit', 'Tuấn'],
  ]) {
    const walk = await tabTo(page, id, isId(id), { fromTop: id === 'a1-makeup', limit: 80 });
    all = all.concat(walk.stops);
    if (!walk.reached) {
      check(`keyboard booking-1280: Tab reaches ${id}`, false);
      return;
    }
    await page.key('Enter');
    let guard = 0;
    while (!(await page.eval(comboState(id))).active?.startsWith(label) && guard++ < 10)
      await page.key('ArrowDown');
    await page.key('Enter');
    picks[id] = await page.eval(comboState(id));
  }
  check(
    'keyboard booking-1280: Mai, Tuấn and Tuấn chosen with keys; each list closed with focus back on its combobox',
    Object.values(picks).every((p) => p.expanded === 'false' && p.focused) &&
      picks['a1-makeup'].value.startsWith('Mai') &&
      picks['a1-shoot'].value.startsWith('Tuấn') &&
      picks['a1-edit'].value.startsWith('Tuấn'),
    JSON.stringify(picks),
  );
  const toCreate = await tabTo(page, 'create', isText('Tạo booking'), { limit: 10 });
  all = all.concat(toCreate.stops);
  save('keyboard/accepted-default-1280-tab-stops.json', all);
  check(
    'keyboard booking-1280: every stop on the way to Tạo booking on screen and not covered; Tạo booking enabled',
    toCreate.reached &&
      stopsOk(all).length === 0 &&
      (await page.eval(`!document.activeElement.disabled`)),
    JSON.stringify(stopsOk(all).slice(0, 3)),
  );
  await page.shot('keyboard/create-focused-1280');
  await page.key('Enter');
  const made = await page.waitFor(
    `document.querySelector('.a1-success')?.innerText.includes('GS-')`,
  );
  const code = await page.eval(`document.querySelector('.a1-success')?.innerText.trim()`);
  check('A1 create by keyboard: the booking code is shown', made, code);
  await sleep(300);
  const afterCreate = await page.eval(FOCUS);
  observe('focus after creating the booking (1280)', afterCreate);
  check(
    'keyboard booking-1280: after Tạo booking the focus stays on an element of the page (not lost to the document)',
    afterCreate !== null,
    JSON.stringify(afterCreate),
  );
  return code?.match(/GS-\d+/)?.[0];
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
    `Nu: ${RENDERED.length} rendered documents, 0 errors (${warnings.length} warnings)`,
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
    ['DevTools default', CDP],
    ['DevTools text-200', CDP + 1],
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
  const browsers = [new Browser('default', CDP, 0), new Browser('text-200', CDP + 1, 32)];
  const env = { node: process.version, build: args.build };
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
    SECRETS.push(thao, hoa);
    const before = await api('GET', `/api/admin/conversations/${CONV}`, thao);
    const fresh =
      before.status === 200 &&
      before.body.conversation.currentProposal?.status === 'accepted' &&
      !before.body.conversation.bookingCode;
    check(`setup: ${CONV} is accepted with no booking (fresh seed)`, fresh, before.status);
    if (!fresh) throw new Error('Run setup.mjs (fresh seed) and restart Express first');

    for (const b of browsers) await b.start();
    env.chrome = browsers[0].version;
    const [pa, pb] = await Promise.all(browsers.map((b) => b.newPage(thao)));

    // The text-size preference took effect (and only in its own profile).
    await pa.open(1280);
    await pb.open(1280);
    const fonts = {
      default: await pa.eval(`getComputedStyle(document.documentElement).fontSize`),
      text200: await pb.eval(`getComputedStyle(document.documentElement).fontSize`),
    };
    check(
      'text size: the text-200 profile has Chrome font size 32 px (default 16 px)',
      fonts.default === '16px' && fonts.text200 === '32px',
      JSON.stringify(fonts),
    );

    // 1. invalidated, through Hoa's customer endpoint.
    const sent = await api('POST', '/api/conversations/messages', hoa, {
      kind: 'bookingRequest',
      conversationId: CONV,
      text: 'Em muốn đổi sang 09:00 ngày 27/10.',
      request: {
        packageId: null,
        shootType: 'Tốt nghiệp cá nhân',
        preferredStart: '2026-10-27T09:00:00+07:00',
        extras: ['Trang điểm'],
      },
    });
    const reason = sent.body?.conversation?.currentProposal?.invalidationReason;
    check(
      'state invalidated: Hoa POST /api/conversations/messages answers 201 and the proposal is invalidated',
      sent.status === 201 &&
        sent.body.conversation.currentProposal?.status === 'invalidated' &&
        Boolean(reason),
      JSON.stringify({ status: sent.status, reason }),
    );
    await inspectState([pa, pb], 'invalidated', {
      history: ['Đề xuất đã vô hiệu', reason],
      reason,
      planner: true,
    });
    await runKeyboardNarrow(pa, 'invalidated');
    await runKeyboardNarrow(pb, 'invalidated');

    // 2. pending, sent by Thảo with keys on A1.
    await runKeyboardInvalidated(pa);
    const pend = await api('GET', `/api/admin/conversations/${CONV}`, thao);
    const proposalId = pend.body?.conversation?.currentProposal?.proposalId;
    check(
      'state pending: the API returns the new proposal as pending',
      pend.body?.conversation?.currentProposal?.status === 'pending',
      proposalId,
    );
    await inspectState([pa, pb], 'pending', {
      history: ['Đề xuất đã vô hiệu', 'Đang chờ khách trả lời'],
      reason: 'Khách chưa đồng ý giờ đề xuất.',
      planner: true,
    });
    await runKeyboardLog(pa, 'pending', 1280);
    await runKeyboardLog(pb, 'pending', 360);

    // 3. accepted, through Hoa's customer endpoint.
    const ans = await api('POST', `/api/conversations/${CONV}/proposal-answers`, hoa, {
      proposalId,
      decision: 'accepted',
    });
    check('state accepted: Hoa proposal-answers answers 201', ans.status === 201, ans.status);
    await inspectState([pa, pb], 'accepted', {
      history: ['Đề xuất đã vô hiệu', 'Khách đã đồng ý'],
      reason: '',
      assign: ['Trang điểm', 'Chụp ảnh', 'Chỉnh ảnh'],
    });

    // 4. booked, created by Thảo with keys on A1.
    const code = await runKeyboardBooking(pa);
    const after = await api('GET', `/api/admin/conversations/${CONV}`, thao);
    check(
      'state booked: the API returns the conversation with the new booking code',
      code && after.body?.conversation?.bookingCode === code,
      JSON.stringify({ shown: code, api: after.body?.conversation?.bookingCode }),
    );
    if (code)
      await inspectState([pa, pb], 'booked', {
        history: ['Đề xuất đã vô hiệu', 'Khách đã đồng ý'],
        booked: code,
      });
  } catch (err) {
    check('run completed', false, err.stack ?? err.message);
  } finally {
    check('no page exceptions', exceptions.length === 0, exceptions.join(' | '));
    check('no request to another host', foreign.length === 0, foreign.slice(0, 5).join(' '));
    for (const b of browsers) await b.stop();
    preview.kill();
  }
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
