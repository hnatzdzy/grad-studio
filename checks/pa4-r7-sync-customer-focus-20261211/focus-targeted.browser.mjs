/* global process, Buffer, console, fetch, WebSocket -- Node 22 globals; eslint.config.js gives Node globals only to root, mock and server files. */
// Targeted keyboard checks for the two customer focus fixes of
// docs/brief/entries/pa4/2026-12-11T12-31-hang-integrate-r7-sync-and-fix-customer-focus.md:
//   F-C  /chon-anh/GS-1020 (K11, F9): a photo's check box or zoom button under the sticky bar;
//   F-E  / (F1): the hero dots and the pause/play button outside the window at large text.
// The focus probe is NOT a copy: FOCUS_PROBE is read at run time, byte for byte, from
// checks/pa4-remaining-verification-20261211/shell-matrix.browser.mjs (its SHA-256 is written
// into results.json), so "entirely obscured", "outside sideways", "under the header" and "ring"
// mean exactly what they mean in the matrix. On top of that this harness is stricter where the
// brief asks for it:
//   - F9: the whole page is walked with Tab, then back with Shift+Tab (not 30 stops and one
//     Shift+Tab); a photo control must also lie wholly between the bottom of the sticky
//     header and the top of the sticking bar (geometry, not one hit-test point) and not overlap
//     the bar's box; the last tile is checked on its own. The bar is then
//     made taller (photos ticked past the package limit: the limit message and the save
//     button appear in it, local draft only, nothing is saved), and the focused check box must
//     still be fully shown, then Tab and Shift+Tab again. Navigation to /chat and /yeu-cau and
//     back checks that --cu-g-bar-room is removed from <html> outside F9 and that their
//     scroll-padding-top is unchanged.
//   - F1: each dot and the pause/play button: inside the window sideways, fully shown, a ring,
//     at least 44 x 44 CSS px, its name, one aria-current dot; the pause/play button while
//     focused does not overlap a dot; Enter toggles it and focus stays; no horizontal scroll.
// Zoom configurations are emulations (Emulation.setDeviceMetricsOverride), not Chrome's zoom.
//
//   node checks/pa4-r7-sync-customer-focus-20261211/focus-targeted.browser.mjs \
//     --build <abs vite build> --out <dir> [--port 5341] [--cdp-port 9481]
//
// Needs Express on :3001 on a fresh seed (checks/customer-po36-ui/setup.mjs). Node built-ins
// only. Sends no write except the sign-in form.
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve, dirname } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const args = Object.fromEntries(
  process.argv
    .slice(2)
    .reduce(
      (acc, a, i, all) => (a.startsWith('--') ? [...acc, [a.slice(2), all[i + 1]]] : acc),
      [],
    ),
);
const PORT = Number(args.port ?? 5341);
const CDP = Number(args['cdp-port'] ?? 9481);
const BASE = `http://127.0.0.1:${PORT}`;
const CLIENT = resolve(HERE, '../../client');
const OUT = resolve(args.out ?? join(HERE, 'targeted'));
const CHROME = [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/usr/bin/google-chrome',
].find((p) => existsSync(p));
if (!args.build || !existsSync(join(args.build, 'index.html'))) throw new Error('--build needed');

// The matrix's own probe, read from its file.
const MATRIX = resolve(HERE, '../pa4-remaining-verification-20261211/shell-matrix.browser.mjs');
const matrixText = readFileSync(MATRIX, 'utf8');
const probeMatch = matrixText.match(/const FOCUS_PROBE = `([\s\S]*?)`;\n/);
if (!probeMatch) throw new Error('FOCUS_PROBE not found in the matrix harness');
const FOCUS_PROBE = new Function(`return \`${probeMatch[1]}\`;`)();

const results = [];
const observations = [];
function check(name, ok, detail = '') {
  const text = typeof detail === 'string' ? detail : JSON.stringify(detail);
  results.push({ name, ok: !!ok, detail: text });
  console.info(`${ok ? 'PASS' : 'FAIL'} ${name}${text ? ' — ' + text : ''}`);
}

// ---------- CDP ----------
const KEYS = {
  Tab: [9, 'Tab'],
  Enter: [13, 'Enter', '\r'],
  Escape: [27, 'Escape'],
  Space: [32, ' ', ' '],
};
class Browser {
  constructor(label, port, fontPx) {
    Object.assign(this, { label, port, fontPx, seq: 0, waiting: new Map(), requests: [] });
  }
  async start() {
    this.profile = mkdtempSync(join(tmpdir(), `focus-targeted-${this.label}-`));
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
      } else if (msg.method === 'Network.requestWillBeSent') {
        const { url, method } = msg.params.request;
        if (url.startsWith(BASE + '/api/'))
          this.requests.push(`${method} ${url.slice(BASE.length)}`);
        else if (!url.startsWith(BASE) && !/^(data|blob):/.test(url))
          this.requests.push(`FOREIGN ${url}`);
      } else if (msg.method === 'Runtime.exceptionThrown') {
        this.requests.push(`EXCEPTION ${msg.params.exceptionDetails.exception?.description ?? ''}`);
      }
    };
  }
  rpc(method, params = {}, sessionId) {
    const id = ++this.seq;
    this.ws.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) }));
    return new Promise((res, rej) => this.waiting.set(id, { resolve: res, reject: rej, method }));
  }
  async newPage() {
    const { targetId } = await this.rpc('Target.createTarget', { url: 'about:blank' });
    const { sessionId } = await this.rpc('Target.attachToTarget', { targetId, flatten: true });
    const page = { send: (m, p) => this.rpc(m, p, sessionId), targetId };
    await page.send('Page.enable');
    await page.send('Runtime.enable');
    await page.send('Network.enable');
    return page;
  }
  async stop() {
    try {
      this.ws?.close();
    } catch {
      // closed
    }
    this.proc?.kill();
    await sleep(500);
    rmSync(this.profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  }
}
async function evaluate(page, expression) {
  const r = await page.send('Runtime.evaluate', {
    expression,
    awaitPromise: true,
    returnByValue: true,
  });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? 'eval');
  return r.result.value;
}
async function key(page, name, shift = false) {
  const [code, k, text] = KEYS[name];
  const base = { key: k, code: name === 'Space' ? 'Space' : k, windowsVirtualKeyCode: code };
  await page.send('Input.dispatchKeyEvent', {
    type: 'keyDown',
    ...base,
    modifiers: shift ? 8 : 0,
    ...(text ? { text } : {}),
  });
  await page.send('Input.dispatchKeyEvent', { type: 'keyUp', ...base, modifiers: shift ? 8 : 0 });
  await sleep(80);
}
async function setViewport(page, width, dpr = 1, height = 900) {
  await page.send('Emulation.setDeviceMetricsOverride', {
    width,
    height,
    deviceScaleFactor: dpr,
    mobile: false,
  });
}
async function open(page, path) {
  await page.send('Page.navigate', { url: BASE + path });
  await settle(page);
}
async function settle(page) {
  for (let i = 0; i < 60; i++) {
    await sleep(150);
    const ready = await evaluate(
      page,
      `document.readyState === 'complete' && !!document.querySelector('h1') && !document.querySelector('[aria-busy="true"]')`,
    ).catch(() => false);
    if (ready) break;
  }
  await sleep(400);
}
const href = (page) => evaluate(page, 'location.pathname + location.search');

async function formSignIn(page, email) {
  await open(page, '/dang-nhap');
  await evaluate(page, `(localStorage.removeItem('gradstudio.token'), true)`);
  await open(page, '/dang-nhap');
  await evaluate(page, `(document.getElementById('login-email').focus(), true)`);
  await page.send('Input.insertText', { text: email });
  await evaluate(page, `(document.getElementById('login-password').focus(), true)`);
  await page.send('Input.insertText', { text: 'demo1234' });
  await key(page, 'Enter');
  for (let i = 0; i < 40; i++) {
    await sleep(150);
    if (!(await href(page)).startsWith('/dang-nhap')) break;
  }
  await settle(page);
}

// Extra geometry for the focused element, next to the matrix probe.
const EXTRA_PROBE = `(() => {
  const el = document.activeElement;
  const r = el.getBoundingClientRect();
  const bar = document.querySelector('.cu-g-bar');
  const bs = bar ? getComputedStyle(bar) : null;
  const shown = bar && bar.offsetHeight > 0;
  const br = shown ? bar.getBoundingClientRect() : null;
  const sticking = !!shown && bs.position === 'sticky' && br.bottom >= innerHeight - 1 && br.top < innerHeight;
  const overBar = sticking && !bar.contains(el) && r.bottom > br.top + 0.5 && r.top < br.bottom;
  const header = document.querySelector('body > div header, header'); const hs = header ? getComputedStyle(header) : null;
  const hb = hs && (hs.position === 'sticky' || hs.position === 'fixed') ? header.getBoundingClientRect().bottom : 0;
  const floor = sticking && !bar.contains(el) ? br.top : innerHeight;
  const inside = r.top >= hb - 0.5 && r.bottom <= floor + 0.5 && r.left >= -0.5 && r.right <= innerWidth + 0.5;
  return {
    rect: [r.left, r.top, r.width, r.height].map((v) => Math.round(v)),
    inGrid: !!el.closest('.cu-g-grid, .cu-g-tile, [class*="cu-g-photo"]') || /cu-g-(check|zoom)/.test(el.className),
    barState: bar ? (shown ? bs.position : 'hidden') : 'none',
    barTop: br ? Math.round(br.top) : null,
    sticking, overBar, inside, headerBottom: Math.round(hb),
    scrollY: Math.round(scrollY),
  };
})()`;
const ROOT_PROBE = `(() => {
  const s = getComputedStyle(document.documentElement);
  const bar = document.querySelector('.cu-g-bar');
  return {
    path: location.pathname,
    barRoomInline: document.documentElement.style.getPropertyValue('--cu-g-bar-room') || null,
    scrollPaddingTop: s.scrollPaddingTop, scrollPaddingBottom: s.scrollPaddingBottom,
    barHeight: bar ? bar.offsetHeight : null,
    barPosition: bar ? getComputedStyle(bar).position : null,
    barStatic: bar ? bar.classList.contains('is-static') : null,
    rootFont: s.fontSize, innerHeight, innerWidth,
    overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
  };
})()`;

let shotN = 0;
async function shot(page, label) {
  const s = await page.send('Page.captureScreenshot', { format: 'png' });
  const file = `${String(++shotN).padStart(3, '0')}-${label.replace(/[^a-z0-9]+/gi, '-')}.png`;
  mkdirSync(join(OUT, 'shots'), { recursive: true });
  writeFileSync(join(OUT, 'shots', file), Buffer.from(s.data, 'base64'));
  return file;
}

// Judge one stop: the matrix predicates plus the stricter ones of this harness.
function judge(f, x, strict) {
  const bad = [];
  if (!f.ring) bad.push('no ring');
  const under = !f.inHeader && f.headerBottom && f.top < f.headerBottom - 1 && !f.offscreen;
  if (under && f.fitsBelowHeader) bad.push(`under header (top ${f.top} < ${f.headerBottom})`);
  if (f.outsideX && !f.offscreen) bad.push('outside the viewport sideways');
  if (f.visibleFraction === 0 && !f.offscreen && !f.outsideX)
    bad.push(`entirely obscured by ${f.coverBy}`);
  if (f.zeroSize) bad.push('zero size');
  if (strict && f.offscreen) bad.push('off screen after focus');
  if (strict && !f.offscreen && !x.inside)
    bad.push(
      `not wholly between the header (${x.headerBottom}) and the bar (${x.barTop ?? 'none'}): ${x.rect}`,
    );
  if (strict && x.overBar) bad.push(`overlaps the sticking bar (top ${x.barTop})`);
  return bad;
}

async function walk(page, label, { max = 260, strictGrid = true } = {}) {
  await evaluate(page, `(document.activeElement?.blur(), window.scrollTo(0, 0), true)`);
  await page.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 1, y: 1 });
  const stops = [];
  const fails = [];
  let shots = 0;
  const record = async (dir, f, x) => {
    const bad = judge(f, x, strictGrid && x.inGrid);
    if (bad.length) {
      const file = shots < 4 ? await shot(page, `${label}-${dir}-${f.name.slice(0, 18)}`) : null;
      shots++;
      fails.push({
        dir,
        name: f.name,
        cls: f.cls,
        bad,
        rect: x.rect,
        barTop: x.barTop,
        scrollY: x.scrollY,
        file,
      });
    }
  };
  for (let i = 0; i < max; i++) {
    await key(page, 'Tab');
    const f = await evaluate(page, FOCUS_PROBE);
    if (f.body) break;
    if (stops.length && f.key === stops[0].key) break;
    const x = await evaluate(page, EXTRA_PROBE);
    stops.push({ key: f.key, name: f.name, cls: f.cls, inGrid: x.inGrid });
    await record('Tab', f, x);
  }
  // Back with Shift+Tab from the last stop to the first.
  let backOk = 0;
  let backOrder = true;
  const last = stops.length - 1;
  // Put focus on the last stop again (the forward loop left it), where the page is now
  // scrolled, without scrolling: the Shift+Tab presses then do their own focus scrolling.
  await evaluate(
    page,
    `(() => { const all = document.querySelectorAll('*'); for (const n of all) if (n.__smk === ${stops[last]?.key ?? -1}) { n.focus({ preventScroll: true }); return true; } return false; })()`,
  );
  for (let i = last - 1; i >= 0; i--) {
    await key(page, 'Tab', true);
    const f = await evaluate(page, FOCUS_PROBE);
    if (f.body) {
      backOrder = false;
      break;
    }
    const x = await evaluate(page, EXTRA_PROBE);
    if (f.key !== stops[i].key) backOrder = false;
    await record('Shift+Tab', f, x);
    backOk++;
  }
  const gridStops = stops.filter((s) => s.inGrid).length;
  return { stops, fails, gridStops, backOk, backOrder };
}

async function f9(b, cfg) {
  const label = `f9-${cfg.id}`;
  const page = await b.newPage();
  await setViewport(page, cfg.width, cfg.dpr ?? 1, cfg.height ?? 900);
  await formSignIn(page, 'linh@gradstudio.test');
  await open(page, '/chon-anh/GS-1020');
  const root = await evaluate(page, ROOT_PROBE);
  observations.push({ config: cfg.id, page: 'F9 open', root });
  check(
    `${label}: page opens, no horizontal scroll`,
    root.path === '/chon-anh/GS-1020' && root.overflow <= 0,
    root,
  );

  const w = await walk(page, label);
  observations.push({
    config: cfg.id,
    page: 'F9 walk',
    stops: w.stops.length,
    gridStops: w.gridStops,
    fails: w.fails,
  });
  check(
    `${label}: Tab through the whole page (${w.stops.length} stops, ${w.gridStops} photo controls), each stop shown, photo controls fully shown and clear of the sticking bar`,
    w.stops.length > 0 && w.gridStops > 0 && w.fails.filter((x) => x.dir === 'Tab').length === 0,
    w.fails.filter((x) => x.dir === 'Tab').slice(0, 4),
  );
  check(
    `${label}: Shift+Tab back from the last stop to the first, same conditions`,
    w.backOrder &&
      w.backOk === w.stops.length - 1 &&
      w.fails.filter((x) => x.dir === 'Shift+Tab').length === 0,
    {
      back: w.backOk,
      order: w.backOrder,
      fails: w.fails.filter((x) => x.dir === 'Shift+Tab').slice(0, 4),
    },
  );

  // End of the grid: focus the last tile's two controls with Tab from the one before.
  const lastTile = await evaluate(
    page,
    `(() => { const c = [...document.querySelectorAll('.cu-g-check')]; const z = [...document.querySelectorAll('.cu-g-zoom')]; window.scrollTo(0, 0); (c.at(-2) ?? c.at(-1))?.focus({ preventScroll: true }); return { checks: c.length, zooms: z.length }; })()`,
  );
  const endStops = [];
  for (let i = 0; i < 4; i++) {
    await key(page, 'Tab');
    const f = await evaluate(page, FOCUS_PROBE);
    const x = await evaluate(page, EXTRA_PROBE);
    if (x.inGrid)
      endStops.push({ name: f.name, bad: judge(f, x, true), rect: x.rect, barTop: x.barTop });
  }
  const endFile = await shot(page, `${label}-end-of-grid`);
  check(
    `${label}: end of the grid, the last photo controls reached by Tab are fully shown`,
    endStops.length > 0 && endStops.every((s) => s.bad.length === 0),
    { ...lastTile, endStops, shot: endFile },
  );

  // A taller bar: tick photos with Space until the package limit is passed.
  if (root.barPosition === 'sticky' && !root.barStatic && root.barHeight > 0) {
    // Start on the first check box (scripted focus at the top of the page), then only keys.
    await evaluate(
      page,
      `(window.scrollTo(0, 0), document.querySelector('.cu-g-check').focus({ preventScroll: true }), true)`,
    );
    let grown = null;
    let ticks = 0;
    let before;
    for (let i = 0; i < 160; i++) {
      if (i > 0) await key(page, 'Tab');
      const f = await evaluate(page, FOCUS_PROBE);
      if (f.body) break;
      if (!/cu-g-check/.test(f.cls)) continue;
      const checked = await evaluate(page, `document.activeElement.checked`);
      if (checked) continue;
      before = (await evaluate(page, ROOT_PROBE)).barHeight;
      await key(page, 'Space');
      ticks++;
      await sleep(250);
      const r = await evaluate(page, ROOT_PROBE);
      const limitShown = await evaluate(
        page,
        `[...document.querySelectorAll('.cu-g-bar .cu-g-messages *')].some((n) => n.textContent.trim().length > 0)`,
      );
      if (limitShown) {
        const g = await evaluate(page, FOCUS_PROBE);
        const x = await evaluate(page, EXTRA_PROBE);
        grown = {
          barBefore: before,
          barAfter: r.barHeight,
          barRoom: r.barRoomInline,
          focused: g.name,
          bad: judge(g, x, true),
          rect: x.rect,
          barTop: x.barTop,
          shot: await shot(page, `${label}-bar-grown`),
        };
        break;
      }
    }
    const count = await evaluate(
      page,
      `document.querySelector('.cu-g-bar-count')?.textContent.trim() ?? null`,
    );
    observations.push({ config: cfg.id, page: 'F9 bar grown', ticks, count, grown });
    check(
      `${label}: after the limit message makes the bar taller, the focused check box is fully shown above it`,
      !!grown && grown.barAfter > grown.barBefore && grown.bad.length === 0,
      grown ?? { reached: false, ticks, count },
    );
    if (grown) {
      const rest = [];
      for (const shift of [false, false, true, true, true]) {
        await key(page, 'Tab', shift);
        const f = await evaluate(page, FOCUS_PROBE);
        const x = await evaluate(page, EXTRA_PROBE);
        rest.push({ shift, name: f.name, bad: judge(f, x, x.inGrid) });
      }
      check(
        `${label}: with the taller bar, Tab and Shift+Tab stops are still shown`,
        rest.every((s) => s.bad.length === 0),
        rest,
      );
    }
  } else {
    check(
      `${label}: the bar does not stick here (${root.barHeight ? root.barPosition : 'hidden'}${root.barStatic ? ', is-static' : ''}), so it covers nothing; --cu-g-bar-room is unset or 0px`,
      !root.barRoomInline || root.barRoomInline === '0px',
      root,
    );
  }
  await b.rpc('Target.closeTarget', { targetId: page.targetId }).catch(() => {});
}

// Navigation away from F9 and back (client side, through router links when present).
async function navCheck(b, cfg) {
  const label = `nav-${cfg.id}`;
  const page = await b.newPage();
  await setViewport(page, cfg.width, cfg.dpr ?? 1);
  await formSignIn(page, 'linh@gradstudio.test');
  // Baseline of the two pages opened directly.
  await open(page, '/chat');
  const chatDirect = await evaluate(page, ROOT_PROBE);
  await open(page, '/yeu-cau');
  const requestDirect = await evaluate(page, ROOT_PROBE);
  await open(page, '/chon-anh/GS-1020');
  const f9Open = await evaluate(page, ROOT_PROBE);
  const go = async (path) => {
    const how = await evaluate(
      page,
      `(() => { const a = [...document.querySelectorAll('a[href="${path}"]')][0]; if (a) { a.click(); return 'link'; } history.pushState({}, '', '${path}'); dispatchEvent(new PopStateEvent('popstate')); return 'popstate'; })()`,
    );
    await settle(page);
    return how;
  };
  const toChat = await go('/chat');
  const chatAfter = await evaluate(page, ROOT_PROBE);
  await evaluate(page, `(history.back(), true)`);
  await settle(page);
  const backF9 = await evaluate(page, ROOT_PROBE);
  const toRequest = await go('/yeu-cau');
  const requestAfter = await evaluate(page, ROOT_PROBE);
  observations.push({
    config: cfg.id,
    page: 'navigation',
    chatDirect,
    requestDirect,
    f9Open,
    toChat,
    chatAfter,
    backF9,
    toRequest,
    requestAfter,
  });
  check(
    `${label}: /chat after F9 (${toChat}): no --cu-g-bar-room, same scroll-padding as opened directly`,
    chatAfter.path === '/chat' &&
      !chatAfter.barRoomInline &&
      chatAfter.scrollPaddingTop === chatDirect.scrollPaddingTop &&
      chatAfter.scrollPaddingBottom === chatDirect.scrollPaddingBottom,
    {
      chatDirect: [chatDirect.scrollPaddingTop, chatDirect.scrollPaddingBottom],
      chatAfter: [
        chatAfter.scrollPaddingTop,
        chatAfter.scrollPaddingBottom,
        chatAfter.barRoomInline,
      ],
    },
  );
  check(
    `${label}: Back to F9 sets the bar room again to the bar's height when it sticks`,
    backF9.path === '/chon-anh/GS-1020' &&
      (backF9.barPosition === 'sticky' && !backF9.barStatic && backF9.barHeight > 0
        ? backF9.barRoomInline === `${backF9.barHeight}px`
        : !backF9.barRoomInline || backF9.barRoomInline === '0px'),
    backF9,
  );
  check(
    `${label}: /yeu-cau after F9 (${toRequest}): no --cu-g-bar-room, same scroll-padding as opened directly`,
    requestAfter.path === '/yeu-cau' &&
      !requestAfter.barRoomInline &&
      requestAfter.scrollPaddingTop === requestDirect.scrollPaddingTop &&
      requestAfter.scrollPaddingBottom === requestDirect.scrollPaddingBottom,
    {
      requestDirect: [requestDirect.scrollPaddingTop, requestDirect.scrollPaddingBottom],
      requestAfter: [
        requestAfter.scrollPaddingTop,
        requestAfter.scrollPaddingBottom,
        requestAfter.barRoomInline,
      ],
    },
  );
  await b.rpc('Target.closeTarget', { targetId: page.targetId }).catch(() => {});
}

const HERO_PROBE = `(() => {
  const el = document.activeElement;
  const r = el.getBoundingClientRect();
  const dots = [...document.querySelectorAll('.f1-hero-dot')].map((d) => { const q = d.getBoundingClientRect(); return { name: d.getAttribute('aria-label'), current: d.getAttribute('aria-current'), rect: [q.left, q.top, q.width, q.height].map(Math.round) }; });
  const play = document.querySelector('.f1-hero-play');
  const hit = (a, b) => a[0] < b[0] + b[2] && b[0] < a[0] + a[2] && a[1] < b[1] + b[3] && b[1] < a[1] + a[3];
  const box = [r.left, r.top, r.width, r.height];
  const text = document.querySelector('.f1-hero-text');
  const textBoxes = []; if (text) { const tw = document.createTreeWalker(text, NodeFilter.SHOW_TEXT); while (tw.nextNode()) { if (!tw.currentNode.textContent.trim()) continue; const rg = document.createRange(); rg.selectNodeContents(tw.currentNode); for (const q of rg.getClientRects()) textBoxes.push([q.left, q.top, q.width, q.height]); } }
  const group = document.querySelector('.f1-hero-dots').getBoundingClientRect();
  return {
    isDot: el.classList.contains('f1-hero-dot'), isPlay: el === play,
    name: el.getAttribute('aria-label') || el.textContent.trim(),
    rect: box.map(Math.round), w: r.width, h: r.height,
    insideX: r.left >= 0 && r.right <= innerWidth,
    overDot: el === play && dots.some((d) => hit(box, d.rect)),
    overText: textBoxes.some((t) => hit(box, t)),
    groupOverText: textBoxes.some((t) => hit([group.left, group.top, group.width, group.height], t)),
    currentCount: dots.filter((d) => d.current === 'true').length,
    dots, innerWidth,
    overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
  };
})()`;

async function f1(b, cfg) {
  const label = `f1-${cfg.id}`;
  const page = await b.newPage();
  await setViewport(page, cfg.width, cfg.dpr ?? 1);
  await open(page, '/');
  await evaluate(page, `(localStorage.removeItem('gradstudio.token'), true)`);
  await open(page, '/');
  await evaluate(page, `(document.activeElement?.blur(), window.scrollTo(0, 0), true)`);
  await page.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 1, y: 1 });
  const seen = [];
  for (let i = 0; i < 40 && seen.length < 6; i++) {
    await key(page, 'Tab');
    const h = await evaluate(page, HERO_PROBE);
    if (!h.isDot && !h.isPlay) {
      if (seen.length) break;
      continue;
    }
    const f = await evaluate(page, FOCUS_PROBE);
    const bad = judge(f, await evaluate(page, EXTRA_PROBE), true);
    if (!h.insideX) bad.push('not inside the window sideways');
    if (h.w < 44 || h.h < 44) bad.push(`target ${Math.round(h.w)}x${Math.round(h.h)}`);
    if (h.isPlay && h.overDot) bad.push('pause/play overlaps a dot');
    if (h.isDot && !/^Ảnh \d$/.test(h.name)) bad.push(`name "${h.name}"`);
    if (h.currentCount !== 1) bad.push(`${h.currentCount} dots with aria-current`);
    if (h.overflow > 0) bad.push(`horizontal scroll ${h.overflow}`);
    const file = await shot(page, `${label}-${h.isPlay ? 'play' : h.name}`);
    seen.push({
      name: h.name,
      rect: h.rect,
      bad,
      overText: h.overText,
      groupOverText: h.groupOverText,
      shot: file,
    });
  }
  observations.push({ config: cfg.id, page: 'F1 hero controls', seen });
  check(
    `${label}: pause/play and the dots get focus in order, each inside the window, fully shown, ring, >= 44 px, named, one current dot`,
    seen.length >= 6 && seen.every((s) => s.bad.length === 0),
    seen.map((s) => ({ name: s.name, rect: s.rect, bad: s.bad })),
  );
  check(
    `${label}: the dots group and focused controls do not cover the hero text`,
    seen.length > 0 && seen.every((s) => !s.overText && !s.groupOverText),
    seen.map((s) => ({ name: s.name, overText: s.overText, groupOverText: s.groupOverText })),
  );
  // Pause/play: Shift+Tab back to it, Enter toggles its label, focus stays on it.
  for (let i = 0; i < 5; i++) await key(page, 'Tab', true);
  const p0 = await evaluate(page, HERO_PROBE);
  await key(page, 'Enter');
  await sleep(200);
  const p1 = await evaluate(page, HERO_PROBE);
  await key(page, 'Enter');
  await sleep(200);
  const p2 = await evaluate(page, HERO_PROBE);
  check(
    `${label}: Enter on pause/play toggles its name and keeps focus, still inside the window and off the dots`,
    p0.isPlay &&
      p1.isPlay &&
      p2.isPlay &&
      p0.name !== p1.name &&
      p2.name === p0.name &&
      p1.insideX &&
      !p1.overDot,
    {
      p0: p0.name,
      p1: p1.name,
      p2: p2.name,
      rect: p1.rect,
      insideX: p1.insideX,
      overDot: p1.overDot,
    },
  );
  await b.rpc('Target.closeTarget', { targetId: page.targetId }).catch(() => {});
}

async function main() {
  rmSync(OUT, { recursive: true, force: true });
  mkdirSync(OUT, { recursive: true });
  const preview = spawn(
    process.execPath,
    [
      join(CLIENT, 'node_modules/vite/bin/vite.js'),
      'preview',
      '--outDir',
      args.build,
      '--port',
      String(PORT),
      '--strictPort',
      '--host',
      '127.0.0.1',
    ],
    { cwd: CLIENT, stdio: 'ignore' },
  );
  const b16 = new Browser('f16', CDP, 0);
  const b32 = new Browser('f32', CDP + 1, 32);
  const env = {
    node: process.version,
    build: args.build,
    indexSha256: createHash('sha256')
      .update(readFileSync(join(args.build, 'index.html')))
      .digest('hex'),
    matrixHarnessSha256: createHash('sha256').update(matrixText).digest('hex'),
    chrome: null,
  };
  try {
    for (let i = 0; i < 150; i++) {
      try {
        if ((await fetch(BASE)).ok) break;
      } catch {
        await sleep(100);
      }
    }
    await b16.start();
    await b32.start();
    env.chrome = b16.version;
    const F9 = [
      { id: 'w360', b: b16, width: 360 },
      { id: 'w768', b: b16, width: 768 },
      { id: 'w1280', b: b16, width: 1280 },
      { id: 'text200-w360', b: b32, width: 360 },
      { id: 'text200-w768', b: b32, width: 768 },
      { id: 'text200-w1280', b: b32, width: 1280 },
      { id: 'zoom200-1280', b: b16, width: 640, dpr: 2 },
      { id: 'zoom400-1280', b: b16, width: 320, dpr: 4 },
      { id: 'text200-w1280-h600', b: b32, width: 1280, height: 600 },
    ];
    for (const cfg of F9) await f9(cfg.b, cfg);
    for (const cfg of [
      { id: 'text200-w360', b: b32, width: 360 },
      { id: 'text200-w768', b: b32, width: 768 },
      { id: 'w768', b: b16, width: 768 },
    ])
      await navCheck(cfg.b, cfg);
    const F1 = [
      { id: 'w360', b: b16, width: 360 },
      { id: 'w768', b: b16, width: 768 },
      { id: 'w1280', b: b16, width: 1280 },
      { id: 'text200-w360', b: b32, width: 360 },
      { id: 'text200-w768', b: b32, width: 768 },
      { id: 'text200-w1280', b: b32, width: 1280 },
      { id: 'zoom200-1280', b: b16, width: 640, dpr: 2 },
      { id: 'zoom400-1280', b: b16, width: 320, dpr: 4 },
    ];
    for (const cfg of F1) await f1(cfg.b, cfg);
    const bad = [...b16.requests, ...b32.requests].filter((r) => /^(FOREIGN|EXCEPTION)/.test(r));
    check('no exception and no request outside the app', bad.length === 0, bad.slice(0, 5));
  } finally {
    await b16.stop();
    await b32.stop();
    preview.kill();
    const passed = results.filter((r) => r.ok).length;
    writeFileSync(
      join(OUT, 'results.json'),
      JSON.stringify(
        { environment: env, passed, total: results.length, results, observations },
        null,
        2,
      ) + '\n',
    );
    console.info(`${passed}/${results.length} passed`);
    if (passed !== results.length) process.exitCode = 1;
  }
}

main().catch((e) => {
  console.error(e);
  process.exitCode = 2;
});
