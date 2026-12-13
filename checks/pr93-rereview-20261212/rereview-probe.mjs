/* global process, console, fetch, setTimeout, URL, WebSocket -- Node 22 globals; eslint.config.js gives Node globals only to root, mock and server files. */
// Re-review probe for PR #93, by Claude Code for Hằng, 12/12/2026, at 36bfe804 (and the 1a01e628 base as control).
// Usage: node rereview-probe.mjs <label> <base url> <out json> [cdp port]
// Needs: a vite preview of the build at <base url> whose /api goes to a private PA#3 mock.
// Part A: header/main insertions and API requests on K1-K3 (signed out, Linh by token,
//         Linh by the sign-in form after an in-app sign-out).
// Part B: account menu and bell, keyboard and pointer, at 360/768/1280.
// Part C: F9 /chon-anh/GS-1020 at 768x850, last tile: scripted focus() versus Tab.
// Part D: document listeners (focusin/keydown/pointerdown) signed in versus signed out.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const [label, BASE, outFile, cdpArg, mode] = process.argv.slice(2);
// mode 'control': the base has no customer menus; run only Part A (by token) and Part C.
const CONTROL = mode === 'control';
const SIGNED = CONTROL ? '.pub-account .pub-user' : '.customer-account-menu';
const PORT = Number(cdpArg || 9351);
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'rereview-chrome-'));
const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', [
  '--headless=new',
  `--remote-debugging-port=${PORT}`,
  `--user-data-dir=${profile}`,
  '--no-first-run',
  '--disable-extensions',
  'about:blank',
]);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let target;
for (let i = 0; i < 60 && !target; i++) {
  await sleep(200);
  try {
    const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
    target = list.find((t) => t.type === 'page');
  } catch {
    // Chrome is still starting; retry.
  }
}
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener('open', r));
let id = 0;
const pending = new Map();
ws.addEventListener('message', (e) => {
  const m = JSON.parse(e.data);
  if (m.id && pending.has(m.id)) {
    const p = pending.get(m.id);
    pending.delete(m.id);
    if (m.error) p.reject(new Error(m.error.message));
    else p.resolve(m.result);
  }
});
const rpc = (method, params = {}) =>
  new Promise((resolve, reject) => {
    const n = ++id;
    pending.set(n, { resolve, reject });
    ws.send(JSON.stringify({ id: n, method, params }));
  });
async function evaluate(expression) {
  const r = await rpc('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || expression);
  return r.result.value;
}
async function wait(expression, ms = 8000) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    try {
      if (await evaluate(`!!(${expression})`)) return true;
    } catch {
      // The page is navigating; retry.
    }
    await sleep(50);
  }
  let state = '';
  try {
    state = await evaluate('location.href + " | " + document.body.innerText.slice(0, 200)');
  } catch {
    // Nothing to report.
  }
  throw new Error('timeout: ' + expression + ' | ' + state);
}
const CODES = { Tab: 9, Enter: 13, Escape: 27 };
async function key(name, shift = false) {
  for (const type of ['keyDown', 'keyUp'])
    await rpc('Input.dispatchKeyEvent', {
      type,
      key: name,
      code: name,
      windowsVirtualKeyCode: CODES[name],
      modifiers: shift ? 8 : 0,
      ...(name === 'Enter' && type === 'keyDown' ? { text: '\r', unmodifiedText: '\r' } : {}),
    });
  await sleep(80);
}
async function click(x, y) {
  for (const type of ['mousePressed', 'mouseReleased'])
    await rpc('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 });
  await sleep(120);
}
async function centre(selector) {
  return evaluate(`(() => { const r = document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect();
    return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`);
}
const ACTIVE = `(() => { const a = document.activeElement; if (!a || a === document.body) return 'body';
  const where = a.closest('.customer-account-menu') ? 'account' : a.closest('.customer-notifications') ? 'bell' : a.closest('header') ? 'header' : a.closest('main') ? 'main' : 'other';
  return where + ':' + a.tagName.toLowerCase() + ':' + (a.getAttribute('aria-label') || a.textContent.trim().slice(0, 40)); })()`;
const OPEN = `({ account: !!document.querySelector('.customer-account-menu')?.open, bell: !!document.querySelector('.customer-notifications')?.open })`;

process.on('exit', () => chrome.kill());
process.on('uncaughtException', (e) => {
  console.error(e.message);
  chrome.kill();
  process.exit(1);
});
const out = { label, base: BASE, at: new Date().toISOString(), A: [], B: [], C: [], D: {} };
await rpc('Page.enable');
await rpc('Runtime.enable');
await rpc('Network.enable');
const apiLog = [];
ws.addEventListener('message', (e) => {
  const m = JSON.parse(e.data);
  if (m.method === 'Network.requestWillBeSent') {
    const u = new URL(m.params.request.url);
    if (u.pathname.startsWith('/api/')) apiLog.push(m.params.request.method + ' ' + u.pathname);
  }
});
await rpc('Page.addScriptToEvaluateOnNewDocument', {
  source: `window.__probe = { headers: 0, mains: 0 };
  new MutationObserver((records) => { for (const r of records) for (const n of r.addedNodes) {
    if (n.nodeType !== 1) continue;
    if (n.matches('header.pub-header') || n.querySelector('header.pub-header')) window.__probe.headers++;
    if (n.matches('main.pub-main') || n.querySelector('main.pub-main')) window.__probe.mains++;
  } }).observe(document, { childList: true, subtree: true });`,
});
async function metrics(width, height = 900) {
  await rpc('Emulation.setDeviceMetricsOverride', {
    width,
    height,
    deviceScaleFactor: 1,
    mobile: width === 360,
  });
}
async function settle() {
  await sleep(700);
}
async function token(value) {
  await rpc('Page.navigate', { url: BASE + '/dang-nhap' });
  await wait('document.readyState === "complete"');
  // Set the token only after the sign-in page has mounted without one; otherwise its own
  // AuthProvider may send GET /api/auth/me late and show up in the next visit log.
  await evaluate(`localStorage.removeItem("gradstudio.token")`);
  await rpc('Page.reload');
  await wait(`document.querySelector("#login-email")`);
  await sleep(1500);
  await evaluate(
    value
      ? `localStorage.setItem('gradstudio.token', '${value}')`
      : `localStorage.removeItem('gradstudio.token')`,
  );
}
async function visit(p, ready) {
  apiLog.length = 0;
  await rpc('Page.navigate', { url: BASE + p });
  await wait(ready);
  await settle();
  const probe = await evaluate('window.__probe');
  return { path: p, ...probe, api: [...apiLog] };
}

// Part A
await metrics(1280);
for (const session of [null, 'token-u-linh']) {
  await token(session);
  for (const p of ['/', '/goi', '/goi/pkg-ky-yeu']) {
    const ready = session
      ? `document.querySelector("main h1") && document.querySelector("${SIGNED}")`
      : 'document.querySelector("main h1") && document.querySelector(".pub-login")';
    out.A.push({ session: session ? 'Linh token' : 'none', ...(await visit(p, ready)) });
  }
}
// In-app sign-out from K3, then sign-in through the form, back to K3.
if (!CONTROL) {
  await evaluate(`document.querySelector('.customer-account-menu summary').click()`);
  await wait(`document.querySelector('.customer-account-menu').open`);
  apiLog.length = 0;
  await evaluate(`document.querySelector('.customer-account-menu button').click()`);
  await wait('location.pathname === "/dang-nhap"');
  await rpc('Page.navigate', { url: BASE + '/dang-nhap?next=%2Fgoi%2Fpkg-ky-yeu' });
  await wait('document.querySelector("#login-email")');
  const before = await evaluate('window.__probe');
  apiLog.length = 0;
  await evaluate(`(() => {
    const set = (el, v) => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true })); };
    set(document.querySelector('#login-email'), 'linh@gradstudio.test');
    set(document.querySelector('#login-password'), 'demo1234');
    document.querySelector('#login-email').form.requestSubmit();
  })()`);
  await wait(
    'location.pathname === "/goi/pkg-ky-yeu" && document.querySelector("main h1") && document.querySelector(".customer-account-menu")',
  );
  await settle();
  const after = await evaluate('window.__probe');
  out.A.push({
    session: 'Linh by sign-in form after in-app sign-out',
    path: '/goi/pkg-ky-yeu',
    headers: after.headers - before.headers,
    mains: after.mains - before.mains,
    api: [...apiLog],
  });
}

// Part B
for (const width of CONTROL ? [] : [360, 768, 1280]) {
  await metrics(width);
  await token('token-u-linh');
  await visit(
    '/goi',
    'document.querySelector("main h1") && document.querySelector(".customer-account-menu")',
  );
  const rec = async (name, extra = {}) =>
    out.B.push({
      width,
      name,
      open: await evaluate(OPEN),
      active: await evaluate(ACTIVE),
      ...extra,
    });
  const reset = async () => {
    await evaluate(
      `document.querySelectorAll('.customer-popover[open]').forEach((m) => (m.open = false)); window.scrollTo(0, 0); document.activeElement?.blur?.()`,
    );
    await sleep(60);
  };
  for (const [menu, sel] of [
    ['account', '.customer-account-menu'],
    ['bell', '.customer-notifications'],
  ]) {
    // Tab forward until focus leaves the menu.
    await reset();
    await evaluate(`document.querySelector('${sel} summary').focus()`);
    await key('Enter');
    await wait(`document.querySelector('${sel}').open`);
    const stops = [];
    for (let i = 0; i < 12; i++) {
      await key('Tab');
      const a = await evaluate(ACTIVE);
      stops.push(a);
      if (!a.startsWith(menu + ':')) break;
    }
    await rec(menu + ': Tab forward out of the menu', { stops });
    await key('Escape');
    await rec(menu + ': Escape after leaving (focus must stay)');
    // Shift+Tab backward out of the summary.
    await reset();
    await evaluate(`document.querySelector('${sel} summary').focus()`);
    await key('Enter');
    await wait(`document.querySelector('${sel}').open`);
    await key('Tab', true);
    await rec(menu + ': Shift+Tab from the summary out of the menu');
    // Escape inside on the first item.
    await reset();
    await evaluate(`document.querySelector('${sel} summary').focus()`);
    await key('Enter');
    await wait(`document.querySelector('${sel}').open`);
    await key('Tab');
    const inside = await evaluate(ACTIVE);
    await key('Escape');
    await rec(menu + ': Escape inside returns focus to the trigger', { inside });
  }
  // Switch: bell open by keyboard, then pointer on the account trigger.
  await reset();
  await evaluate(`document.querySelector('.customer-notifications summary').focus()`);
  await key('Enter');
  await wait(`document.querySelector('.customer-notifications').open`);
  const acc = await centre('.customer-account-menu summary');
  await click(acc.x, acc.y);
  await rec('switch: bell open, click account trigger');
  // Click a non-interactive spot inside the account panel.
  const inner =
    await evaluate(`(() => { const p = document.querySelector('.customer-account-menu .customer-popover-panel');
    const r = p.getBoundingClientRect(); return { x: r.x + 6, y: r.y + 4 }; })()`);
  await click(inner.x, inner.y);
  await rec('account: click a non-interactive spot inside the panel');
  // Click the page background (the main h1 text, not interactive).
  const bg = await centre('main h1');
  const hit = await evaluate(`(() => { const el = document.elementFromPoint(${bg.x}, ${bg.y});
    return el.closest('.customer-account-menu') ? 'inside account panel: ' + el.tagName : el.closest('main') ? 'main: ' + el.tagName : el.tagName + '.' + el.className; })()`);
  await click(bg.x, bg.y);
  await rec('account: click outside on main h1 text', { hit, point: bg });
  // Click a point that the panel surely does not cover: the page footer.
  await evaluate(`document.querySelector('.customer-account-menu summary').focus()`);
  if (!(await evaluate(`document.querySelector('.customer-account-menu').open`))) {
    await key('Enter');
    await wait(`document.querySelector('.customer-account-menu').open`);
  }
  const far =
    await evaluate(`(() => { const p = document.querySelector('.customer-account-menu .customer-popover-panel').getBoundingClientRect();
    const x = 4, y = Math.min(innerHeight - 4, p.bottom + 24); const el = document.elementFromPoint(x, y);
    return { x, y, hit: el.closest('.customer-account-menu') ? 'inside account panel' : el.tagName + '.' + el.className, panel: { top: Math.round(p.top), bottom: Math.round(p.bottom), left: Math.round(p.left), right: Math.round(p.right) } }; })()`);
  await click(far.x, far.y);
  await rec('account: click outside below the panel', far);
  // Navigate from inside the bell (the account menu has no link).
  await reset();
  await evaluate(`document.querySelector('.customer-notifications summary').click()`);
  await wait(`document.querySelector('.customer-notifications').open`);
  const link = await evaluate(
    `(() => { const a = document.querySelector('.customer-notifications a.customer-all-notices'); a.click(); return a.getAttribute('href'); })()`,
  );
  await sleep(400);
  await rec('bell: follow Xem tất cả thông báo', {
    link,
    path: await evaluate('location.pathname'),
  });
}

// Part C: F9 at 768x850.
const F9 = `(() => {
  const header = document.querySelector('header');
  const bar = document.querySelector('.cu-g-bar');
  const c = [...document.querySelectorAll('.cu-g-check')];
  const last = c.at(-1);
  const tile = last.closest('.cu-g-tile');
  const pick = last.closest('.cu-g-pick');
  const num = pick.querySelector('.cu-g-number');
  const zoom = tile.querySelector('.cu-g-zoom');
  const box = (el) => { if (!el) return null; const r = el.getBoundingClientRect(); return { top: Math.round(r.top), bottom: Math.round(r.bottom), left: Math.round(r.left), right: Math.round(r.right) }; };
  const barBox = box(bar);
  const covered = (r) => r && barBox ? Math.max(0, Math.min(r.bottom, barBox.bottom) - Math.max(r.top, barBox.top)) : 0;
  const a = document.activeElement;
  return {
    innerHeight, scrollY: Math.round(scrollY),
    headerHeight: header.offsetHeight, headerPosition: getComputedStyle(header).position, headerBottom: Math.round(header.getBoundingClientRect().bottom),
    bar: barBox, barStatic: bar.classList.contains('is-static'), barPosition: getComputedStyle(bar).position,
    barRoom: document.documentElement.style.getPropertyValue('--cu-g-bar-room'),
    active: a === last ? 'last check' : a === zoom ? 'last zoom' : (a.className || a.tagName),
    focusVisible: a.matches(':focus-visible'),
    check: box(last), checkUnderBar: covered(box(last)),
    label: box(pick), labelUnderBar: covered(box(pick)),
    number: box(num), numberText: num?.textContent, numberUnderBar: covered(box(num)),
    zoom: box(zoom), zoomUnderBar: covered(box(zoom)),
    tile: box(tile), tileUnderBar: covered(box(tile)),
    hitAtLabelBottom: (() => { const r = pick.getBoundingClientRect(); const el = document.elementFromPoint(r.left + r.width / 2, r.bottom - 4); return el ? (bar.contains(el) ? 'bar' : pick.contains(el) ? 'label' : el.className || el.tagName) : null; })(),
  };
})()`;
await metrics(768, 850);
await token('token-u-linh');
await visit(
  '/chon-anh/GS-1020',
  'document.querySelector(".cu-g-check:enabled") && document.querySelector(".cu-g-bar")',
);
out.C.push({
  name: 'page loaded, top',
  ...(await evaluate(F9.replace('const last = c.at(-1);', 'const last = c.at(-1);'))),
});
await evaluate(
  `(window.scrollTo(0, 0), document.querySelector('.cu-g-check:last-of-type'), [...document.querySelectorAll('.cu-g-check')].at(-1).focus(), true)`,
);
await sleep(300);
out.C.push({
  name: 'scripted focus() on the last check box, no prior key',
  ...(await evaluate(F9)),
});
// Keyboard: start on the check box before, then Tab.
await evaluate(
  `(window.scrollTo(0, 0), [...document.querySelectorAll('.cu-g-check')].at(-2).focus({ preventScroll: true }), true)`,
);
await key('Tab');
out.C.push({ name: 'Tab 1 from the second-last check box', ...(await evaluate(F9)) });
await key('Tab');
out.C.push({ name: 'Tab 2 (expected: last check box)', ...(await evaluate(F9)) });
await key('Tab');
out.C.push({ name: 'Tab 3 (expected: last zoom button)', ...(await evaluate(F9)) });
// Scripted focus again, but after keyboard use (focus-visible heuristic now on).
await evaluate(`(window.scrollTo(0, 0), true)`);
await sleep(200);
await evaluate(`([...document.querySelectorAll('.cu-g-check')].at(-1).focus(), true)`);
await sleep(300);
out.C.push({
  name: 'scripted focus() on the last check box after key use',
  ...(await evaluate(F9)),
});
// Walk the grid with Tab from the first check box (focus-visible on): every check box stop.
async function walk(width, height) {
  await metrics(width, height);
  await visit(
    '/chon-anh/GS-1020',
    'document.querySelector(".cu-g-check:enabled") && document.querySelector(".cu-g-bar")',
  );
  await evaluate('window.scrollTo(0, 0)');
  await key('Tab');
  await evaluate(`([...document.querySelectorAll('.cu-g-check')][0].focus(), true)`);
  await sleep(200);
  const stops = [];
  const n = await evaluate(`document.querySelectorAll('.cu-g-check').length`);
  for (let i = 0; i < n * 2; i++) {
    const s = await evaluate(`(() => {
      const a = document.activeElement; const tile = a.closest('.cu-g-tile'); if (!tile) return null;
      const all = [...document.querySelectorAll('.cu-g-tile')]; const bar = document.querySelector('.cu-g-bar');
      const b = bar.getBoundingClientRect(); const t = tile.getBoundingClientRect(); const r = a.getBoundingClientRect();
      const top = Math.max(t.top, document.querySelector('header').getBoundingClientRect().bottom);
      const visibleBottom = b.height && !bar.classList.contains('is-static') ? Math.min(b.top, innerHeight) : innerHeight;
      return { tile: all.indexOf(tile) + 1, control: a.classList.contains('cu-g-check') ? 'check' : 'zoom', scrollY: Math.round(scrollY),
        control_box: [Math.round(r.top), Math.round(r.bottom)], tile_box: [Math.round(t.top), Math.round(t.bottom)], barTop: Math.round(b.top),
        tileShown: Math.max(0, Math.round(Math.min(t.bottom, visibleBottom) - top)), tileHeight: Math.round(t.height),
        controlFullyShown: r.top >= top && r.bottom <= visibleBottom };
    })()`);
    if (s) stops.push(s);
    await key('Tab');
    if (!(await evaluate(`!!document.activeElement.closest('.cu-g-tile')`))) break;
  }
  return { width, height, stops };
}
out.C.push({ name: 'Tab walk through the grid', ...(await walk(768, 850)) });
out.C.push({ name: 'Tab walk through the grid', ...(await walk(360, 800)) });
await metrics(768, 850);
await visit(
  '/chon-anh/GS-1020',
  'document.querySelector(".cu-g-check:enabled") && document.querySelector(".cu-g-bar")',
);
// Touch on both triggers: header height unchanged.
const touch = [];
const h0 = await evaluate(`document.querySelector('header').offsetHeight`);
await rpc('Emulation.setTouchEmulationEnabled', { enabled: true });
for (const sel of CONTROL ? [] : ['.customer-notifications', '.customer-account-menu']) {
  await evaluate('window.scrollTo(0, 0)');
  const p = await centre(sel + ' summary');
  await rpc('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [p] });
  await rpc('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await sleep(250);
  touch.push({
    sel,
    open: await evaluate(`document.querySelector('${sel}').open`),
    headerHeight: await evaluate(`document.querySelector('header').offsetHeight`),
    scrollWidth: await evaluate('document.documentElement.scrollWidth'),
  });
  await key('Escape');
}
await rpc('Emulation.setTouchEmulationEnabled', { enabled: false });
out.C.push({ name: 'touch on both triggers', headerBefore: h0, touch });

// Part D: listeners on document.
async function listeners() {
  const { result } = await rpc('Runtime.evaluate', { expression: 'document' });
  const { listeners: l } = await rpc('DOMDebugger.getEventListeners', {
    objectId: result.objectId,
  });
  const count = {};
  for (const x of l)
    if (['focusin', 'keydown', 'pointerdown'].includes(x.type))
      count[x.type] = (count[x.type] || 0) + 1;
  return count;
}
if (!CONTROL) {
  await metrics(1280);
  await token('token-u-linh');
  await visit(
    '/goi',
    'document.querySelector("main h1") && document.querySelector(".customer-account-menu")',
  );
  out.D.signedIn = await listeners();
  await evaluate(`document.querySelector('.customer-account-menu summary').click()`);
  await wait(`document.querySelector('.customer-account-menu').open`);
  await evaluate(`document.querySelector('.customer-account-menu button').click()`);
  await wait('location.pathname === "/dang-nhap"');
  await settle();
  out.D.afterSignOutOnLogin = await listeners();
  await rpc('Page.navigate', { url: BASE + '/goi' });
  await wait('document.querySelector("main h1") && document.querySelector(".pub-login")');
  await settle();
  out.D.signedOutOnGoi = await listeners();
}

fs.writeFileSync(outFile, JSON.stringify(out, null, 2) + '\n');
console.info('wrote', outFile);
ws.close();
chrome.kill();
