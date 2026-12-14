/* global process, console, fetch, WebSocket */
// Usage: node checks/calendar-sync.browser.mjs http://127.0.0.1:5196
// Local built app backed by the PA3 mock. The calendar API answers come from this page only;
// no Google account or token is involved.
import { spawn } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
const base = process.argv[2];
if (!/^http:\/\/127\.0\.0\.1:\d+$/.test(base)) throw Error('Use a local QA server');
const chrome = spawn(
  process.env.CHROME_BIN || 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  [
    '--headless=new',
    '--no-first-run',
    '--disable-extensions',
    '--remote-debugging-port=9396',
    '--user-data-dir=' + mkdtempSync(join(tmpdir(), 'calsync-')),
    'about:blank',
  ],
  { stdio: 'ignore' },
);
let ws,
  seq = 0;
const errors = [];
const check = (condition, msg) => {
  if (!condition) errors.push(msg);
};
const SYNC = 'aside[aria-label="Google Calendar"]';
try {
  let page;
  for (let i = 0; i < 60 && !page; i++) {
    await sleep(150);
    try {
      page = (await (await fetch('http://127.0.0.1:9396/json/list')).json()).find(
        (p) => p.type === 'page',
      );
    } catch {
      continue;
    }
  }
  ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((r) => (ws.onopen = r));
  const rpc = (method, params = {}) =>
    new Promise((resolve, reject) => {
      const id = ++seq;
      ws.onmessage = (e) => {
        const m = JSON.parse(e.data);
        if (m.id === id) m.error ? reject(Error(m.error.message)) : resolve(m.result);
      };
      ws.send(JSON.stringify({ id, method, params }));
    });
  async function evaluate(expression) {
    const x = await rpc('Runtime.evaluate', {
      expression,
      returnByValue: true,
      awaitPromise: true,
    });
    if (x.exceptionDetails) throw Error(x.exceptionDetails.text);
    return x.result.value;
  }
  const wait = async (condition) => {
    for (let i = 0; i < 120; i++) {
      try {
        if (await evaluate('!!(' + condition + ')')) return;
      } catch (e) {
        if (!/context|navigat/i.test(e.message)) throw e;
      }
      await sleep(75);
    }
    throw Error(
      condition + (await evaluate('location.pathname + document.body.innerText.slice(0,130)')),
    );
  };
  await rpc('Page.enable');
  async function enter() {
    for (const type of ['keyDown', 'keyUp']) {
      await rpc('Input.dispatchKeyEvent', {
        type,
        key: 'Enter',
        code: 'Enter',
        windowsVirtualKeyCode: 13,
        ...(type === 'keyDown' ? { text: '\r' } : {}),
      });
    }
  }
  const unbroken = `(()=>{const b=panel.querySelector('button'),r=document.createRange();return [...b.textContent.matchAll(/\\S+/gu)].every(m=>{r.setStart(b.firstChild,m.index);r.setEnd(b.firstChild,m.index+m[0].length);return r.getClientRects().length===1})})()`;
  async function checkRetryFocus(label, font) {
    // Reload after the first success and polling checks to start with a new error.
    await evaluate('window.leaving = true');
    await rpc('Page.reload');
    await wait(`!window.leaving && document.querySelector('${SYNC} button')`);
    await evaluate(`
      document.documentElement.style.fontSize = '${font}px';
      window.panel = document.querySelector('${SYNC}');
      window.retry = panel.querySelector('button');
      window.hold = true;
      retry.focus();
    `);
    await enter();
    await wait('window.release && retry.textContent.includes("Đang xử lý")');
    await evaluate(
      'new Promise(done => requestAnimationFrame(() => requestAnimationFrame(() => done(true))))',
    );
    check(await evaluate('document.activeElement === retry'), label + ' focus while sending');
    await enter();
    await evaluate('retry.click()');
    check(await evaluate('requests === 1'), label + ' duplicate keyboard retry');
    await evaluate('release(409)');
    await wait('panel.querySelector("[role=alert]")');
    check(await evaluate('document.activeElement === retry'), label + ' focus after 409');
    check(
      await evaluate(
        'retry.textContent === "Thử lại" && panel.querySelector("[role=alert]").textContent === "Không thể thử lại."',
      ),
      label + ' retry after error',
    );
    await evaluate('retry.focus()');
    await enter();
    await wait('requests === 2 && window.release');
    await evaluate('document.querySelector(".pub-logo").focus()');
    check(await evaluate('document.activeElement.matches(".pub-logo")'), label + ' focus left');
    await evaluate('release(202)');
    await wait('panel.textContent.includes("Đang cập nhật")');
    check(
      await evaluate('document.activeElement.matches(".pub-logo")'),
      label + ' outside focus after 202',
    );
    check(
      await evaluate('!panel.querySelector("[role=alert]") && requests === 2'),
      label + ' recovered',
    );
  }
  await rpc('Page.addScriptToEvaluateOnNewDocument', {
    source: `
localStorage.setItem('gradstudio.token','token-u-linh');
const realFetch=window.fetch;
window.requests=0;
const connection=()=>({configured:true,connected:sessionStorage.getItem('calsync')==='1',reconnectRequired:false});
window.fetch=async(url,opt={})=>{
 const path=String(url);
 if(path==='/api/calendar/connection'){
  if(opt.method==='DELETE'){sessionStorage.removeItem('calsync');return Response.json({connected:false,revoke:'failed'})}
  if(opt.method==='POST')return Response.json({url:location.origin+'/lich-chup?google-calendar=connected'});
  return Response.json(connection());
 }
 if(path.endsWith('/calendar-sync/retry')){
  window.requests++;
  if(window.hold){
   const status=await new Promise(resolve=>{window.release=resolve});
   window.release=null;
   if(status===409)return Response.json({error:{code:'INVALID_STATUS',message:'Không thể thử lại.'}},{status});
  } else await new Promise(r=>setTimeout(r,100));
  return Response.json({status:'pending'},{status:202});
 }
 if(path.endsWith('/calendar-sync')){
  if(!window.requests)return Response.json({status:'error'});
  await new Promise(r=>setTimeout(r,400));
  return Response.json({status:window.deliver?'synced':'pending'});
 }
 return realFetch(url,opt);
};
`,
  });
  for (const width of [360, 768, 1280])
    for (const font of [16, 32]) {
      const label = width + 'px ' + font + 'px';
      await rpc('Emulation.setDeviceMetricsOverride', {
        width,
        height: 850,
        deviceScaleFactor: 1,
        mobile: false,
      });
      for (const [path, selector] of [
        ['/lich-chup', '#gcal-heading'],
        ['/lich-chup/GS-1020', SYNC],
      ]) {
        await rpc('Page.navigate', { url: base + path });
        await wait(`location.pathname==='${path}' && document.querySelector('${selector}')`);
        await evaluate(
          `document.documentElement.style.fontSize='${font}px';window.panel=document.querySelector('${selector}').closest('section,aside');true`,
        );
        await wait('window.panel.querySelector("button")');
        check(
          await evaluate(
            'document.documentElement.scrollWidth<=innerWidth && panel.querySelector("button").getBoundingClientRect().height>=44',
          ),
          label + path + ' size',
        );
        check(await evaluate(unbroken), label + path + ' broken word');
        if (path === '/lich-chup') {
          // Connect goes to Google; here the stand-in URL comes straight back with the result.
          await evaluate('panel.querySelector("button").click()');
          await wait('location.search === "" && document.querySelector(".gcal-notice")');
          check(
            await evaluate(
              'document.querySelector(".gcal-notice").textContent.includes("Đã kết nối")',
            ),
            label + ' connected notice',
          );
          await evaluate('sessionStorage.setItem("calsync", "1")');
          await rpc('Page.reload');
          await wait(
            'document.querySelector("#gcal-heading") && document.querySelector(".gcal button")',
          );
          await wait('document.querySelector(".gcal button").textContent === "Ngắt kết nối"');
          await evaluate('document.querySelector(".gcal button").click()');
          await wait('document.querySelector(".gcal-notice a")');
          check(
            await evaluate(
              'document.querySelector(".gcal-notice a").href.startsWith("https://myaccount.google.com/") && document.querySelector(".gcal-notice a").getBoundingClientRect().height>=44 && document.documentElement.scrollWidth<=innerWidth',
            ),
            label + ' revoke fallback link',
          );
        } else {
          await evaluate('const b=panel.querySelector("button"); b.focus(); b.click(); b.click()');
          await wait('panel.textContent.includes("Đang cập nhật")');
          check(
            await evaluate('panel.contains(document.activeElement)&&requests===1'),
            label + ' retry focus or duplicate',
          );
          if (width === 360 && font === 16) {
            await evaluate(
              'window.deliver=true;window.flicker=false;new MutationObserver(()=>{if(panel.querySelector("[data-loading]"))window.flicker=true}).observe(panel,{subtree:true,childList:true})',
            );
            await sleep(6000);
            check(
              await evaluate('!flicker&&panel.textContent.includes("Đã có trong lịch")'),
              label + ' polling',
            );
          }
          await checkRetryFocus(label, font);
        }
      }
      console.info('Checked ' + label);
    }
  if (errors.length) throw Error(errors.join(', '));
} finally {
  ws?.close();
  chrome.kill();
}
