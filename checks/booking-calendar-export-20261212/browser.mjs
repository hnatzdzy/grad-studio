/* global process, console, fetch, WebSocket, Buffer, URL, setTimeout, clearTimeout */
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, writeFileSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
const base = process.env.CALENDAR_QA_BASE || 'http://127.0.0.1:5220';
const out = new URL(process.argv.includes('--red') ? './red/' : './green/', import.meta.url);
mkdirSync(out, { recursive: true });
const downloads = mkdtempSync(join(tmpdir(), 'gradstudio-calendar-downloads-'));
const profile = mkdtempSync(join(tmpdir(), 'gradstudio-calendar-browser-'));
const chrome = spawn(
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  [
    '--headless=new',
    '--disable-gpu',
    '--no-first-run',
    '--remote-debugging-port=9343',
    `--user-data-dir=${profile}`,
    'about:blank',
  ],
  { windowsHide: true, stdio: 'ignore' },
);
let socket,
  serial = 0,
  failure = null,
  calendarRequests = 0,
  held = null;
let hold = false,
  refuse = false;
let download;
const results = [],
  errors = [],
  waiting = new Map();
function rpc(method, params = {}) {
  const id = ++serial;
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      waiting.delete(id);
      reject(Error('CDP timeout ' + method));
    }, 15000);
    waiting.set(id, {
      resolve: (value) => {
        clearTimeout(timeout);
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
  for (let n = 0; n < 120; n++) {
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
async function login(name) {
  await evaluate(`(()=>{try{localStorage.removeItem('gradstudio.token');}catch{/*blank*/}})()`);
  await rpc('Page.navigate', { url: base + '/dang-nhap' });
  await wait('document.querySelector("input")');
  assert.equal(
    await evaluate(
      `(async()=>{const r=await fetch('/api/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:'${name}@gradstudio.test',password:'demo1234'})});const d=await r.json();if(r.ok)localStorage.setItem('gradstudio.token',d.token);return r.status;})()`,
    ),
    200,
  );
}
async function visit(code) {
  await rpc('Page.navigate', { url: base + '/lich-chup/' + code });
  await wait('document.querySelector(".f7-grid")');
}
async function key(key) {
  for (const type of ['keyDown', 'keyUp'])
    await rpc('Input.dispatchKeyEvent', {
      type,
      key,
      code: key,
      windowsVirtualKeyCode: key === 'Enter' ? 13 : key === 'Escape' ? 27 : 9,
      ...(key === 'Enter' && type === 'keyDown' ? { text: '\r', unmodifiedText: '\r' } : {}),
    });
}
async function shot(name) {
  const r = await rpc('Page.captureScreenshot', { format: 'png' });
  writeFileSync(new URL(name + '.png', out), Buffer.from(r.data, 'base64'));
  writeFileSync(
    new URL(name + '.html.txt', out),
    await evaluate(`'<!doctype html>'+document.documentElement.outerHTML`),
  );
}
async function finishedDownload() {
  for (let n = 0; n < 120; n++) {
    if (download?.state === 'completed')
      return readFileSync(join(downloads, download.guid), 'utf8');
    await sleep(100);
  }
  throw Error('Actual browser download did not complete');
}
try {
  let target;
  for (let n = 0; n < 100; n++) {
    try {
      target = await (
        await fetch('http://127.0.0.1:9343/json/new?about:blank', { method: 'PUT' })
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
      const p = waiting.get(m.id);
      if (p) {
        waiting.delete(m.id);
        if (m.error) p.reject(Error(m.error.message));
        else p.resolve(m.result);
      }
    } else if (m.method === 'Fetch.requestPaused') {
      const { requestId, request } = m.params;
      calendarRequests++;
      if (hold) {
        held = requestId;
        return;
      }
      const args = refuse
        ? {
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
          }
        : { requestId };
      rpc(refuse ? 'Fetch.fulfillRequest' : 'Fetch.continueRequest', args).catch((e) =>
        errors.push(e.message),
      );
      if (request.method !== 'GET') errors.push('Calendar used a write method');
    } else if (m.method === 'Browser.downloadWillBegin') download = { ...m.params };
    else if (m.method === 'Browser.downloadProgress' && download?.guid === m.params.guid)
      download = { ...download, ...m.params };
    else if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.text);
  };
  await rpc('Page.enable');
  await rpc('Runtime.enable');
  await rpc('Browser.setDownloadBehavior', {
    behavior: 'allowAndName',
    downloadPath: downloads,
    eventsEnabled: true,
  });
  await rpc('Fetch.enable', {
    patterns: [{ urlPattern: '*/api/bookings/*/calendar', requestStage: 'Request' }],
  });
  await login('linh');
  let previousUid;
  for (const width of [360, 768, 1280]) {
    await rpc('Emulation.setDeviceMetricsOverride', {
      width,
      height: 1000,
      deviceScaleFactor: 1,
      mobile: false,
    });
    await visit('GS-1020');
    await check(
      `${width}: confirmed booking offers the calendar download`,
      `!!document.querySelector('.booking-calendar-download')`,
    );
    await check(
      `${width}: export is inside the existing agreed-schedule card`,
      `document.querySelector('.booking-calendar-download').closest('section').querySelector('h2').textContent==='Lịch đã thống nhất'`,
    );
    await check(
      `${width}: snapshot/no-sync notice is explicit`,
      `document.querySelector('.booking-calendar').textContent.includes('Tải file để nhập vào ứng dụng lịch. Lịch đã nhập không tự cập nhật khi studio đổi giờ.')`,
    );
    await evaluate(`document.querySelector('.booking-calendar summary').focus()`);
    await key('Enter');
    await check(
      `${width}: desktop Google import guidance and official link are available`,
      `document.querySelector('.booking-calendar details').open && document.querySelector('.booking-calendar a').href==='https://support.google.com/calendar/answer/37118?hl=en'`,
    );
    await check(
      `${width}: no horizontal scroll`,
      'document.documentElement.scrollWidth<=innerWidth',
    );
    await evaluate(`document.querySelector('.booking-calendar').scrollIntoView({block:'center'})`);
    await shot('calendar-' + width);
    const before = calendarRequests;
    if (width === 768) {
      refuse = true;
      await evaluate(`document.querySelector('.booking-calendar-download').click()`);
      await wait('document.querySelector(".booking-calendar [role=alert]")');
      await check(
        '409 displays the API message and keeps booking detail',
        `document.querySelector('.booking-calendar [role=alert]').textContent.includes('Chỉ có thể tải lịch') && !!document.querySelector('.f7-grid')`,
      );
      refuse = false;
    }
    download = null;
    hold = width === 360;
    await evaluate(`document.querySelector('.booking-calendar-download').focus()`);
    await key('Enter');
    if (hold) {
      await wait('document.querySelector(".booking-calendar-download").disabled');
      await evaluate(`document.querySelector('.booking-calendar-download').click()`);
      await check('Pending export prevents duplicate requests', calendarRequests === before + 1);
      hold = false;
      await rpc('Fetch.continueRequest', { requestId: held });
    }
    const text = await finishedDownload();
    await check(
      `${width}: actual download has the booking filename and iCalendar content`,
      download.suggestedFilename === 'GS-1020.ics' &&
        text.startsWith('BEGIN:VCALENDAR\r\n') &&
        text.endsWith('END:VCALENDAR\r\n'),
    );
    const uids = text
      .replace(/\r\n[ \t]/g, '')
      .split('\r\n')
      .filter((s) => s.startsWith('UID:'));
    await check(
      `${width}: repeated downloads keep two stable milestone UIDs`,
      uids.length === 2 && (!previousUid || JSON.stringify(previousUid) === JSON.stringify(uids)),
    );
    previousUid = uids;
    writeFileSync(new URL(`GS-1020-${width}.ics`, out), text);
    const ax = await rpc('Accessibility.getFullAXTree');
    await check(
      `${width}: one main landmark and named download button`,
      ax.nodes.filter((n) => n.role?.value === 'main').length === 1 &&
        ax.nodes.some(
          (n) => n.role?.value === 'button' && /Tải lịch chụp|Thử tải lại/.test(n.name?.value),
        ),
    );
  }
  await visit('GS-1024');
  await check(
    'Pending-deposit booking has no download button',
    `!document.querySelector('.booking-calendar-download')`,
  );
  const cancel = await evaluate(
    `(async()=>{const r=await fetch('/api/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:'thao@gradstudio.test',password:'demo1234'})});const {token}=await r.json();return (await fetch('/api/admin/bookings/GS-1020/cancel',{method:'POST',headers:{Authorization:'Bearer '+token}})).status;})()`,
  );
  assert.equal(cancel, 200);
  await visit('GS-1020');
  await check(
    'Cancelled booking has no download button',
    `!document.querySelector('.booking-calendar-download')`,
  );
  await login('an');
  const complete = await evaluate(
    `(async()=>{const r=await fetch('/api/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:'thao@gradstudio.test',password:'demo1234'})});const {token}=await r.json();const link=await fetch('/api/admin/bookings/GS-1022/final-link',{method:'PUT',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({finalFileUrl:'https://files.example.org/GS-1022'})});if(!link.ok)return link.status;return (await fetch('/api/bookings/GS-1022/receive',{method:'POST',headers:{Authorization:'Bearer '+localStorage.getItem('gradstudio.token')}})).status;})()`,
  );
  assert.equal(complete, 200);
  await visit('GS-1022');
  await check(
    'Completed booking has no download button',
    `!document.querySelector('.booking-calendar-download')`,
  );
  await check('No browser runtime errors', errors.length === 0);
} catch (error) {
  failure = error.message;
  console.error(failure);
  process.exitCode = 1;
} finally {
  writeFileSync(
    new URL('results.json', out),
    JSON.stringify(
      {
        base,
        results,
        failure,
        errors,
        googleCalendarImport:
          'Not verified: no authorised Google Calendar account in this test browser.',
      },
      null,
      2,
    ) + '\n',
  );
  try {
    await rpc('Browser.close');
  } catch {
    /*closed*/
  }
  socket?.close();
  chrome.kill();
}
