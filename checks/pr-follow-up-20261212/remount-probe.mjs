/* global process, console, fetch, setTimeout, URL, WebSocket -- Node 22 globals; eslint.config.js gives Node globals only to root, mock and server files. */
// Probe: does a signed-in customer reload remount the PublicLayout subtree?
// Usage: node remount-probe.mjs <label> <outJson>
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const [label, outFile] = process.argv.slice(2);
const BASE = 'http://127.0.0.1:5193';
const PORT = 9333;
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
const requests = [];
ws.addEventListener('message', (e) => {
  const m = JSON.parse(e.data);
  if (m.id && pending.has(m.id)) {
    pending.get(m.id)(m);
    pending.delete(m.id);
  }
  if (m.method === 'Network.requestWillBeSent') {
    const u = new URL(m.params.request.url);
    if (u.pathname.startsWith('/api/')) requests.push(`${m.params.request.method} ${u.pathname}`);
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

await rpc('Network.enable');
await rpc('Page.enable');
// Count every <header>/<main> element node inserted into the document after load starts.
await rpc('Page.addScriptToEvaluateOnNewDocument', {
  source: `window.__ins = { header: 0, main: 0 };
  new MutationObserver((ms) => { for (const m of ms) for (const n of m.addedNodes) {
    if (n.nodeType !== 1) continue;
    for (const tag of ['header', 'main']) {
      if (n.matches?.(tag)) window.__ins[tag]++;
      window.__ins[tag] += n.querySelectorAll?.(tag).length ?? 0;
    }
  } }).observe(document, { childList: true, subtree: true });`,
});

const result = { label, runs: [] };
const catalogue = await (await fetch(`${BASE}/api/catalogue`)).json();
const pkg = catalogue.packages[0].packageId;
result.packageId = pkg;

async function run(name, url, token) {
  await rpc('Page.navigate', { url: BASE + '/dang-nhap' });
  await sleep(1200);
  await evaluate(
    token ? `localStorage.setItem('gradstudio.token', '${token}')` : `localStorage.clear()`,
  );
  requests.length = 0;
  await rpc('Page.navigate', { url: BASE + url });
  await sleep(4000);
  result.runs.push({
    name,
    url,
    signedIn: !!token,
    apiRequests: [...requests],
    inserted: await evaluate('window.__ins'),
    headerAccount: await evaluate(
      `document.querySelector('header .pub-account')?.innerText.replace(/\\s+/g,' ').trim()`,
    ),
  });
}
await run('K3 package detail, signed-out control', `/goi/${encodeURIComponent(pkg)}`, null);
await run('K3 package detail, Linh token', `/goi/${encodeURIComponent(pkg)}`, 'token-u-linh');
await run('K1 home, signed-out control', '/', null);
await run('K1 home, Linh token', '/', 'token-u-linh');
fs.writeFileSync(outFile, JSON.stringify(result, null, 2));
console.info(JSON.stringify(result, null, 2));
ws.close();
chrome.kill();
