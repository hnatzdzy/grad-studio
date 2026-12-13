/* global process, Buffer, console, fetch, WebSocket -- Node 22 globals; eslint.config.js gives Node globals only to root, mock and server files. */
// Guard checks for the F9 focus handler of useBarSticks.js, added after the code review of
// docs/brief/entries/pa4/2026-12-11T13-43-hang-review-customer-focus-fix.md. The 86 checks of
// focus-targeted.browser.mjs are not changed; this script only adds checks.
//
// On /chon-anh/GS-1020 as Linh it moves keyboard focus with one Tab (or Shift+Tab) from a
// control whose next stop is placed by scrolling the page first, and records scrollY before and
// after the key, the stop's box, the bar's real state (display, position, offsetHeight, box) and
// --cu-g-bar-room:
//   - "visible": the next stop lies wholly between the sticky header and the bar's top (or the
//     window's bottom when the bar is hidden or static). Nothing should scroll. The browser does
//     not scroll a wholly visible control, so any change of scrollY is the page's handler.
//   - "under bar": the stop's top is 8 px above the sticking bar's top. It must end wholly
//     above the bar.
//   - "under header" (Shift+Tab): the stop's bottom is 8 px below the header's bottom, so the
//     header covers most of it. It must end wholly below the header.
//   - "mouse": a click on a wholly visible check box (not :focus-visible): nothing scrolls.
// Configurations: 1280 px at 16 px (bar hidden from 80rem), 768 px at 16 px and 768 px at 32 px
// (bar sticks), 360 px at 32 px (bar static); resize 768 -> 1280 -> 768 at 16 px and
// 360 -> 768 -> 360 at 32 px in the same page; then the route change to /chat.
//
//   node checks/pa4-r7-sync-customer-focus-20261211/review-20261211-1343/focus-guard.browser.mjs \
//     --build <abs vite build> --out <dir> [--port 5351] [--cdp-port 9491]
//
// Needs Express on :3001 on a fresh seed (checks/customer-po36-ui/setup.mjs). Node built-ins
// only. Sends no write except the sign-in form; ticks nothing.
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
const PORT = Number(args.port ?? 5351);
const CDP = Number(args['cdp-port'] ?? 9491);
const BASE = `http://127.0.0.1:${PORT}`;
const CLIENT = resolve(HERE, '../../../client');
const OUT = resolve(args.out ?? join(HERE, 'guard'));
const CHROME = [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/usr/bin/google-chrome',
].find((p) => existsSync(p));
if (!args.build || !existsSync(join(args.build, 'index.html'))) throw new Error('--build needed');

const results = [];
const observations = [];
function check(name, ok, detail = '') {
  const text = typeof detail === 'string' ? detail : JSON.stringify(detail);
  results.push({ name, ok: !!ok, detail: text });
  console.info(`${ok ? 'PASS' : 'FAIL'} ${name}${text ? ' — ' + text : ''}`);
}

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

let shotN = 0;
async function shot(page, label) {
  const s = await page.send('Page.captureScreenshot', { format: 'png' });
  const file = `${String(++shotN).padStart(3, '0')}-${label.replace(/[^a-z0-9]+/gi, '-')}.png`;
  mkdirSync(join(OUT, 'shots'), { recursive: true });
  writeFileSync(join(OUT, 'shots', file), Buffer.from(s.data, 'base64'));
  return file;
}

// Every call of Element.prototype.scrollIntoView made by the page (the F9 handler calls it), so
// a scroll without a call is the browser's own focus scrolling.
const SPY = `(() => { if (window.__siv) return true; window.__siv = []; const o = Element.prototype.scrollIntoView; Element.prototype.scrollIntoView = function (a) { window.__siv.push({ cls: String(this.className).slice(0, 30), arg: a, scrollY: Math.round(scrollY) }); return o.call(this, a); }; return true; })()`;

// The real state of the bar and the page, and the box of a given element.
const STATE = `(() => {
  const bar = document.querySelector('.cu-g-bar');
  const s = bar ? getComputedStyle(bar) : null;
  const b = bar ? bar.getBoundingClientRect() : null;
  const header = document.querySelector('header');
  const hs = header ? getComputedStyle(header) : null;
  const hb = hs && (hs.position === 'sticky' || hs.position === 'fixed') ? header.getBoundingClientRect().bottom : 0;
  const shown = !!bar && s.display !== 'none' && bar.offsetHeight > 0;
  const sticking = shown && s.position === 'sticky' && b.bottom >= innerHeight - 1 && b.top < innerHeight;
  return {
    path: location.pathname, innerWidth, innerHeight, scrollY: Math.round(scrollY),
    bar: bar ? { display: s.display, position: s.position, isStatic: bar.classList.contains('is-static'), offsetHeight: bar.offsetHeight, top: Math.round(b.top), bottom: Math.round(b.bottom), shown, sticking } : null,
    room: document.documentElement.style.getPropertyValue('--cu-g-bar-room') || null,
    headerRoom: document.documentElement.style.getPropertyValue('--cu-g-header-room') || null,
    paddingTop: getComputedStyle(document.documentElement).scrollPaddingTop,
    paddingBottom: getComputedStyle(document.documentElement).scrollPaddingBottom,
    headerBottom: Math.round(hb),
  };
})()`;
const boxOf = (sel) =>
  `(() => { const el = ${sel}; if (!el) return null; const r = el.getBoundingClientRect(); return { top: r.top, bottom: r.bottom, left: r.left, right: r.right, name: el.getAttribute('aria-label') || el.closest('label')?.textContent.trim().slice(0, 30) || el.className }; })()`;
const nth = (cls, i) => `document.querySelectorAll('.${cls}')[${i}]`;

// Scroll so that the element's box has the given top (viewport px), without focus.
async function placeTop(page, sel, top) {
  await evaluate(
    page,
    `(() => { const el = ${sel}; const r = el.getBoundingClientRect(); window.scrollTo(0, scrollY + r.top - (${top})); return true; })()`,
  );
  await sleep(120);
}
// Focus `from` without scrolling, then one key; returns the state and box around the key.
async function step(page, from, to, shift) {
  const placed = await evaluate(page, STATE);
  await evaluate(page, `(${from}.focus({ preventScroll: true }), window.__siv.length = 0, true)`);
  await sleep(80);
  const before = await evaluate(page, STATE);
  const boxBefore = await evaluate(page, boxOf(to));
  await key(page, 'Tab', shift);
  await sleep(200);
  const after = await evaluate(page, STATE);
  const boxAfter = await evaluate(page, boxOf(to));
  const onTarget = await evaluate(page, `document.activeElement === ${to}`);
  const fv = await evaluate(page, `document.activeElement.matches(':focus-visible')`);
  const calls = await evaluate(page, `window.__siv.slice()`);
  return {
    placed,
    before,
    after,
    boxBefore,
    boxAfter,
    onTarget,
    focusVisible: fv,
    scrollIntoViewCalls: calls,
  };
}
const floorOf = (st) => (st.bar?.sticking ? st.bar.top : st.innerHeight);
const wholly = (box, st) =>
  box.top >= st.headerBottom - 0.5 &&
  box.bottom <= floorOf(st) + 0.5 &&
  box.left >= -0.5 &&
  box.right <= st.innerWidth + 0.5;

// One configuration: the visible, under-bar, under-header and mouse cases.
async function cases(page, label, shotLabel, expect) {
  const st = await evaluate(page, STATE);
  observations.push({ label, state: st });
  // Photo 6 (index 5): the zoom button is the stop after its check box.
  const k = 8;
  const box1 = nth('cu-g-check', k);
  const zoom = nth('cu-g-zoom', k);
  // visible: put the zoom button in the middle of the band between the header and the floor.
  const z = await evaluate(page, boxOf(zoom));
  const mid = (st.headerBottom + floorOf(st)) / 2 - (z.bottom - z.top) / 2;
  await placeTop(page, box1, mid - (z.top - (await evaluate(page, boxOf(box1))).top));
  const v = await step(page, box1, zoom, false);
  const vOk =
    v.onTarget &&
    wholly(v.boxBefore, v.before) &&
    v.after.scrollY === v.before.scrollY &&
    wholly(v.boxAfter, v.after);
  observations.push({ label, case: 'visible Tab', ...v });
  check(`${label}: Tab to a wholly visible zoom button does not scroll the page`, vOk, {
    scrollY: [v.before.scrollY, v.after.scrollY],
    box: [Math.round(v.boxBefore.top), Math.round(v.boxAfter.top)],
    bar: v.after.bar,
    room: v.after.room,
  });
  // visible, Shift+Tab back to its check box (also wholly visible).
  const vb = await step(page, zoom, box1, true);
  observations.push({ label, case: 'visible Shift+Tab', ...vb });
  check(
    `${label}: Shift+Tab to a wholly visible check box does not scroll the page`,
    vb.onTarget && wholly(vb.boxBefore, vb.before) && vb.after.scrollY === vb.before.scrollY,
    {
      scrollY: [vb.before.scrollY, vb.after.scrollY],
      box: [Math.round(vb.boxBefore.top), Math.round(vb.boxAfter.top)],
    },
  );
  // under bar, where the bar is expected to stick (fails if it does not): the zoom button's
  // top 8 px above the bar.
  if (expect === 'sticking') {
    if (!st.bar?.sticking) {
      check(
        `${label}: Tab to a zoom button under the sticking bar brings it wholly above the bar`,
        false,
        { bar: st.bar },
      );
    } else {
      const cz = await evaluate(page, boxOf(box1));
      const zz = await evaluate(page, boxOf(zoom));
      await placeTop(page, box1, st.bar.top - 8 - (zz.top - cz.top));
      const u = await step(page, box1, zoom, false);
      observations.push({ label, case: 'under bar Tab', ...u });
      check(
        `${label}: Tab to a zoom button under the sticking bar brings it wholly above the bar`,
        u.onTarget && !wholly(u.boxBefore, u.before) && wholly(u.boxAfter, u.after),
        {
          before: [Math.round(u.boxBefore.top), Math.round(u.boxBefore.bottom)],
          after: [Math.round(u.boxAfter.top), Math.round(u.boxAfter.bottom)],
          barTop: u.after.bar.top,
        },
      );
    }
  }
  // under header (Shift+Tab): the check box's bottom 8 px below the header's bottom.
  if (st.headerBottom > 0) {
    const cz = await evaluate(page, boxOf(box1));
    await placeTop(page, box1, st.headerBottom + 8 - (cz.bottom - cz.top));
    const h = await step(page, zoom, box1, true);
    observations.push({ label, case: 'under header Shift+Tab', ...h });
    check(
      `${label}: Shift+Tab to a check box under the sticky header brings it wholly below the header`,
      h.onTarget && !wholly(h.boxBefore, h.before) && wholly(h.boxAfter, h.after),
      {
        before: [Math.round(h.boxBefore.top), Math.round(h.boxBefore.bottom)],
        after: [Math.round(h.boxAfter.top), Math.round(h.boxAfter.bottom)],
        headerBottom: h.after.headerBottom,
      },
    );
  }
  // mouse: click a wholly visible check box (photo 7), nothing scrolls; then untick it.
  const c7 = nth('cu-g-check', 9);
  const b7 = await evaluate(page, boxOf(c7));
  await placeTop(page, c7, (st.headerBottom + floorOf(st)) / 2 - (b7.bottom - b7.top) / 2);
  const m0 = await evaluate(page, STATE);
  const p = await evaluate(page, boxOf(c7));
  const x = (p.left + p.right) / 2;
  const y = (p.top + p.bottom) / 2;
  for (const type of ['mousePressed', 'mouseReleased'])
    await page.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 });
  await sleep(250);
  const m1 = await evaluate(page, STATE);
  const mFocus = await evaluate(
    page,
    `[document.activeElement === ${c7}, document.activeElement.matches(':focus-visible'), ${c7}.checked]`,
  );
  observations.push({ label, case: 'mouse click', before: m0, after: m1, focus: mFocus });
  check(
    `${label}: a mouse click on a wholly visible check box does not scroll the page`,
    m1.scrollY === m0.scrollY,
    { scrollY: [m0.scrollY, m1.scrollY], focusedChecked: mFocus },
  );
  if (mFocus[2]) {
    for (const type of ['mousePressed', 'mouseReleased'])
      await page.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 });
    await sleep(200);
  }
  if (shotLabel) await shot(page, shotLabel);
}

// F1 home hero: the geometry of the hero, its text, the dots and the focused pause/play button
// (document coordinates), so two builds can be compared in the configurations that were already
// right, and a check that nothing overlaps or leaves the window.
const HERO_GEO = `(() => {
  const y = scrollY;
  const rect = (el) => { const r = el.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top + y), Math.round(r.width), Math.round(r.height)]; };
  const hero = document.querySelector('.f1-hero');
  const text = document.querySelector('.f1-hero-text');
  const glyphs = [];
  const tw = document.createTreeWalker(text, NodeFilter.SHOW_TEXT);
  while (tw.nextNode()) { if (!tw.currentNode.textContent.trim()) continue; const rg = document.createRange(); rg.selectNodeContents(tw.currentNode); for (const q of rg.getClientRects()) glyphs.push([q.left, q.top + y, q.width, q.height]); }
  const play = document.querySelector('.f1-hero-play');
  const dots = [...document.querySelectorAll('.f1-hero-dot')].map(rect);
  const hit = (a, b) => a[0] < b[0] + b[2] && b[0] < a[0] + a[2] && a[1] < b[1] + b[3] && b[1] < a[1] + a[3];
  const p = document.activeElement === play ? rect(play) : null;
  return {
    hero: rect(hero), content: rect(document.querySelector('.f1-hero-content')), text: rect(text),
    lastTextBottom: Math.round(Math.max(...glyphs.map((g) => g[1] + g[3]))),
    dots, group: rect(document.querySelector('.f1-hero-dots')), play: p,
    playOverText: !!p && glyphs.some((g) => hit(p, g)),
    playOverDot: !!p && dots.some((d) => hit(p, d)),
    dotsInside: dots.every((d) => d[0] >= 0 && d[0] + d[2] <= innerWidth),
    playInside: !p || (p[0] >= 0 && p[0] + p[2] <= innerWidth),
    groupOverText: glyphs.some((g) => hit(rect(document.querySelector('.f1-hero-dots')), g)),
    overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
  };
})()`;

async function f1geo(b, cfg) {
  const page = await b.newPage();
  await setViewport(page, cfg.width, cfg.dpr ?? 1);
  await open(page, '/');
  await evaluate(page, `(localStorage.removeItem('gradstudio.token'), true)`);
  await open(page, '/');
  await evaluate(page, `(document.activeElement?.blur(), window.scrollTo(0, 0), true)`);
  const rest = await evaluate(page, HERO_GEO);
  let focused = null;
  for (let i = 0; i < 40; i++) {
    await key(page, 'Tab');
    if (await evaluate(page, `document.activeElement.classList.contains('f1-hero-play')`)) {
      focused = await evaluate(page, HERO_GEO);
      break;
    }
  }
  observations.push({ f1: cfg.id, rest, focused });
  check(
    `F1 ${cfg.id}: the dots and the focused pause/play stay inside the window, over no hero text and no dot, no horizontal scroll`,
    !!focused &&
      rest.dotsInside &&
      focused.playInside &&
      !focused.playOverText &&
      !focused.playOverDot &&
      !rest.groupOverText &&
      rest.overflow <= 0,
    {
      dots: rest.dots.map((d) => d.slice(0, 2)),
      play: focused?.play,
      playOverText: focused?.playOverText,
      groupOverText: rest.groupOverText,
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
  const b16 = new Browser('g16', CDP, 0);
  const b32 = new Browser('g32', CDP + 1, 32);
  const env = {
    node: process.version,
    build: args.build,
    indexSha256: createHash('sha256')
      .update(readFileSync(join(args.build, 'index.html')))
      .digest('hex'),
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
    const STATIC = [
      { id: 'w1280-h600', b: b16, width: 1280, height: 600, expect: 'hidden' },
      { id: 'w768', b: b16, width: 768, expect: 'sticking' },
      { id: 'text200-w768', b: b32, width: 768, expect: 'sticking' },
      { id: 'text200-w360', b: b32, width: 360, expect: 'static' },
    ];
    for (const cfg of STATIC) {
      const page = await cfg.b.newPage();
      await setViewport(page, cfg.width, 1, cfg.height ?? 900);
      await formSignIn(page, 'linh@gradstudio.test');
      await open(page, '/chon-anh/GS-1020');
      await evaluate(page, SPY);
      const st = await evaluate(page, STATE);
      const kind = !st.bar?.shown ? 'hidden' : st.bar.sticking ? 'sticking' : 'static';
      check(`${cfg.id}: the bar is ${cfg.expect} here`, kind === cfg.expect, st.bar);
      await cases(page, cfg.id, `${cfg.id}-cases`, cfg.expect);
      await cfg.b.rpc('Target.closeTarget', { targetId: page.targetId }).catch(() => {});
    }
    // Resize transitions in one page.
    for (const t of [
      {
        id: 'resize-16',
        b: b16,
        height: 600,
        widths: [768, 1280, 768],
        expect: ['sticking', 'hidden', 'sticking'],
      },
      {
        id: 'resize-32',
        b: b32,
        widths: [360, 768, 360],
        expect: ['static', 'sticking', 'static'],
      },
    ]) {
      const page = await t.b.newPage();
      await setViewport(page, t.widths[0], 1, t.height ?? 900);
      await formSignIn(page, 'linh@gradstudio.test');
      await open(page, '/chon-anh/GS-1020');
      await evaluate(page, SPY);
      for (let i = 0; i < t.widths.length; i++) {
        if (i > 0) {
          await setViewport(page, t.widths[i], 1, t.height ?? 900);
          await sleep(500);
        }
        const st = await evaluate(page, STATE);
        const kind = !st.bar?.shown ? 'hidden' : st.bar.sticking ? 'sticking' : 'static';
        const label = `${t.id} step ${i + 1} (${t.widths[i]} px)`;
        const roomOk =
          kind === 'sticking'
            ? st.room === `${st.bar.offsetHeight}px`
            : !st.room || st.room === '0px';
        const headerOk = Math.abs(parseFloat(st.headerRoom) - st.headerBottom) <= 1;
        check(
          `${label}: the bar is ${t.expect[i]}; --cu-g-bar-room is ${t.expect[i] === 'sticking' ? "the bar's height" : 'unset or 0px'}; --cu-g-header-room is the header's height`,
          kind === t.expect[i] && roomOk && headerOk,
          {
            kind,
            room: st.room,
            headerRoom: st.headerRoom,
            headerBottom: st.headerBottom,
            bar: st.bar,
          },
        );
        await cases(page, label, null, t.expect[i]);
      }
      await t.b.rpc('Target.closeTarget', { targetId: page.targetId }).catch(() => {});
    }
    // Route change: F9 -> /chat through its header link; the property is gone.
    const page = await b16.newPage();
    await setViewport(page, 768);
    await formSignIn(page, 'linh@gradstudio.test');
    await open(page, '/chat');
    const chatDirect = await evaluate(page, STATE);
    await open(page, '/chon-anh/GS-1020');
    const onF9 = await evaluate(page, STATE);
    await evaluate(page, `(document.querySelector('a[href="/chat"]').click(), true)`);
    await settle(page);
    const onChat = await evaluate(page, STATE);
    check(
      'route change F9 -> /chat (768 px): the F9 properties are removed and /chat keeps its own scroll padding',
      onF9.room &&
        onChat.path === '/chat' &&
        !onChat.room &&
        !onChat.headerRoom &&
        onChat.paddingBottom === '0px' &&
        onChat.paddingTop === chatDirect.paddingTop,
      {
        onF9: [onF9.room, onF9.headerRoom],
        onChat: [
          onChat.path,
          onChat.room,
          onChat.headerRoom,
          onChat.paddingTop,
          onChat.paddingBottom,
        ],
        chatDirect: chatDirect.paddingTop,
      },
    );
    for (const cfg of [
      { id: 'w360', b: b16, width: 360 },
      { id: 'w768', b: b16, width: 768 },
      { id: 'w1280', b: b16, width: 1280 },
      { id: 'text200-w360', b: b32, width: 360 },
      { id: 'text200-w768', b: b32, width: 768 },
      { id: 'text200-w1280', b: b32, width: 1280 },
      { id: 'zoom200-1280', b: b16, width: 640, dpr: 2 },
      { id: 'zoom400-1280', b: b16, width: 320, dpr: 4 },
    ])
      await f1geo(cfg.b, cfg);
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
