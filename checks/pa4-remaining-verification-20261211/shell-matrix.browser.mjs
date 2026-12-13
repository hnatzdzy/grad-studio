/* global process, Buffer, console, fetch, WebSocket -- Node 22 globals; eslint.config.js gives Node globals only to root, mock and server files. */
// Shared-shell matrix on the integrated build against Express (brief
// docs/brief/entries/pa4/2026-12-11T10-26-hang-complete-remaining-pa4-verification.md, §2).
// #87 changed the shared Layout (main tabIndex=-1, Admin inline alert) used by the customer,
// staff and Admin routes; the earlier F8 staff evidence ran on mocks. This harness opens each
// route directly as its real role and records, per width and text size:
//   - horizontal overflow, landmarks and the single h1;
//   - a Tab walk and one Shift+Tab after the third stop. A stop fails when no ring is found on
//     it, its parents, next sibling or label; when it fits below the sticky header but starts
//     under it; when none of 3x3 sample points shows it (entirely obscured); or when it is
//     clipped wholly outside the viewport sideways. Partly hidden stops are only noted. Each
//     failing stop gets a viewport screenshot in stop-shots/;
//   - a click on empty space in <main>: whether main takes focus and draws a focus ring;
//   - computed text contrast against the first opaque ancestor background (skips any element
//     with a background image or gradient under it; hover/disabled states are not measured).
// Flow checks at 1280: sign-in guard with next, wrong role, reload, Back, sign-out clears the
// token, the mobile menu at 360 closing with Escape and returning focus.
// "zoom" runs emulate browser zoom of a 1280 px window with Emulation.setDeviceMetricsOverride
// (200 %: 640 CSS px, DPR 2; 400 %: 320 CSS px, DPR 4). That is the layout effect of zoom,
// not Chrome's own zoom UI. Text 200 % is Chrome's default font size 32 px in a temp profile.
//
//   node checks/pa4-remaining-verification-20261211/shell-matrix.browser.mjs \
//     --build <abs vite build> --out <dir> [--port 5331] [--cdp-port 9471]
//
// Needs Express on :3001 on a fresh seed (checks/customer-po36-ui/setup.mjs). Node built-ins
// only. Sends no write except sign-in through the form and sign-out through the header.
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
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
const PORT = Number(args.port ?? 5331);
const CDP = Number(args['cdp-port'] ?? 9471);
const BASE = `http://127.0.0.1:${PORT}`;
const CLIENT = resolve(HERE, '../../client');
const OUT = resolve(args.out ?? join(HERE, 'shell-matrix'));
const CHROME = [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/usr/bin/google-chrome',
].find((p) => existsSync(p));
if (!args.build || !existsSync(join(args.build, 'index.html'))) throw new Error('--build needed');

const results = [];
const observations = [];
function check(name, ok, detail = '') {
  results.push({
    name,
    ok: !!ok,
    detail: typeof detail === 'string' ? detail : JSON.stringify(detail),
  });
  console.info(
    `${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ' — ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : ''}`,
  );
}

// ---------- API (only to discover ids; GET with a token from the API sign-in) ----------
async function login(email) {
  const r = await fetch(`${BASE}/api/auth/login`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email, password: 'demo1234' }),
  });
  return (await r.json()).token;
}
async function get(path, token) {
  const r = await fetch(BASE + path, { headers: { authorization: `Bearer ${token}` } });
  return { status: r.status, body: await r.json().catch(() => null) };
}

// ---------- CDP ----------
const KEYS = { Tab: [9, 'Tab'], Enter: [13, 'Enter', '\r'], Escape: [27, 'Escape'] };
class Browser {
  constructor(label, port, fontPx) {
    Object.assign(this, { label, port, fontPx, seq: 0, waiting: new Map(), requests: [] });
  }
  async start() {
    this.profile = mkdtempSync(join(tmpdir(), `shell-matrix-${this.label}-`));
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
  const base = { key: k, code: k, windowsVirtualKeyCode: code, modifiers: shift ? 8 : 0 };
  await page.send('Input.dispatchKeyEvent', {
    type: 'keyDown',
    ...base,
    ...(text ? { text } : {}),
  });
  await page.send('Input.dispatchKeyEvent', { type: 'keyUp', ...base });
  await sleep(60);
}
async function click(page, x, y) {
  for (const type of ['mousePressed', 'mouseReleased'])
    await page.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 });
  await sleep(150);
}
async function setViewport(page, width, dpr = 1) {
  await page.send('Emulation.setDeviceMetricsOverride', {
    width,
    height: 900,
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

// ---------- page probes ----------
const LAYOUT_PROBE = `(() => {
  const de = document.documentElement;
  return {
    overflow: de.scrollWidth - de.clientWidth,
    h1: document.querySelectorAll('h1').length,
    h1Text: document.querySelector('h1')?.textContent.trim().slice(0, 60) ?? null,
    main: document.querySelectorAll('main').length,
    header: document.querySelectorAll('header').length > 0,
    footer: document.querySelectorAll('footer').length > 0,
  };
})()`;
const FOCUS_PROBE = `(() => {
  const el = document.activeElement;
  if (!el || el === document.body) return { body: true };
  const r = el.getBoundingClientRect();
  const cs = getComputedStyle(el);
  const header = document.querySelector('body > div header, header');
  const hs = header ? getComputedStyle(header) : null;
  const sticky = hs && (hs.position === 'sticky' || hs.position === 'fixed');
  const hb = sticky ? header.getBoundingClientRect().bottom : 0;
  const inHeader = header ? header.contains(el) : false;
  const cx = Math.min(Math.max(r.left + r.width / 2, 0), innerWidth - 1);
  const cy = Math.min(Math.max(r.top + Math.min(r.height / 2, 10), 0), innerHeight - 1);
  const at = document.elementFromPoint(cx, cy);
  const ringOf = (n) => { if (!n || n.nodeType !== 1) return false; const s = getComputedStyle(n); return (s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) > 0) || s.boxShadow !== 'none'; };
  const carriers = [['self', el], ['parent', el.parentElement], ['grandparent', el.parentElement?.parentElement], ['next sibling', el.nextElementSibling], ['label', el.labels?.[0]]];
  const carrier = carriers.find(([, n]) => ringOf(n))?.[0] ?? null;
  const visibleRing = !!carrier;
  return {
    tag: el.tagName.toLowerCase(),
    name: (el.getAttribute('aria-label') || el.labels?.[0]?.textContent || el.textContent || el.value || el.getAttribute('title') || '').trim().replace(/\\s+/g, ' ').slice(0, 40),
    cls: String(el.className || '').slice(0, 40), carrier,
    coverBy: at && !(el === at || el.contains(at) || at.contains(el)) ? at.tagName.toLowerCase() + '.' + String(at.className || '').slice(0, 30) : null,
    top: Math.round(r.top), bottom: Math.round(r.bottom), headerBottom: Math.round(hb), inHeader,
    zeroSize: r.width === 0 || r.height === 0,
    ring: visibleRing,
    focusVisible: el.matches(':focus-visible'),
    covered: !!at && !(el === at || el.contains(at) || at.contains(el)) && !(r.bottom < 0 || r.top > innerHeight),
    offscreen: r.bottom < 0 || r.top > innerHeight,
    outsideX: r.right <= 0 || r.left >= innerWidth,
    fitsBelowHeader: r.height <= innerHeight - hb,
    key: (el.__smk ??= (window.__smkN = (window.__smkN || 0) + 1)),
    visibleFraction: (() => { let hit = 0, n = 0; for (const fx of [0.15, 0.5, 0.85]) for (const fy of [0.15, 0.5, 0.85]) { const x = r.left + r.width * fx, y = r.top + r.height * fy; if (x < 0 || y < 0 || x >= innerWidth || y >= innerHeight) continue; n++; const e = document.elementFromPoint(x, y); if (e && (e === el || el.contains(e) || e.contains(el))) hit++; } return n ? Math.round((hit / n) * 100) / 100 : 0; })(),
  };
})()`;
const CONTRAST_PROBE = `(() => {
  const parse = (c) => { const m = c.match(/rgba?\\(([^)]+)\\)/); if (!m) return null; const p = m[1].split(/[ ,\\/]+/).filter(Boolean).map(Number); return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 }; };
  const lum = ({ r, g, b }) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const blend = (fg, bg) => ({ r: fg.r * fg.a + bg.r * (1 - fg.a), g: fg.g * fg.a + bg.g * (1 - fg.a), b: fg.b * fg.a + bg.b * (1 - fg.a), a: 1 });
  let measured = 0, skipped = 0; const low = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const seen = new Set();
  while (walker.nextNode()) {
    const t = walker.currentNode; const el = t.parentElement;
    if (!el || seen.has(el) || !t.textContent.trim()) continue; seen.add(el);
    const r = el.getBoundingClientRect(); const cs = getComputedStyle(el);
    if (r.width <= 1 || r.height <= 1 || cs.clip === 'rect(0px, 0px, 0px, 0px)' || /inset\\(50%\\)/.test(cs.clipPath) || cs.visibility === 'hidden' || el.closest('[aria-hidden="true"],[hidden]')) continue;
    if (el.closest('button:disabled, [aria-disabled="true"], input:disabled')) { skipped++; continue; }
    let fg = parse(cs.color); let node = el; let bg = null; let image = false; let opacity = 1;
    while (node && node.nodeType === 1) {
      const s = getComputedStyle(node);
      opacity *= parseFloat(s.opacity);
      if (s.backgroundImage !== 'none') { image = true; break; }
      const c = parse(s.backgroundColor);
      if (c && c.a > 0) { bg = bg ? blend(bg, c) : c; if (c.a >= 1) break; }
      node = node.parentElement;
    }
    if (image || !fg) { skipped++; continue; }
    if (!bg || bg.a < 1) bg = blend(bg ?? { r: 255, g: 255, b: 255, a: 0 }, { r: 255, g: 255, b: 255, a: 1 });
    fg = { ...fg, a: fg.a * opacity }; fg = blend(fg, bg);
    const L1 = lum(fg), L2 = lum(bg); const ratio = (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05);
    const size = parseFloat(cs.fontSize); const bold = parseInt(cs.fontWeight, 10) >= 700;
    const large = size >= 24 || (bold && size >= 18.66);
    measured++;
    if (ratio < (large ? 3 : 4.5)) low.push({ text: t.textContent.trim().slice(0, 40), ratio: Math.round(ratio * 100) / 100, size, color: cs.color, bg: 'rgb(' + [bg.r, bg.g, bg.b].map(Math.round).join(',') + ')', bgFrom: node && node.nodeType === 1 ? node.tagName.toLowerCase() + '.' + String(node.className || '').slice(0, 30) : 'white default', cls: String(el.className || '').slice(0, 30) });
  }
  return { measured, skipped, low: low.slice(0, 12), lowCount: low.length };
})()`;

// A failing stop (no ring found on itself, its parents, next sibling or label; obscured; under
// the header): keep a viewport screenshot and the probe so a person can judge it.
let shotN = 0;
async function stopShot(page, label, f, why) {
  const extra = await evaluate(
    page,
    `(() => { const a = document.activeElement; const cs = getComputedStyle(a); const r = a.getBoundingClientRect(); return { type: a.type ?? null, outline: cs.outlineStyle + ' ' + cs.outlineWidth + ' ' + cs.outlineColor, boxShadow: cs.boxShadow, rect: [r.left, r.top, r.width, r.height].map(Math.round), viewport: [innerWidth, innerHeight], scrollY: Math.round(scrollY) }; })()`,
  );
  const shot = await page.send('Page.captureScreenshot', { format: 'png' });
  const file = `${String(++shotN).padStart(3, '0')}-${label.replace(/[^a-z0-9]+/gi, '-')}.png`;
  mkdirSync(join(OUT, 'stop-shots'), { recursive: true });
  writeFileSync(join(OUT, 'stop-shots', file), Buffer.from(shot.data, 'base64'));
  observations.push({
    stopShot: file,
    label,
    why,
    stop: {
      tag: f.tag,
      cls: f.cls,
      name: f.name,
      visibleFraction: f.visibleFraction,
      coverBy: f.coverBy,
      top: f.top,
      headerBottom: f.headerBottom,
      carrier: f.carrier,
      focusVisible: f.focusVisible,
    },
    ...extra,
  });
}

async function tabWalk(page, label, max = 30) {
  await evaluate(
    page,
    `(document.activeElement && document.activeElement.blur(), window.scrollTo(0,0), true)`,
  );
  // Start from the document like a fresh Tab press after load.
  await page.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 1, y: 1 });
  const stops = [];
  const bad = [];
  let back = 'n/a';
  const partly = [];
  for (let i = 0; i < max; i++) {
    await key(page, 'Tab');
    const f = await evaluate(page, FOCUS_PROBE);
    if (f.body) break;
    if (stops.length && f.key === stops[0].key) break;
    stops.push(f);
    if (stops.length === 3) {
      await key(page, 'Tab', true);
      const g = await evaluate(page, FOCUS_PROBE);
      back = g.key === stops[1].key ? 'ok' : `went to ${g.tag}.${g.cls} "${g.name}"`;
      await key(page, 'Tab');
    }
    if (!f.ring) bad.push(`no ring: ${f.tag}.${f.cls} "${f.name}"`);
    // A box that fits below the sticky header but starts under it fails (the team's F1 rule);
    // a box taller than the space below the header is only noted (its ring is partly hidden).
    const under = !f.inHeader && f.headerBottom && f.top < f.headerBottom - 1 && !f.offscreen;
    if (under && f.fitsBelowHeader)
      bad.push(`under header: ${f.tag}.${f.cls} "${f.name}" top ${f.top} < ${f.headerBottom}`);
    else if (under)
      partly.push(`${f.tag}.${f.cls} "${f.name}" taller than the space below the header`);
    // Focus on a box clipped entirely outside the viewport sideways (page has no h-scroll).
    if (f.outsideX && !f.offscreen)
      bad.push(`outside the viewport sideways: ${f.tag}.${f.cls} "${f.name}"`);
    // Entirely hidden (no sample point of the focused box shows it) fails; partly hidden is noted.
    if (f.visibleFraction === 0 && !f.offscreen && !f.outsideX)
      bad.push(`entirely obscured: ${f.tag}.${f.cls} "${f.name}" by ${f.coverBy}`);
    else if (f.visibleFraction < 1 && !f.offscreen && !f.outsideX)
      partly.push(`${f.tag}.${f.cls} "${f.name}" ${f.visibleFraction} visible, by ${f.coverBy}`);
    const why = [
      !f.ring && 'no ring',
      f.visibleFraction === 0 && !f.offscreen && !f.outsideX && 'entirely obscured',
      f.outsideX && !f.offscreen && 'outside sideways',
      under && (f.fitsBelowHeader ? 'under header' : 'taller than space below header (noted)'),
    ].filter(Boolean);
    if (why.length) await stopShot(page, label, f, why);
    if (f.zeroSize) bad.push(`zero size: ${f.tag} "${f.name}"`);
  }
  check(
    `${label}: Tab walk ${stops.length} stops, each with a focus ring, not under the header, not entirely obscured`,
    stops.length > 0 && bad.length === 0,
    bad.slice(0, 6).join('; ') || `${stops.length} stops`,
  );
  if (partly.length) observations.push({ partlyObscured: label, stops: partly });
  check(`${label}: Shift+Tab returns to the previous stop`, back === 'ok' || back === 'n/a', back);
  return stops;
}

// ---------- matrix ----------
async function main() {
  rmSync(OUT, { recursive: true, force: true });
  mkdirSync(join(OUT, 'shots'), { recursive: true });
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
  const browsers = [];
  const env = { node: process.version, build: args.build, chrome: null };
  try {
    for (let i = 0; i < 150; i++) {
      try {
        if ((await fetch(BASE)).ok) break;
      } catch {
        await sleep(100);
      }
    }
    // Discover ids from the API (GET only).
    const tok = {
      linh: await login('linh@gradstudio.test'),
      tuan: await login('tuan@gradstudio.test'),
      thao: await login('thao@gradstudio.test'),
    };
    const pk = await get('/api/catalogue', tok.linh);
    const packageId = (pk.body?.packages ?? [])[0]?.packageId;
    const jobs = await get('/api/staff/jobs', tok.tuan);
    const jobList = jobs.body?.jobs ?? [];
    const shootJob = jobList.find((j) => j.type === 'shoot')?.jobId ?? jobList[0]?.jobId;
    observations.push({
      catalogueStatus: pk.status,
      jobsStatus: jobs.status,
      packageId,
      tuanJobs: jobList.map((j) => j.jobId),
    });
    check(
      'setup: ids discovered through the API (package, a job of Tuấn)',
      !!packageId && !!shootJob,
      { packageId, shootJob },
    );

    const ROUTES = {
      public: ['/', '/goi', `/goi/${packageId}`, '/dang-nhap', '/khong-co-trang-nay'],
      linh: [
        '/chat',
        '/yeu-cau',
        '/lich-chup',
        '/lich-chup/GS-1020',
        '/thong-bao',
        '/chon-anh/GS-1020',
        '/nhan-anh/GS-1020',
      ],
      tuan: [
        '/staff/viec-cua-toi',
        `/staff/cong-viec/${shootJob}`,
        '/staff/anh',
        `/staff/anh-xem-truoc/${shootJob}`,
      ],
      thao: ['/admin/hoi-thoai', '/admin/booking', '/admin/booking/GS-1020'],
    };
    const CONFIGS = [
      { id: 'w360', font: 16, width: 360 },
      { id: 'w768', font: 16, width: 768 },
      { id: 'w1280', font: 16, width: 1280 },
      { id: 'text200-w360', font: 32, width: 360 },
      { id: 'text200-w1280', font: 32, width: 1280 },
      { id: 'zoom200-1280', font: 16, width: 640, dpr: 2 },
      { id: 'zoom400-1280', font: 16, width: 320, dpr: 4 },
    ];
    const b16 = new Browser('f16', CDP, 0);
    const b32 = new Browser('f32', CDP + 1, 32);
    browsers.push(b16, b32);
    await b16.start();
    await b32.start();
    env.chrome = b16.version;

    // Flow checks first (font 16, 1280), signing in through the form.
    const p = await b16.newPage();
    await setViewport(p, 1280);
    await open(p, '/lich-chup');
    const guarded = await href(p);
    check(
      'guard: signed-out /lich-chup goes to /dang-nhap?next=/lich-chup',
      guarded.startsWith('/dang-nhap') && decodeURIComponent(guarded).includes('next=/lich-chup'),
      guarded,
    );
    await formSignIn(p, 'linh@gradstudio.test', false);
    check(
      'guard: after the sign-in form, back on /lich-chup',
      (await href(p)) === '/lich-chup',
      await href(p),
    );
    const h1List = await evaluate(p, `document.querySelector('h1')?.textContent.trim()`);
    // Back: follow the first link to a booking detail, then history.back().
    const linkPos = await evaluate(
      p,
      `(() => { const a = [...document.querySelectorAll('main a[href^="/lich-chup/"]')][0]; if (!a) return null; a.scrollIntoView({block:'center'}); const r = a.getBoundingClientRect(); return { x: r.left + r.width/2, y: r.top + r.height/2, href: a.getAttribute('href') }; })()`,
    );
    if (linkPos) {
      await click(p, linkPos.x, linkPos.y);
      await settle(p);
      const detail = await href(p);
      await p.send('Runtime.evaluate', { expression: 'history.back()' });
      await settle(p);
      check(
        'Back: link to a booking, then Back, shows the list again',
        detail === linkPos.href &&
          (await href(p)) === '/lich-chup' &&
          (await evaluate(p, `document.querySelector('h1')?.textContent.trim()`)) === h1List,
        { detail, back: await href(p) },
      );
    } else check('Back: a booking link exists on /lich-chup', false, 'none found');
    await open(p, '/lich-chup/GS-1020');
    const before = await evaluate(p, LAYOUT_PROBE);
    await p.send('Page.reload');
    await settle(p);
    const after = await evaluate(p, LAYOUT_PROBE);
    check(
      'reload: /lich-chup/GS-1020 shows the same h1 after a reload',
      before.h1Text && before.h1Text === after.h1Text,
      after.h1Text,
    );
    b16.requests.length = 0;
    await open(p, '/admin/booking');
    const noAccess = await evaluate(p, `document.body.innerText.includes('không có quyền')`);
    const adminCalls = b16.requests.filter((r) => r.includes('/api/admin'));
    check(
      'wrong role: Linh on /admin/booking sees the no-access screen and sends no Admin request',
      noAccess && adminCalls.length === 0,
      adminCalls.join(', ') || 'no Admin request',
    );
    // Menus at 360: the customer drawer (PublicHeader, a modal <dialog>) and the studio menu
    // (StudioHeader, <details>). Enter opens; Escape closes; focus returns to the menu button.
    await setViewport(p, 360);
    await open(p, '/lich-chup');
    await menuCheck(p, 'customer drawer 360 (/lich-chup)', '.pub-menu-button', '#pub-drawer[open]');
    // Sign-out clears the token (customer header, 1280: the visible Đăng xuất button).
    await setViewport(p, 1280);
    await open(p, '/lich-chup');
    await signOutCheck(p, 'sign-out (customer header 1280)', '.pub-account');
    await b16.rpc('Target.closeTarget', { targetId: p.targetId }).catch(() => {});
    // Studio header (staff): menu at 360, sign-out at 1280.
    const ps = await b16.newPage();
    await setViewport(ps, 1280);
    await open(ps, '/dang-nhap');
    await formSignIn(ps, 'tuan@gradstudio.test');
    await setViewport(ps, 360);
    await open(ps, '/staff/viec-cua-toi');
    await menuCheck(
      ps,
      'studio menu 360 (/staff/viec-cua-toi)',
      '.studio-mobile-menu > summary',
      '.studio-mobile-menu[open]',
    );
    await setViewport(ps, 1280);
    await open(ps, '/staff/viec-cua-toi');
    await evaluate(ps, `(document.querySelector('.studio-account').open = true, true)`);
    await signOutCheck(ps, 'sign-out (studio header 1280)', '.studio-account');
    await b16.rpc('Target.closeTarget', { targetId: p.targetId }).catch(() => {});

    // Matrix.
    for (const [who, routes] of Object.entries(ROUTES)) {
      for (const browser of [b16, b32]) {
        const configs = CONFIGS.filter((c) => (browser === b32 ? c.font === 32 : c.font === 16));
        const page = await browser.newPage();
        await setViewport(page, 1280);
        if (who !== 'public') {
          await open(page, '/dang-nhap');
          await formSignIn(page, `${who}@gradstudio.test`);
        } else {
          await open(page, '/');
          await evaluate(page, `localStorage.removeItem('gradstudio.token'), true`);
        }
        for (const route of routes) {
          for (const c of configs) {
            const label = `${who} ${route} ${c.id}`;
            await setViewport(page, c.width, c.dpr ?? 1);
            browser.requests.length = 0;
            await open(page, route);
            const lay = await evaluate(page, LAYOUT_PROBE);
            const errs = browser.requests.filter(
              (r) => r.startsWith('EXCEPTION') || r.startsWith('FOREIGN'),
            );
            check(
              `${label}: no horizontal overflow, one h1, one main, no exception or foreign request`,
              lay.overflow <= 1 && lay.h1 === 1 && lay.main === 1 && errs.length === 0,
              { overflow: lay.overflow, h1: lay.h1, main: lay.main, h1Text: lay.h1Text, errs },
            );
            await tabWalk(page, label);
            if (c.id === 'w1280' || c.id === 'w360') {
              const shot = await page.send('Page.captureScreenshot', { format: 'png' });
              writeFileSync(
                join(OUT, 'shots', `${who}${route.replace(/[^a-z0-9]+/gi, '-')}-${c.id}.png`),
                Buffer.from(shot.data, 'base64'),
              );
            }
            if (c.id === 'w1280') {
              const ct = await evaluate(page, CONTRAST_PROBE);
              observations.push({ contrast: label, ...ct });
              check(
                `${label}: computed text contrast ≥ 4.5:1 (3:1 large) where measurable`,
                ct.lowCount === 0,
                ct.lowCount ? ct.low.slice(0, 4) : `${ct.measured} measured, ${ct.skipped} skipped`,
              );
              // Click on empty space inside main: does main take focus, and does it draw a ring?
              const spot = await evaluate(
                page,
                `(() => { const m = document.querySelector('main'); const r = m.getBoundingClientRect(); for (let y = Math.max(r.top, 0) + 4; y < Math.min(r.bottom, innerHeight); y += 12) for (let x = r.left + 2; x < r.right; x += 24) { const e = document.elementFromPoint(x, y); if (e && m.contains(e) && !e.closest('a,button,input,select,textarea,summary,label,[tabindex]:not(main),[role=button],img,[contenteditable]')) return { x, y }; } return null; })()`,
              );
              if (spot) {
                await click(page, spot.x, spot.y);
                const f = await evaluate(
                  page,
                  `(() => { const m = document.querySelector('main'); const a = document.activeElement; const cs = getComputedStyle(a); return { active: a === m ? 'main' : a.tagName.toLowerCase(), mainTabIndex: m.getAttribute('tabindex'), focusVisible: a.matches(':focus-visible'), ring: (cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0) || cs.boxShadow !== 'none' }; })()`,
                );
                observations.push({ mainClick: label, ...f });
                check(
                  `${label}: a mouse click on empty space in main draws no focus ring`,
                  !(f.active === 'main' && f.ring),
                  f,
                );
              }
            }
          }
        }
        await browser.rpc('Target.closeTarget', { targetId: page.targetId }).catch(() => {});
      }
    }
  } finally {
    for (const b of browsers) await b.stop();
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
    console.info(`\n${passed}/${results.length} checks passed`);
    process.exitCode = passed === results.length ? 0 : 1;
  }
}

async function menuCheck(page, label, buttonSel, openSel) {
  const shown = await evaluate(
    page,
    `(() => { const s = document.querySelector('${buttonSel}'); if (!s || getComputedStyle(s).display === 'none') return false; s.focus(); return document.activeElement === s; })()`,
  );
  if (!shown) return check(`${label}: menu button shown and focusable`, false, 'not found');
  await key(page, 'Enter');
  await sleep(200);
  const opened = await evaluate(page, `!!document.querySelector('${openSel}')`);
  await key(page, 'Tab');
  const inside = await evaluate(
    page,
    `(() => { const o = document.querySelector('${openSel}'); return !!o && o.contains(document.activeElement); })()`,
  );
  await key(page, 'Escape');
  await sleep(200);
  const after = await evaluate(
    page,
    `({ open: !!document.querySelector('${openSel}'), focusOnButton: document.activeElement === document.querySelector('${buttonSel}') })`,
  );
  check(
    `${label}: Enter opens, Tab stays inside, Escape closes and focus returns to the menu button`,
    opened && inside && !after.open && after.focusOnButton,
    { opened, inside, ...after },
  );
}

async function signOutCheck(page, label, scopeSel) {
  const pos = await evaluate(
    page,
    `(() => { const b = [...document.querySelectorAll('${scopeSel} button')].find((x) => /Đăng xuất/.test(x.textContent) && x.getClientRects().length); if (!b) return null; const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`,
  );
  if (!pos) return check(`${label}: Đăng xuất button visible`, false, 'not found');
  await click(page, pos.x, pos.y);
  await settle(page);
  const token = await evaluate(page, `localStorage.getItem('gradstudio.token')`);
  const at = await href(page);
  check(
    `${label}: a click on Đăng xuất clears the stored token and shows /dang-nhap`,
    token === null && at.startsWith('/dang-nhap'),
    { href: at, tokenCleared: token === null },
  );
}

async function formSignIn(page, email, fresh = true) {
  // Sign in from a signed-out state: clear a token left by an earlier account in this profile.
  if (fresh) {
    await evaluate(page, `(localStorage.removeItem('gradstudio.token'), true)`);
    await open(page, '/dang-nhap');
  }
  await evaluate(
    page,
    `(() => { const e = document.getElementById('login-email'); e.focus(); return true; })()`,
  );
  await page.send('Input.insertText', { text: email });
  await evaluate(page, `document.getElementById('login-password').focus()`);
  await page.send('Input.insertText', { text: 'demo1234' });
  await key(page, 'Enter');
  for (let i = 0; i < 40; i++) {
    await sleep(150);
    if (!(await href(page)).startsWith('/dang-nhap')) break;
  }
  await settle(page);
}

main().catch((e) => {
  console.error(e);
  process.exitCode = 2;
});
