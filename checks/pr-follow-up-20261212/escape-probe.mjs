/* global process, console, fetch, setTimeout, WebSocket -- Node 22 globals; eslint.config.js gives Node globals only to root, mock and server files. */
// Probe: keyboard user opens the account menu, Tabs out of it into the page, presses Escape.
// Usage: node escape-probe.mjs <label> <outJson>
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const [label, outFile] = process.argv.slice(2);
const BASE = 'http://127.0.0.1:5193';
const PORT = 9334;
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'probe-chrome-'));
const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', [
  '--headless=new',
  `--remote-debugging-port=${PORT}`,
  `--user-data-dir=${profile}`,
  '--no-first-run',
  '--disable-extensions',
  '--window-size=1280,900',
  'about:blank',
]);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let target;
for (let i = 0; i < 50 && !target; i++) {
  await sleep(200);
  try {
    target = (await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json()).find(
      (t) => t.type === 'page',
    );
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
    pending.get(m.id)(m);
    pending.delete(m.id);
  }
});
const rpc = (method, params = {}) =>
  new Promise((r) => {
    const n = ++id;
    pending.set(n, r);
    ws.send(JSON.stringify({ id: n, method, params }));
  });
const evaluate = async (expr) =>
  (await rpc('Runtime.evaluate', { expression: expr, returnByValue: true })).result?.result?.value;
const key = async (k, code, vk, shift = false) => {
  for (const type of ['keyDown', 'keyUp'])
    await rpc('Input.dispatchKeyEvent', {
      type,
      key: k,
      code,
      windowsVirtualKeyCode: vk,
      modifiers: shift ? 8 : 0,
      ...(type === 'keyDown' && k === 'Enter' ? { text: '\r' } : {}),
    });
  await sleep(150);
};
const describe = `(() => { const a = document.activeElement; return a ? (a.tagName + ' ' + (a.getAttribute('aria-label') || a.textContent.trim().slice(0, 40)) + (a.closest('header') ? ' [in header]' : ' [outside header]')) : null; })()`;

await rpc('Page.enable');
await rpc('Page.navigate', { url: BASE + '/dang-nhap' });
await sleep(1200);
await evaluate(`localStorage.setItem('gradstudio.token', 'token-u-linh')`);
const steps = [];
await rpc('Page.navigate', { url: BASE + '/' });
await sleep(3500);
await evaluate(`document.querySelector('.customer-account-menu summary').focus()`);
steps.push(['focus account trigger', await evaluate(describe)]);
await key('Enter', 'Enter', 13);
steps.push([
  'Enter',
  await evaluate(describe),
  'menu open=' + (await evaluate(`document.querySelector('.customer-account-menu').open`)),
]);
for (let i = 1; i <= 3; i++) {
  await key('Tab', 'Tab', 9);
  steps.push([
    `Tab ${i}`,
    await evaluate(describe),
    'menu open=' + (await evaluate(`document.querySelector('.customer-account-menu').open`)),
  ]);
}
// Move into page content explicitly as a keyboard user would after further Tabs.
await evaluate(`document.querySelector('main a, main button').focus()`);
steps.push([
  'focus first control in main',
  await evaluate(describe),
  'menu open=' + (await evaluate(`document.querySelector('.customer-account-menu').open`)),
]);
await key('Escape', 'Escape', 27);
steps.push([
  'Escape',
  await evaluate(describe),
  'menu open=' + (await evaluate(`document.querySelector('.customer-account-menu').open`)),
]);
const result = { label, steps };
fs.writeFileSync(outFile, JSON.stringify(result, null, 2));
for (const s of steps) console.info(s.join(' | '));
ws.close();
chrome.kill();
