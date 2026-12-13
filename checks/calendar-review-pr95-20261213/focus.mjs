/* global process, console, fetch, WebSocket, Buffer */
// Run with Node 22 and CALENDAR_QA_BASE pointing at a local build and seeded Express.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';

const base = process.env.CALENDAR_QA_BASE;
assert.match(base, /^http:\/\/(localhost|127\.0\.0\.1):\d+$/);
const profile = mkdtempSync(join(tmpdir(), 'calendar-focus-'));
const chrome = spawn(
  process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  [
    '--headless=new',
    '--no-first-run',
    '--remote-debugging-port=0',
    '--user-data-dir=' + profile,
    'about:blank',
  ],
  { windowsHide: true, stdio: 'ignore' },
);
const pending = new Map(),
  requests = [],
  downloads = [];
let socket,
  serial = 0;
async function until(read, description) {
  for (let i = 0; i < 120; i++) {
    const result = await read();
    if (result) return result;
    await sleep(50);
  }
  throw Error('Timed out waiting for ' + description);
}
function send(method, params = {}) {
  return new Promise((resolve, reject) => {
    const id = ++serial;
    pending.set(id, { resolve, reject });
    socket.send(JSON.stringify({ id, method, params }));
  });
}
async function evaluate(expression) {
  const { result, exceptionDetails } = await send('Runtime.evaluate', {
    expression,
    awaitPromise: true,
    returnByValue: true,
  });
  if (exceptionDetails) throw Error(exceptionDetails.text);
  return result.value;
}
async function key(key) {
  for (const type of ['keyDown', 'keyUp']) {
    await send('Input.dispatchKeyEvent', {
      key,
      code: key,
      type,
      windowsVirtualKeyCode: key === 'Enter' ? 13 : 9,
      ...(key === 'Enter' && type === 'keyDown' ? { text: '\r' } : {}),
    });
  }
}
const button = "document.querySelector('.booking-calendar-download')";
const status = "document.querySelector('.booking-calendar [role=status]')?.textContent";
const alert = "document.querySelector('.booking-calendar [role=alert]')?.textContent";
const failures = [];
async function check(name, expression) {
  if (!(await evaluate(expression)))
    failures.push(name + ' (active: ' + (await evaluate('document.activeElement.tagName')) + ')');
}
async function exercise(label, outcome, move) {
  const count = requests.length,
    files = downloads.length;
  await evaluate(button + '.focus()');
  await key('Enter');
  const { requestId, request } = await until(() => requests[count], 'calendar GET');
  assert.equal(request.method, 'GET');
  await until(() => evaluate(button + ".textContent.includes('Đang tải')"), 'busy label');
  await evaluate(
    'new Promise(done => requestAnimationFrame(() => requestAnimationFrame(() => done(true))))',
  );
  await check(label + ' pending focus', 'document.activeElement===' + button);
  await check(label + ' pending announcement', status + "?.includes('Đang tải')");
  await check(label + ' unavailable', button + ".getAttribute('aria-disabled')==='true'");
  await key('Enter');
  await evaluate(button + '.click()');
  if (move) await key('Tab');
  const target = move ? "document.querySelector('.booking-calendar summary')" : button;
  if (move) await check(label + ' Tab leaves button', 'document.activeElement===' + target);
  if (outcome === 'offline')
    await send('Fetch.failRequest', { requestId, errorReason: 'InternetDisconnected' });
  else if (outcome === 409)
    await send('Fetch.fulfillRequest', {
      requestId,
      responseCode: 409,
      responseHeaders: [{ name: 'Content-Type', value: 'application/json' }],
      body: Buffer.from(
        JSON.stringify({
          error: {
            code: 'INVALID_STATUS',
            message: 'Chỉ có thể tải lịch khi booking Đã đặt lịch.',
          },
        }),
      ).toString('base64'),
    });
  else await send('Fetch.continueRequest', { requestId });
  if (outcome === 200) {
    const guid = await until(() => downloads[files], 'download');
    assert.ok(readFileSync(join(profile, guid), 'utf8').startsWith('BEGIN:VCALENDAR\r\n'));
    assert.ok(!(await evaluate(alert)));
    await check(
      label + ' completion announcement',
      status + '?.length > 0 && !' + status + "?.includes('Đang tải')",
    );
  } else {
    await until(() => evaluate(alert), 'error alert');
    assert.match(await evaluate(alert), outcome === 409 ? /Chỉ có thể tải lịch/ : /Không kết nối/);
    assert.match(await evaluate(button + '.textContent'), /Thử tải lại/);
  }
  assert.equal(requests.length, count + 1, 'duplicate request');
  assert.equal(downloads.length, files + Number(outcome === 200));
  await check(label + ' settled focus', 'document.activeElement===' + target);
  await check(label + ' enabled', button + ".getAttribute('aria-disabled')!=='true'");
  await check(
    label + ' width',
    'document.documentElement.scrollWidth<=innerWidth && ' +
      button +
      '.scrollWidth<=' +
      button +
      '.clientWidth',
  );
}
try {
  const port = await until(() => {
    try {
      return readFileSync(join(profile, 'DevToolsActivePort'), 'utf8').split('\n')[0].trim();
    } catch {
      return null;
    }
  }, 'Chrome');
  const tabs = await (await fetch('http://127.0.0.1:' + port + '/json/list')).json();
  socket = new WebSocket(tabs.find((t) => t.type === 'page').webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    socket.onopen = resolve;
    socket.onerror = reject;
  });
  socket.onmessage = ({ data }) => {
    const { id, method, params, result, error } = JSON.parse(data);
    if (id) {
      const call = pending.get(id);
      pending.delete(id);
      if (error) call.reject(Error(error.message));
      else call.resolve(result);
    } else if (method === 'Fetch.requestPaused') requests.push(params);
    else if (method === 'Browser.downloadProgress' && params.state === 'completed')
      downloads.push(params.guid);
  };
  await send('Browser.setDownloadBehavior', {
    behavior: 'allowAndName',
    downloadPath: profile,
    eventsEnabled: true,
  });
  await send('Fetch.enable', { patterns: [{ urlPattern: '*/api/bookings/*/calendar' }] });
  await send('Page.navigate', { url: base + '/dang-nhap' });
  await until(() => evaluate('!!document.querySelector("input")'), 'login');
  assert.equal(
    await evaluate(
      "(async()=>{const r=await fetch('/api/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:'linh@gradstudio.test',password:'demo1234'})});if(r.ok)localStorage.setItem('gradstudio.token',(await r.json()).token);return r.status;})()",
    ),
    200,
  );
  await send('Page.navigate', { url: base + '/lich-chup/GS-1020' });
  await until(() => evaluate('!!' + button), 'download button');
  for (const width of [360, 768, 1280]) {
    await send('Emulation.setDeviceMetricsOverride', {
      width,
      height: 950,
      deviceScaleFactor: 1,
      mobile: false,
    });
    for (const size of [16, 32]) {
      await evaluate("document.documentElement.style.fontSize='" + size + "px'");
      await evaluate('document.fonts.ready.then(()=>true)');
      const label = width + 'px, root ' + size + 'px';
      for (const [outcome, move] of [
        [409, false],
        [200, false],
        ['offline', false],
        [200, true],
        [409, true],
      ]) {
        await exercise(label + ' ' + outcome + (move ? ' Tab' : ''), outcome, move);
      }
      console.info(label, requests.length, 'GETs,', downloads.length, 'files so far');
    }
  }
  console.info('Failed checks:', failures.length, failures.slice(0, 10));
  assert.equal(failures.length, 0);
} finally {
  socket?.close();
  chrome.kill();
}
