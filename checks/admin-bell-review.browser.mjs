// Run from the repository root with CHROME_PATH pointing to an installed Chromium.
import assert from 'node:assert/strict';
import { Buffer } from 'node:buffer';
import { spawn } from 'node:child_process';
import { mkdir, mkdtemp, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { createServer } from '../client/node_modules/vite/dist/node/index.js';
import process from 'node:process';
import console from 'node:console';

const root = resolve('client');
const output = process.env.BELL_REVIEW_OUTPUT;
if (output) await mkdir(output, { recursive: true });
const fixture = await mkdtemp(join(root, '.bell-review-'));
const profile = await mkdtemp(join(tmpdir(), 'gradstudio-bell-review-'));
let vite, chrome, socket;
const failures = [];
async function wait(read, label) {
  for (let i = 0; i < 100; i++) {
    if (await read()) return;
    await sleep(50);
  }
  throw new Error('Timed out waiting for ' + label);
}
try {
  await writeFile(
    join(fixture, 'index.html'),
    '<div id="root"></div><script type="module" src="./probe.jsx"></script>',
  );
  await writeFile(
    join(fixture, 'probe.jsx'),
    `
    import React from 'react';
    import {createRoot} from 'react-dom/client';
    import {MemoryRouter,Route,Routes,useLocation} from 'react-router';
    import {AuthProvider} from '../src/auth/AuthContext.jsx';
    import {setToken} from '../src/api/tokenStore.js';
    import Layout from '../src/components/Layout.jsx';
    import '../src/styles/tokens.css';
    import '../src/styles/base.css';
    import '../src/styles/components.css';
    import '../src/styles/layout.css';
    import '../src/styles/page-frame.css';
    import '../src/components/studio-chrome.css';
    let readAt=null;
    setToken('fixture-admin');
    window.probe={fail:false,reads:0,delay:false,conversation:false,release:()=>{}};
    window.fetch=async (_path,options={})=>{
      if(_path==='/api/auth/me') return Response.json({user:{id:'u-thao',name:'Thảo',role:'admin'}});
      if(options.method==='PUT'){
        window.probe.reads++;
        if(window.probe.fail) return Response.json({error:{code:'INTERNAL',message:'Receipt unavailable'}},{status:500});
        readAt='2026-10-23T14:00:00+07:00';
        return Response.json({readAt});
      }
      if(window.probe.delay)await new Promise(resolve=>{window.probe.release=resolve});
      return Response.json({notifications:[{id:'ntf-pay-1',readAt,message:'Thanh toán booking',at:'2026-10-23T14:00:00+07:00',bookingCode:'GS-1024',conversationId:window.probe.conversation?'conv-linh-pending':null}]});
    };
    function Probe(){
      const location=useLocation();
      return <><h1>Destination</h1><output>{location.pathname+location.search}</output></>;
    }
    createRoot(document.querySelector('#root')).render(<AuthProvider><MemoryRouter initialEntries={['/admin/booking']}><Routes><Route element={<Layout/>}><Route path="*" element={<Probe/>}/></Route></Routes></MemoryRouter></AuthProvider>);
  `,
  );
  vite = await createServer({ root, server: { host: '127.0.0.1', port: 0 } });
  await vite.listen();
  const port = vite.httpServer.address().port;
  const base =
    'http://127.0.0.1:' +
    port +
    '/' +
    fixture.slice(root.length + 1).replaceAll('\\', '/') +
    '/index.html';
  chrome = spawn(
    process.env.CHROME_PATH,
    [
      '--headless=new',
      '--remote-debugging-port=49399',
      '--user-data-dir=' + profile,
      '--disable-background-networking',
      'about:blank',
    ],
    { stdio: 'ignore', windowsHide: true },
  );
  let page;
  await wait(async () => {
    try {
      page = (await (await globalThis.fetch('http://127.0.0.1:49399/json/list')).json()).find(
        (p) => p.type === 'page',
      );
      return Boolean(page);
    } catch {
      return false;
    }
  }, 'Chrome');
  socket = new globalThis.WebSocket(page.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    socket.addEventListener('open', resolve, { once: true });
    socket.addEventListener('error', reject, { once: true });
  });
  let sequence = 0;
  const pending = new Map();
  socket.addEventListener('message', ({ data }) => {
    const packet = JSON.parse(data);
    if (!packet.id) return;
    const [resolve, reject] = pending.get(packet.id);
    pending.delete(packet.id);
    if (packet.error) reject(new Error(packet.error.message));
    else resolve(packet.result);
  });
  const call = (method, params = {}) =>
    new Promise((resolve, reject) => {
      const id = ++sequence;
      pending.set(id, [resolve, reject]);
      socket.send(JSON.stringify({ id, method, params }));
    });
  async function evaluate(expression) {
    const result = await call('Runtime.evaluate', { expression, returnByValue: true });
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.text);
    return result.result.value;
  }
  for (const width of [360, 768, 1280]) {
    await call('Emulation.setDeviceMetricsOverride', {
      width,
      height: 900,
      deviceScaleFactor: 1,
      mobile: false,
    });
    for (const scenario of ['focus', 'failed-booking-receipt', 'failed-conversation-receipt']) {
      try {
        await call('Page.navigate', { url: base });
        await wait(
          () => evaluate('Boolean(document.querySelector(".studio-unread-count"))'),
          'badge',
        );
        await evaluate(
          `window.probe.conversation=${scenario === 'failed-conversation-receipt'};document.querySelector(".studio-notifications summary").click()`,
        );
        await wait(
          () => evaluate('Boolean(document.querySelector(".studio-mark-all"))'),
          'loaded menu',
        );
        if (scenario === 'focus') {
          await evaluate(
            'window.probe.delay=true;document.querySelector(".studio-mark-all").focus();document.querySelector(".studio-mark-all").click()',
          );
          await wait(
            () => evaluate('window.probe.reads===1 && !document.querySelector(".studio-mark-all")'),
            'reload',
          );
          assert.ok(
            await evaluate(
              'document.activeElement===document.querySelector(".studio-popover-panel")',
            ),
            'focus must survive reload',
          );
          await evaluate('window.probe.release()');
          await wait(() => evaluate('!document.querySelector("[data-loading]")'), 'loaded feed');
          assert.ok(
            await evaluate(
              'document.activeElement===document.querySelector(".studio-popover-panel")',
            ),
          );
        } else {
          const destination =
            scenario === 'failed-conversation-receipt'
              ? '/admin/hoi-thoai?conversationId=conv-linh-pending'
              : '/admin/booking/GS-1024';
          await evaluate(
            'window.probe.header=document.querySelector(".studio-header");window.probe.fail=true;document.querySelector(".studio-notice").click()',
          );
          await wait(
            () =>
              evaluate(
                `document.querySelector("output").textContent===${JSON.stringify(destination)}`,
              ),
            'navigation after failed read',
          );
          assert.ok(
            await evaluate(
              '!window.probe.header.isConnected && window.probe.header!==document.querySelector(".studio-header")',
            ),
            'production header must remount on pathname change',
          );
          assert.ok(
            await evaluate(
              'Array.from(document.querySelectorAll("[role=alert]")).some(el=>el.getClientRects().length && el.textContent.includes("Receipt unavailable"))',
            ),
            'error must remain visible after navigation',
          );
          assert.equal(await evaluate('window.probe.reads'), 1, 'navigation must not retry PUT');
          assert.ok(
            await evaluate(
              'document.querySelector(".studio-notification-error").getBoundingClientRect().bottom<=document.querySelector("h1").getBoundingClientRect().top',
            ),
            'alert must not cover the destination heading',
          );
          if (output) {
            const screenshot = await call('Page.captureScreenshot', { format: 'png' });
            await writeFile(
              join(output, `${width}-${scenario}.png`),
              Buffer.from(screenshot.data, 'base64'),
            );
          }
          await evaluate('document.querySelector(".studio-notification-error button").click()');
          await wait(
            () => evaluate('!document.querySelector(".studio-notification-error")'),
            'dismiss',
          );
          assert.equal(await evaluate('window.probe.reads'), 1, 'dismiss must not mark as read');
          assert.ok(
            await evaluate('document.activeElement===document.querySelector("main")'),
            'dismissing must leave focus on the destination',
          );
          await wait(
            () => evaluate('document.querySelector(".studio-unread-count")?.textContent==="1"'),
            'still unread after failed receipt',
          );
          assert.equal(await evaluate('document.querySelector("output").textContent'), destination);
        }
        assert.ok(await evaluate('document.documentElement.scrollWidth<=innerWidth'));
        console.log(width + ' ' + scenario + ': PASS');
      } catch (error) {
        failures.push(width + ' ' + scenario + ': ' + error.message);
      }
    }
  }
  assert.deepEqual(failures, []);
} finally {
  socket?.close();
  chrome?.kill();
  await vite?.close();
  assert.equal(dirname(fixture), root);
  assert.ok(basename(fixture).startsWith('.bell-review-'));
  await rm(fixture, { recursive: true, force: true });
}
