/* global process, console, fetch, WebSocket, Buffer, URL, setTimeout, clearTimeout */
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';

const base = process.env.BELL_QA_BASE || 'http://127.0.0.1:5210';
const phase = process.argv.includes('--red') ? 'red' : 'green';
const out = new URL('../customer-header-review-20261212/' + phase + '/', import.meta.url);
mkdirSync(out, { recursive: true });
const profile = mkdtempSync(join(tmpdir(), 'customer-bell-browser-'));
const chrome = spawn(
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  [
    '--headless=new',
    '--disable-gpu',
    '--no-first-run',
    '--remote-debugging-port=9341',
    `--user-data-dir=${profile}`,
    'about:blank',
  ],
  { windowsHide: true, stdio: 'ignore' },
);
let socket;
let serial = 0;
const pending = new Map();
const results = [];
let failure = null;
let writes = 0;
let refuseWrite = false;
let refuseRead = false;
let holdRead = false;
let heldRead;
function rpc(method, params = {}) {
  const id = ++serial;
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      pending.delete(id);
      reject(Error(method + ' timeout'));
    }, 15000);
    pending.set(id, {
      resolve: (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      reject,
    });
    socket.send(JSON.stringify({ id, method, params }));
  });
}
async function evaluate(expression) {
  const r = await rpc('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw Error(r.exceptionDetails.text);
  return r.result.value;
}
async function wait(expression) {
  for (let n = 0; n < 100; n++) {
    try {
      if (await evaluate(`Boolean(${expression})`)) return;
    } catch {
      /* navigation */
    }
    await sleep(100);
  }
  throw Error('Timed out: ' + expression);
}
async function check(name, expression) {
  const ok = typeof expression === 'string' ? await evaluate(expression) : expression;
  results.push({ name, ok: Boolean(ok) });
  assert.ok(ok, name);
  console.info('PASS ' + name);
}
async function login(name, route = '/thong-bao') {
  await evaluate(
    `(() => { try { localStorage.removeItem('gradstudio.token'); } catch { /* blank origin */ } })()`,
  );
  await rpc('Page.navigate', { url: base + '/dang-nhap' });
  await wait('document.querySelector("input")');
  const status = await evaluate(
    `(async()=>{ const r=await fetch('/api/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:'${name}@gradstudio.test',password:'demo1234'})});const d=await r.json();if(r.ok)localStorage.setItem('gradstudio.token',d.token);return r.status;})()`,
  );
  assert.equal(status, 200);
  await rpc('Page.navigate', { url: base + route });
  await wait(
    route === '/thong-bao'
      ? 'document.querySelector("h1")?.textContent === "Thông báo"'
      : 'document.querySelector("h1")',
  );
}
async function shot(name) {
  const r = await rpc('Page.captureScreenshot', { format: 'png' });
  writeFileSync(new URL(name + '.png', out), Buffer.from(r.data, 'base64'));
  writeFileSync(
    new URL(name + '.html.txt', out),
    await evaluate(`'<!doctype html>' + document.documentElement.outerHTML`),
  );
}
async function key(key) {
  for (const type of ['keyDown', 'keyUp'])
    await rpc('Input.dispatchKeyEvent', {
      type,
      key,
      code: key,
      windowsVirtualKeyCode: key === 'Escape' ? 27 : key === 'Enter' ? 13 : 9,
      ...(key === 'Enter' && type === 'keyDown' ? { text: '\r', unmodifiedText: '\r' } : {}),
    });
}
try {
  let target;
  for (let n = 0; n < 100; n++) {
    try {
      target = await (
        await fetch('http://127.0.0.1:9341/json/new?about:blank', { method: 'PUT' })
      ).json();
      break;
    } catch {
      await sleep(100);
    }
  }
  socket = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    socket.onopen = resolve;
    socket.onerror = reject;
  });
  socket.onmessage = (event) => {
    const m = JSON.parse(event.data);
    if (m.id) {
      const p = pending.get(m.id);
      if (p) {
        pending.delete(m.id);
        if (m.error) p.reject(Error(m.error.message));
        else p.resolve(m.result);
      }
    } else if (m.method === 'Fetch.requestPaused') {
      const { requestId, request } = m.params;
      if (request.method === 'PUT') writes++;
      if (request.method === 'GET' && holdRead) {
        heldRead = requestId;
        return;
      }
      const fail = request.method === 'PUT' ? refuseWrite : refuseRead;
      const args = fail
        ? {
            requestId,
            responseCode: 500,
            responseHeaders: [{ name: 'Content-Type', value: 'application/json' }],
            body: Buffer.from(
              JSON.stringify({ error: { code: 'INTERNAL', message: 'Lưu thông báo thất bại.' } }),
            ).toString('base64'),
          }
        : { requestId };
      rpc(fail ? 'Fetch.fulfillRequest' : 'Fetch.continueRequest', args).catch((e) => {
        failure = e.message;
      });
    }
  };
  await rpc('Page.enable');
  await rpc('Runtime.enable');
  await login('linh');
  const { checkHeader } = await import('../customer-header-review-20261212/header.mjs');
  await checkHeader({ base, rpc, evaluate, wait, key, results });
  await rpc('Fetch.enable', {
    patterns: [{ urlPattern: '*/api/customer/notifications*', requestStage: 'Request' }],
  });
  for (const width of [360, 768, 1280]) {
    await rpc('Emulation.setDeviceMetricsOverride', {
      width,
      height: 950,
      deviceScaleFactor: 1,
      mobile: false,
    });
    await check(
      `${width}: customer account is a menu, not a direct logout`,
      `Boolean(document.querySelector('.customer-account-menu summary')) && ![...document.querySelectorAll('.pub-account > button')].some(e=>e.textContent.includes('Đăng xuất'))`,
    );
    await evaluate(`document.querySelector('.customer-account-menu summary').focus()`);
    await key('Enter');
    await wait('document.querySelector(".customer-account-menu").open');
    await check(
      `${width}: menu contains customer identity and sign-out`,
      `document.querySelector('.customer-account-menu').textContent.includes('Linh') && !!document.querySelector('.customer-account-menu button')`,
    );
    await key('Tab');
    await check(
      `${width}: Tab reaches the sign-out action`,
      `document.activeElement === document.querySelector('.customer-account-menu button')`,
    );
    await key('Escape');
    await check(
      `${width}: Escape closes account menu and restores focus`,
      `!document.querySelector('.customer-account-menu').open && document.activeElement===document.querySelector('.customer-account-menu summary')`,
    );
    await evaluate(`document.querySelector('.customer-account-menu summary').click()`);
    await rpc('Input.dispatchMouseEvent', {
      type: 'mousePressed',
      x: 10,
      y: 150,
      button: 'left',
      clickCount: 1,
    });
    await rpc('Input.dispatchMouseEvent', {
      type: 'mouseReleased',
      x: 10,
      y: 150,
      button: 'left',
      clickCount: 1,
    });
    await check(
      `${width}: outside pointer closes account menu`,
      `!document.querySelector('.customer-account-menu').open`,
    );
    await check(
      `${width}: outside background restores trigger focus`,
      `document.activeElement === document.querySelector('.customer-account-menu summary')`,
    );
    await evaluate(`document.querySelector('.customer-notifications summary').click()`);
    await wait('document.querySelector(".customer-notification-link")');
    await check(
      `${width}: unread filter and dot are available`,
      `document.querySelector('.customer-notification-link').classList.contains('is-unread') && [...document.querySelectorAll('.customer-notice-filters button')].map(e=>e.textContent).join(',')==='Tất cả,Chưa đọc'`,
    );
    await check(`${width}: opening/filtering never writes read state`, writes === 0);
    await check(
      `${width}: no horizontal scroll`,
      'document.documentElement.scrollWidth<=innerWidth',
    );
    await shot('bell-' + width);
    const ax = await rpc('Accessibility.getFullAXTree');
    await check(
      `${width}: one main landmark and labelled notification region`,
      ax.nodes.filter((n) => n.role?.value === 'main').length === 1 &&
        ax.nodes.some((n) => n.role?.value === 'region' && n.name?.value === 'Danh sách thông báo'),
    );
    await key('Escape');
    await check(
      `${width}: bell restores focus on Escape`,
      `document.activeElement===document.querySelector('.customer-notifications summary')`,
    );
    if (width < 1280) {
      await evaluate(`document.querySelector('.pub-menu-button').click()`);
      await wait('document.querySelector(".pub-drawer:modal")');
      await check(
        `${width}: mobile menu retains notifications`,
        `[...document.querySelectorAll('.pub-drawer a')].some(e=>e.getAttribute('href')==='/thong-bao')`,
      );
      await key('Escape');
    }
  }
  refuseWrite = true;
  await evaluate(`document.querySelector('.customer-notifications summary').click()`);
  await wait('document.querySelector(".customer-notification-link")');
  await evaluate(`document.querySelector('.customer-notification-link').click()`);
  await wait('location.pathname==="/lich-chup/GS-1020"');
  await wait('document.querySelector(".customer-notification-warning")');
  await check(
    'Failed read still navigates with a persistent warning',
    `document.querySelector('.customer-notification-warning').textContent.includes('Lưu thông báo thất bại.')`,
  );
  await evaluate(`document.querySelector('.customer-notification-warning button').click()`);
  await check(
    'Destination warning can be dismissed',
    `!document.querySelector('.customer-notification-warning')`,
  );
  refuseWrite = false;
  await login('an');
  await evaluate(`document.querySelector('.customer-notifications summary').click()`);
  await wait('document.querySelector(".customer-notification-link.is-unread")');
  await evaluate(
    `document.querySelector('button[aria-label="Đánh dấu tất cả là đã đọc"]').click()`,
  );
  await wait(
    'document.querySelector(".customer-notification-link") && !document.querySelector(".customer-notification-link.is-unread")',
  );
  await check(
    'Mark all retains keyboard focus inside the bell',
    `document.activeElement.classList.contains('customer-notice-panel')`,
  );
  await rpc('Page.reload');
  await wait('document.querySelector(".customer-notifications summary")');
  await evaluate(`document.querySelector('.customer-notifications summary').click()`);
  await wait('document.querySelector(".customer-notification-link")');
  await check(
    'Read state survives page reload',
    `!document.querySelector('.customer-notification-link.is-unread')`,
  );
  await evaluate(`document.querySelectorAll('.customer-notice-filters button')[1].click()`);
  await wait('document.querySelector(".customer-notice-panel .async-empty")');
  await check(
    'Unread filter has its empty state',
    `document.querySelector('.customer-notice-panel .async-empty').textContent.includes('đọc hết')`,
  );
  await login('linh');
  await evaluate(`document.querySelector('.customer-notifications summary').click()`);
  await wait('document.querySelector(".customer-notification-link.is-unread")');
  await check('An reading does not mark Linh read; failed write stays unread', true);
  refuseRead = true;
  await key('Escape');
  await evaluate(`document.querySelector('.customer-notifications summary').click()`);
  await wait('document.querySelector(".customer-notice-panel .async-error")');
  refuseRead = false;
  await evaluate(`document.querySelector('.customer-notice-panel .async-error button').click()`);
  await wait('document.querySelector(".customer-notification-link")');
  await check('List error offers Retry and recovers', true);
  await evaluate(`document.querySelector('.customer-notification-link').click()`);
  await wait('location.pathname==="/lich-chup/GS-1020"');
  await login('linh');
  await evaluate(`document.querySelector('.customer-notifications summary').click()`);
  await wait('document.querySelector(".customer-notification-link")');
  await check(
    'Single notification read persists after navigation and login',
    `!document.querySelector('.customer-notification-link.is-unread')`,
  );
  await login('customer2');
  await evaluate(`document.querySelector('.customer-notifications summary').click()`);
  await wait('document.querySelector(".customer-notice-panel .async-empty")');
  await check('Customer with no reminders sees empty state', true);
  await key('Escape');
  holdRead = true;
  await evaluate(`document.querySelector('.customer-notifications summary').click()`);
  await wait('document.querySelector(".customer-notice-panel [data-loading]")');
  await check('Slow real list request shows loading state', true);
  holdRead = false;
  await rpc('Fetch.continueRequest', { requestId: heldRead });
  await wait('document.querySelector(".customer-notice-panel .async-empty")');
  await evaluate(
    `document.querySelector('.customer-account-menu summary').click(); document.querySelector('.customer-account-menu button').click()`,
  );
  await wait('location.pathname==="/dang-nhap"');
  await check('Sign-out clears session', `!localStorage.getItem('gradstudio.token')`);
  await login('thao', '/goi');
  // The public catalogue heading can render before the stored session is verified.
  await wait('document.querySelector(".pub-account .pub-user")');
  await check(
    'Admin public header keeps its original account link and direct sign-out',
    `!document.querySelector('.customer-account-menu') && !!document.querySelector('.pub-account .pub-user[href="/admin/hoi-thoai"]') && !!document.querySelector('.pub-account > button.pub-text-action')`,
  );
  await rpc('Page.navigate', { url: base + '/admin/hoi-thoai' });
  await wait('document.querySelector(".studio-notifications summary")');
  await check(
    'Admin keeps its existing bell and account menu',
    `!!document.querySelector('.studio-account summary') && !document.querySelector('.customer-notifications')`,
  );
} catch (error) {
  failure = error.message;
  console.error(failure);
  process.exitCode = 1;
} finally {
  writeFileSync(
    new URL('results.json', out),
    JSON.stringify({ base, results, failure }, null, 2) + '\n',
  );
  try {
    await rpc('Browser.close');
  } catch {
    /* closed */
  }
  socket?.close();
  chrome.kill();
}
