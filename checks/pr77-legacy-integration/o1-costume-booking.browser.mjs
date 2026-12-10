// Integration check of #77 (legacy extras fix, merged without #86): Hoa adds only a costume in her
// own request form (customer UI, keys only), then Thảo creates the booking on A1 with keys, on
// Express and a freshly seeded test database. The booking must keep the accepted proposal's
// non-costume extras, price, makeupRequired, headcount and milestones, and take the latest costume.
//
// Node built-ins only; headless Chrome over CDP; the build served by the repo's `vite preview`
// (its /api proxy reaches Express on localhost:3001). One run per fresh seed:
//
//   node --env-file=server/.env checks/pr86-accessibility/setup.mjs <abs upload dir>
//   # Express on :3001 as in checks/pr86-accessibility/README.md
//   node checks/pr77-legacy-integration/o1-costume-booking.browser.mjs --build <abs vite build> \
//     --out <dir> [--vnu <abs vnu.jar> --java <java 17+>]
//
// Admin focus after Tạo booking is only recorded: the focus patch (#86) is not part of this tree.
// The harness focuses the first control of a sequence with element.focus(), then uses keys.
// Output (--out): results.json, api/*.json, network.json, html/*.html.txt (byte for byte, checked
// to contain no token), shots/*.png, w3c.json. No token or secret is written.
/* global process, Buffer, console, fetch, WebSocket -- Node 22 globals; eslint.config.js gives Node globals only to root, mock and server files. */
import { spawn, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { dirname, isAbsolute, join, resolve } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const here = dirname(fileURLToPath(import.meta.url));
const { values: args } = parseArgs({
  options: {
    build: { type: 'string' },
    client: { type: 'string', default: join(here, '..', '..', 'client') },
    out: { type: 'string' },
    port: { type: 'string', default: '5199' },
    'cdp-port': { type: 'string', default: '9333' },
    chrome: { type: 'string', default: process.env.CHROME_PATH },
    vnu: { type: 'string' },
    java: { type: 'string', default: 'java' },
  },
});
if (!args.build || !isAbsolute(args.build) || !existsSync(join(args.build, 'index.html')))
  throw new Error('--build must be the absolute folder of a vite build (index.html inside)');
if (!args.out) throw new Error('--out is required');
const OUT = resolve(args.out);
const PORT = Number(args.port);
const CDP = Number(args['cdp-port']);
const BASE = `http://127.0.0.1:${PORT}`;
const CONV = 'conv-offer-accepted';
const COSTUMES = ['Thuê áo cử nhân', 'Thuê áo dài'];
const CHROME =
  args.chrome ??
  [
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    '/usr/bin/google-chrome',
  ].find((p) => existsSync(p));
if (!CHROME) throw new Error('No Chrome found: pass --chrome or CHROME_PATH');

const results = [];
const observations = [];
const SECRETS = [];
const exceptions = [];
const foreign = [];
const network = [];
const RENDERED = [];
function check(name, ok, detail = '') {
  results.push({ name, ok: Boolean(ok), detail: String(detail).slice(0, 900) });
  console.info(
    `${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ` — ${String(detail).slice(0, 260)}` : ''}`,
  );
}
function observe(name, value) {
  observations.push({ name, value });
  console.info(`NOTE ${name}: ${JSON.stringify(value).slice(0, 260)}`);
}
function save(rel, data) {
  const file = join(OUT, rel);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(
    file,
    typeof data === 'string' || Buffer.isBuffer(data) ? data : `${JSON.stringify(data, null, 2)}\n`,
  );
  return file;
}
const sha256 = (data) => createHash('sha256').update(data).digest('hex');
const sorted = (list) => [...(list ?? [])].sort();
const sameList = (a, b) => JSON.stringify(sorted(a)) === JSON.stringify(sorted(b));
const milestones = (items) =>
  JSON.stringify(
    (items ?? []).map(({ label, resources, start, end }) => ({ label, resources, start, end })),
  );

function portFree(port) {
  return new Promise((done) => {
    const s = createServer();
    s.once('error', () => done(false));
    s.listen(port, '127.0.0.1', () => s.close(() => done(true)));
  });
}
async function api(method, path, token, body) {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(body ? { 'Content-Type': 'application/json' } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    // not JSON
  }
  return { status: res.status, body: json };
}
async function login(email) {
  const res = await api('POST', '/api/auth/login', null, { email, password: 'demo1234' });
  if (res.status !== 200) throw new Error(`login ${email}: ${res.status}`);
  SECRETS.push(res.body.token);
  return res.body.token;
}

// ---------- CDP ----------
const KEYS = {
  Tab: [9, 'Tab'],
  Enter: [13, 'Enter', '\r'],
  ' ': [32, 'Space', ' '],
  ArrowDown: [40, 'ArrowDown'],
};
class Browser {
  constructor() {
    Object.assign(this, { seq: 0, waiting: new Map() });
  }
  async start() {
    this.profile = mkdtempSync(join(tmpdir(), 'pr77-o1-'));
    this.proc = spawn(
      CHROME,
      [
        '--headless=new',
        `--remote-debugging-port=${CDP}`,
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
        version = await (await fetch(`http://127.0.0.1:${CDP}/json/version`)).json();
      } catch {
        await sleep(100);
      }
    }
    if (!version) throw new Error('Chrome did not start');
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
      } else if (msg.method === 'Runtime.exceptionThrown') {
        const d = msg.params.exceptionDetails;
        exceptions.push(d.exception?.description ?? d.text);
      } else if (msg.method === 'Network.requestWillBeSent') {
        const { url, method, postData } = msg.params.request;
        if (!url.startsWith(BASE) && !url.startsWith('data:') && !url.startsWith('blob:'))
          foreign.push(url);
        if (url.includes('/api/') && method !== 'GET')
          network.push({ method, path: url.slice(BASE.length), postData });
      }
    };
  }
  rpc(method, params = {}, sessionId) {
    const id = ++this.seq;
    this.ws.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) }));
    return new Promise((resolve, reject) => this.waiting.set(id, { resolve, reject, method }));
  }
  async newPage(token) {
    const { targetId } = await this.rpc('Target.createTarget', { url: 'about:blank' });
    const { sessionId } = await this.rpc('Target.attachToTarget', { targetId, flatten: true });
    const page = new Page(this, sessionId);
    for (const domain of ['Page', 'Runtime', 'Network', 'Accessibility'])
      await page.send(`${domain}.enable`);
    await page.send('Page.addScriptToEvaluateOnNewDocument', {
      source: `localStorage.setItem('gradstudio.token', ${JSON.stringify(token)});`,
    });
    return page;
  }
  async stop() {
    try {
      this.ws?.close();
    } catch {
      // already closed
    }
    this.proc?.kill();
    await sleep(500);
    if (this.profile)
      rmSync(this.profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  }
}
class Page {
  constructor(browser, sessionId) {
    Object.assign(this, { browser, sessionId });
  }
  send(method, params) {
    return this.browser.rpc(method, params, this.sessionId);
  }
  async eval(expression) {
    const r = await this.send('Runtime.evaluate', {
      expression,
      awaitPromise: true,
      returnByValue: true,
    });
    if (r.exceptionDetails)
      throw new Error(`${expression.slice(0, 120)}: ${r.exceptionDetails.text}`);
    return r.result.value;
  }
  async waitFor(expression, ms = 10000) {
    const end = Date.now() + ms;
    while (Date.now() < end) {
      if (await this.eval(`Boolean(${expression})`)) return true;
      await sleep(50);
    }
    return false;
  }
  async goto(path, width, ready) {
    await this.send('Emulation.setDeviceMetricsOverride', {
      width,
      height: 900,
      deviceScaleFactor: 1,
      mobile: false,
    });
    await this.send('Page.navigate', { url: `${BASE}${path}` });
    await sleep(200);
    if (!(await this.waitFor(ready))) throw new Error(`${path} did not render`);
    await sleep(200);
  }
  async key(k) {
    const [code, name, text] = KEYS[k];
    await this.send('Input.dispatchKeyEvent', {
      type: text ? 'keyDown' : 'rawKeyDown',
      key: k,
      code: name,
      windowsVirtualKeyCode: code,
      ...(text ? { text } : {}),
    });
    await this.send('Input.dispatchKeyEvent', {
      type: 'keyUp',
      key: k,
      code: name,
      windowsVirtualKeyCode: code,
    });
    await sleep(60);
  }
  async type(text) {
    await this.send('Input.insertText', { text });
    await sleep(60);
  }
  async shot(name) {
    const { data } = await this.send('Page.captureScreenshot', { format: 'png' });
    save(`shots/${name}.png`, Buffer.from(data, 'base64'));
  }
  async saveHtml(name) {
    const doc = await this.eval(`'<!DOCTYPE html>\\n' + document.documentElement.outerHTML`);
    if (SECRETS.some((s) => doc.includes(s))) throw new Error(`token in the document ${name}`);
    RENDERED.push({ name, file: save(`html/${name}.html.txt`, doc), sha256: sha256(doc) });
  }
  async tabTo(until, limit = 40) {
    for (let i = 0; i < limit; i++) {
      await this.key('Tab');
      if (await this.eval(`(() => { const e = document.activeElement; return ${until}; })()`))
        return true;
    }
    return false;
  }
}
const isText = (text) => `e.innerText?.trim() === ${JSON.stringify(text)}`;
const comboState = (
  id,
) => `(() => { const b = document.getElementById(${JSON.stringify(id)}); if (!b) return null;
  const a = b.getAttribute('aria-activedescendant');
  return { expanded: b.getAttribute('aria-expanded'), focused: document.activeElement === b, value: b.innerText.trim(),
    active: a ? document.getElementById(a)?.innerText.trim() : null }; })()`;
async function chooseByKeys(page, id, label) {
  await page.eval(`document.getElementById(${JSON.stringify(id)}).focus()`);
  if ((await page.eval(comboState(id))).value.startsWith(label)) return true;
  await page.key('Enter');
  let guard = 0;
  while (!(await page.eval(comboState(id))).active?.startsWith(label) && guard++ < 15)
    await page.key('ArrowDown');
  await page.key('Enter');
  const s = await page.eval(comboState(id));
  return s.value.startsWith(label) && s.expanded === 'false';
}

// ---------- Nu ----------
function runVnu() {
  if (!args.vnu) {
    observe('Nu HTML Checker', 'not run: no --vnu');
    return;
  }
  const version = spawnSync(args.java, ['-jar', args.vnu, '--version'], { encoding: 'utf8' });
  const javaVersion = spawnSync(args.java, ['-version'], { encoding: 'utf8' });
  const run = spawnSync(
    args.java,
    ['-jar', args.vnu, '--format', 'json', '--html', ...RENDERED.map((d) => d.file)],
    {
      encoding: 'utf8',
      maxBuffer: 64 * 1024 * 1024,
    },
  );
  let messages;
  try {
    messages = JSON.parse(run.stderr || run.stdout).messages;
  } catch {
    check('Nu: output readable', false, String(run.stderr || run.error || '').slice(0, 300));
    return;
  }
  const errors = messages.filter((m) => m.type === 'error');
  const warnings = messages.filter((m) => m.subType === 'warning');
  save('w3c.json', {
    vnu: version.stdout.trim(),
    vnuSha256: sha256(readFileSync(args.vnu)),
    java: (javaVersion.stderr || javaVersion.stdout).split('\n')[0].trim(),
    documents: RENDERED.map(({ name, sha256: hash }) => ({ name, sha256: hash })),
    messages: messages.map((m) => ({ ...m, url: m.url?.split(/[\\/]/).pop() })),
  });
  check(
    `Nu: ${RENDERED.length} rendered documents, ${errors.length} errors (${warnings.length} warnings)`,
    errors.length === 0,
    errors
      .slice(0, 3)
      .map((e) => e.message)
      .join(' | '),
  );
}

// ---------- scenario ----------
async function scenario(browser, thao, hoa) {
  const before = (await api('GET', `/api/admin/conversations/${CONV}`, thao)).body.conversation;
  const accepted = before.currentProposal;
  const oldRequest = before.messages.findLast((m) => m.kind === 'bookingRequest').request;
  save('api/0-before.json', { accepted, request: oldRequest });

  // Hoa, keys only, in her own form opened for the thread.
  const customer = await browser.newPage(hoa);
  await customer.goto(
    `/yeu-cau?conversationId=${CONV}`,
    1280,
    `document.getElementById('yc-text') && [...document.querySelectorAll('input[name=extras]')].some(i => i.checked)`,
  );
  const prefill = await customer.eval(
    `[...document.querySelectorAll('input[name=extras]')].filter(i => i.checked).map(i => i.value)`,
  );
  check(
    'customer form: opens with the stored extras',
    sameList(prefill, oldRequest.extras),
    JSON.stringify(prefill),
  );
  await customer.eval(`(document.activeElement?.blur?.(), window.scrollTo(0, 0), true)`);
  const box = await customer.tabTo(`e.type === 'checkbox' && e.value === 'Thuê áo dài'`, 120);
  await customer.key(' ');
  const text = await customer.tabTo(`e.id === 'yc-text'`, 20);
  await customer.type('Em thuê thêm áo dài, giữ giờ đã chốt ạ.');
  const send = await customer.tabTo(isText('Gửi yêu cầu'), 10);
  check(
    'customer form: Thuê áo dài, the message and Gửi yêu cầu reached with Tab; nothing else edited',
    box && text && send,
  );
  await customer.shot('customer-form-before-send');
  await customer.saveHtml('customer-form-before-send');
  await customer.key('Enter');
  const left = await customer.waitFor(`!location.pathname.startsWith('/yeu-cau')`);
  check(
    'customer form: sends and returns to the chat',
    left,
    await customer.eval('location.pathname'),
  );
  await customer.shot('customer-chat-after-send');
  await customer.saveHtml('customer-chat-after-send');
  const sent = network.filter((n) => n.path === '/api/conversations/messages').at(-1);
  save('api/1-request-body.json', sent?.postData ? JSON.parse(sent.postData) : null);

  const after = (await api('GET', `/api/admin/conversations/${CONV}`, thao)).body.conversation;
  const newRequest = after.messages.findLast((m) => m.kind === 'bookingRequest').request;
  save('api/2-after-request.json', {
    currentProposal: after.currentProposal,
    request: newRequest,
    status: after.status,
  });
  const facts = (r) =>
    ['packageId', 'preferredStart', 'shootType', 'headcount'].map((k) => r[k] ?? null);
  check(
    'stored request: only Thuê áo dài added (package, time, shoot type, headcount unchanged)',
    sameList(newRequest.extras, [...oldRequest.extras, 'Thuê áo dài']) &&
      JSON.stringify(facts(oldRequest)) === JSON.stringify(facts(newRequest)),
    JSON.stringify({ old: oldRequest, new: newRequest }),
  );
  check(
    'agreement: the same proposal stays accepted, conversation Đã chốt lịch',
    after.currentProposal?.proposalId === accepted.proposalId &&
      after.currentProposal?.status === 'accepted' &&
      after.status === 'Đã chốt lịch',
    JSON.stringify({ status: after.status, proposal: after.currentProposal?.status }),
  );

  // Thảo, keys only on A1 at 1280 px.
  const admin = await browser.newPage(thao);
  await admin.goto(
    `/admin/hoi-thoai?conversationId=${CONV}`,
    1280,
    `document.querySelector('[role=log]') && document.querySelector('.a1-booking')`,
  );
  const picks = {};
  for (const [id, label] of Object.entries({
    'a1-makeup': 'Mai',
    'a1-shoot': 'Tuấn',
    'a1-edit': 'Tuấn',
  }))
    picks[id] = await chooseByKeys(admin, id, label);
  const toCreate = await admin.tabTo(isText('Tạo booking'), 15);
  const enabled = toCreate && (await admin.eval('!document.activeElement.disabled'));
  check(
    'admin: staff chosen with keys, Tạo booking reached and enabled',
    Object.values(picks).every(Boolean) && enabled,
    JSON.stringify(picks),
  );
  if (!enabled) return;
  await admin.key('Enter');
  const made = await admin.waitFor(
    `document.querySelector('.a1-success')?.innerText.includes('GS-')`,
  );
  await sleep(300);
  const shown = await admin.eval(`document.querySelector('.a1-success')?.innerText.trim()`);
  const code = shown?.match(/GS-\d+/)?.[0];
  check('admin: the booking code is shown', made && code, shown);
  await admin.shot('admin-after-create');
  await admin.saveHtml('admin-after-create');
  observe(
    'admin focus after Tạo booking (recorded only; #86 not merged)',
    await admin.eval(
      `(() => { const e = document.activeElement; return e === document.body ? 'body' : e.tagName.toLowerCase() + ' ' + (e.getAttribute('aria-label') || e.innerText || '').trim().slice(0, 40); })()`,
    ),
  );

  const booking = code
    ? (await api('GET', `/api/admin/bookings/${code}`, thao)).body?.booking
    : null;
  save('api/3-booking.json', booking);
  const expected = [
    ...accepted.extras.filter((x) => !COSTUMES.includes(x)),
    ...newRequest.extras.filter((x) => COSTUMES.includes(x)),
  ];
  check(
    'booking: extras = accepted non-costume extras + latest costume extras',
    booking && sameList(booking.extras, expected),
    JSON.stringify({ booking: booking?.extras, expected, accepted: accepted.extras }),
  );
  check(
    'booking: accepted price, deposit, makeupRequired, headcount and milestones kept; status Chờ cọc 30%',
    booking &&
      booking.price === accepted.price &&
      booking.deposit === Math.round((accepted.price * 0.3) / 1000) * 1000 &&
      booking.makeupRequired === accepted.makeupRequired &&
      (booking.headcount ?? null) === (accepted.headcount ?? null) &&
      milestones(booking.items) === milestones(accepted.items) &&
      booking.status === 'Chờ cọc 30%',
    JSON.stringify({
      price: booking?.price,
      deposit: booking?.deposit,
      makeup: booking?.makeupRequired,
      status: booking?.status,
    }),
  );
}

async function main() {
  for (const port of [PORT, CDP])
    if (!(await portFree(port))) throw new Error(`port ${port} is in use`);
  rmSync(OUT, { recursive: true, force: true });
  mkdirSync(OUT, { recursive: true });
  const preview = spawn(
    process.execPath,
    [
      join(args.client, 'node_modules/vite/bin/vite.js'),
      'preview',
      '--outDir',
      args.build,
      '--port',
      String(PORT),
      '--strictPort',
      '--host',
      '127.0.0.1',
    ],
    { cwd: args.client, stdio: 'ignore' },
  );
  const browser = new Browser();
  const env = { node: process.version, build: args.build };
  try {
    for (let i = 0; i < 150; i++) {
      try {
        if ((await fetch(BASE)).ok) break;
      } catch {
        await sleep(100);
      }
    }
    env.buildIndexSha256 = sha256(readFileSync(join(args.build, 'index.html')));
    const thao = await login('thao@gradstudio.test');
    const hoa = await login('hoa@gradstudio.test');
    const start = await api('GET', `/api/admin/conversations/${CONV}`, thao);
    const fresh =
      start.status === 200 &&
      start.body.conversation.currentProposal?.status === 'accepted' &&
      !start.body.conversation.bookingCode;
    check(`setup: ${CONV} accepted with no booking (fresh seed)`, fresh, start.status);
    if (!fresh) throw new Error('Run setup.mjs (fresh seed) and restart Express first');
    await browser.start();
    env.chrome = browser.version;
    await scenario(browser, thao, hoa);
  } catch (err) {
    check('run completed', false, err.stack ?? err.message);
  } finally {
    check('no page exceptions', exceptions.length === 0, exceptions.join(' | '));
    check('no request to another host', foreign.length === 0, foreign.slice(0, 5).join(' '));
    await browser.stop();
    preview.kill();
  }
  save(
    'network.json',
    network.map(({ method, path }) => ({ method, path })),
  );
  runVnu();
  const failed = results.filter((r) => !r.ok);
  save('results.json', {
    environment: env,
    passed: results.length - failed.length,
    total: results.length,
    results,
    observations,
    rendered: RENDERED.map(({ name, sha256: hash }) => ({ name, sha256: hash })),
  });
  console.info(`\n${results.length - failed.length}/${results.length} checks passed`);
  process.exitCode = failed.length ? 1 : 0;
}

main().catch((e) => {
  console.error(e);
  process.exit(2);
});
