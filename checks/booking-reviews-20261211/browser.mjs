// Verification of the actual built app and isolated review demo, with browser-only failure
// injection. Node built-ins/CDP only, no package or production mock. Run once on an unreviewed,
// completed GS-1022. This run submits its review; reseed/reprepare the demo afterwards for Vy.
/* global process, console, fetch, WebSocket, Buffer, setTimeout, clearTimeout */
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';

const starEntryOnly = process.argv.includes('--star-entry');
const pr91 = process.argv.includes('--pr91');
const here = dirname(fileURLToPath(import.meta.url));
const out = pr91
  ? join(here, 'pr91', process.argv.includes('--red') ? 'red' : 'green')
  : starEntryOnly
    ? join(here, 'star-entry')
    : here;
mkdirSync(out, { recursive: true });
const base =
  process.env.REVIEW_QA_BASE || (pr91 ? 'http://127.0.0.1:5189' : 'http://127.0.0.1:5187');
const profile = mkdtempSync(join(tmpdir(), 'gradstudio-reviews-chrome-'));
const chrome = spawn(
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  [
    '--headless=new',
    '--disable-gpu',
    '--no-first-run',
    '--no-default-browser-check',
    '--remote-debugging-port=9337',
    `--user-data-dir=${profile}`,
    'about:blank',
  ],
  { windowsHide: true, stdio: 'ignore' },
);
let socket;
const results = [];
const failures = [];
let id = 0;
const pending = new Map();
let policy = 'none';
let held;
let postCount = 0;
let getFailure = false;
function check(name, ok, details = {}) {
  results.push({ name, ok: Boolean(ok), ...details });
  assert.ok(ok, name);
  console.info(`PASS ${name}`);
}
function rpc(method, params = {}) {
  const seq = ++id;
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      pending.delete(seq);
      reject(new Error(`CDP timeout: ${method}`));
    }, 15000);
    pending.set(seq, {
      resolve: (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      reject: (error) => {
        clearTimeout(timer);
        reject(error);
      },
    });
    socket.send(JSON.stringify({ id: seq, method, params }));
  });
}
async function evaluate(expression) {
  const r = await rpc('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw new Error(`Browser evaluation failed: ${r.exceptionDetails.text}`);
  return r.result.value;
}
async function wait(expression) {
  const end = Date.now() + 12000;
  while (Date.now() < end) {
    try {
      if (await evaluate(`Boolean(${expression})`)) return;
    } catch {
      /* navigation */
    }
    await sleep(80);
  }
  throw new Error(`Browser condition timed out: ${expression}`);
}
const failResponse = (requestId) =>
  rpc('Fetch.fulfillRequest', {
    requestId,
    responseCode: 500,
    responseHeaders: [{ name: 'Content-Type', value: 'application/json' }],
    body: Buffer.from(
      JSON.stringify({ error: { code: 'INTERNAL', message: 'Có lỗi xảy ra, vui lòng thử lại.' } }),
    ).toString('base64'),
  });
async function paused(event) {
  const { requestId, request } = event;
  if (request.method === 'POST') {
    postCount++;
    if (starEntryOnly) return failResponse(requestId);
    if (policy === 'post-error') return failResponse(requestId);
    if (policy === 'hold-post') {
      held = requestId;
      return;
    }
  }
  if (request.method === 'GET' && policy === 'get-error' && !getFailure) {
    getFailure = true;
    return failResponse(requestId);
  }
  return rpc('Fetch.continueRequest', { requestId });
}
async function shot(name) {
  const r = await rpc('Page.captureScreenshot', { format: 'png' });
  writeFileSync(join(out, `${name}.png`), Buffer.from(r.data, 'base64'));
  const html = await evaluate(`'<!doctype html>\\n' + document.documentElement.outerHTML`);
  assert.ok(!html.includes('Bearer ') && !html.includes('gradstudio.token'));
  writeFileSync(join(out, `${name}.html.txt`), html);
}
async function key(name, shift = false) {
  const codes = { Tab: 9, Escape: 27 };
  for (const type of ['rawKeyDown', 'keyUp'])
    await rpc('Input.dispatchKeyEvent', {
      type,
      key: name,
      code: name,
      windowsVirtualKeyCode: codes[name],
      modifiers: shift ? 8 : 0,
    });
}
try {
  let target;
  for (let tries = 0; tries < 100; tries++) {
    try {
      target = await (
        await fetch('http://127.0.0.1:9337/json/new?about:blank', { method: 'PUT' })
      ).json();
      break;
    } catch {
      await sleep(100);
    }
  }
  assert.ok(target?.webSocketDebuggerUrl);
  socket = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    socket.onopen = resolve;
    socket.onerror = reject;
  });
  socket.onmessage = (event) => {
    const message = JSON.parse(event.data);
    if (message.id) {
      const item = pending.get(message.id);
      if (!item) return;
      pending.delete(message.id);
      if (message.error) item.reject(new Error(message.error.message));
      else item.resolve(message.result);
    } else if (message.method === 'Fetch.requestPaused') {
      paused(message.params).catch((error) => failures.push(error.message));
    } else if (message.method === 'Runtime.exceptionThrown') {
      failures.push(message.params.exceptionDetails.text);
    }
  };
  await rpc('Page.enable');
  await rpc('Runtime.enable');
  await rpc('Page.navigate', { url: `${base}/dang-nhap` });
  await wait('document.querySelector("input")');
  const signedIn = await evaluate(`(async () => {
    const r = await fetch('/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: 'an@gradstudio.test', password: 'demo1234' }) });
    const data = await r.json(); if (r.status === 200) localStorage.setItem('gradstudio.token', data.token); return r.status;
  })()`);
  check('Sign in as existing An account', signedIn === 200);
  if (pr91) {
    const cancelled = await evaluate(`(async () => {
      const login = await fetch('/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: 'thao@gradstudio.test', password: 'demo1234' }) });
      const { token } = await login.json();
      const response = await fetch('/api/admin/bookings/GS-1023/cancel', { method: 'POST', headers: { Authorization: 'Bearer ' + token } });
      return { status: response.status, body: await response.json() };
    })()`);
    check(
      'Prepare cancelled booking through Admin API',
      cancelled.status === 200 && cancelled.body.booking.status === 'Đã hủy',
    );
    for (const width of [360, 768, 1280]) {
      await rpc('Emulation.setDeviceMetricsOverride', {
        width,
        height: 1000,
        deviceScaleFactor: 1,
        mobile: false,
      });
      await rpc('Page.navigate', { url: `${base}/lich-chup/GS-1023` });
      await wait('document.querySelector(".f7-grid")');
      await wait('!document.querySelector(".booking-review-card .async-loading")');
      await sleep(400);
      await shot(`cancelled-${width}`);
      check(
        `${width}: cancelled booking keeps its detail and has no review invitation`,
        await evaluate(
          `document.body.textContent.includes('Đã hủy') && !document.querySelector('.booking-review-card')`,
        ),
      );
      check(
        `${width}: cancelled detail has no horizontal scroll`,
        await evaluate('document.documentElement.scrollWidth <= innerWidth'),
      );
      await rpc('Page.reload');
      await wait('document.querySelector(".f7-grid")');
      check(
        `${width}: reloading cancelled booking does not restore the invitation`,
        await evaluate(`!document.querySelector('.booking-review-card')`),
      );
    }
  }
  await rpc('Fetch.enable', {
    patterns: [{ urlPattern: '*/api/bookings/GS-1022/review', requestStage: 'Request' }],
  });
  if (starEntryOnly) {
    for (const width of [360, 768, 1280]) {
      await rpc('Emulation.setDeviceMetricsOverride', {
        width,
        height: 1000,
        deviceScaleFactor: 1,
        mobile: false,
      });
      await rpc('Page.navigate', { url: `${base}/lich-chup/GS-1022` });
      await wait('document.querySelector(".booking-review-empty")');
      check(
        `${width}: five labelled star buttons are available`,
        await evaluate(
          `document.querySelectorAll('.booking-review-empty button[aria-label^="Đánh giá "]').length === 5`,
        ),
      );
      const spacing = await evaluate(`(() => {
        const grid = document.querySelector('.f7-grid');
        const review = document.querySelector('.booking-review-card');
        const cards = [...grid.querySelector('.f7-stack').children];
        return { reviewGap: review.getBoundingClientRect().top - grid.getBoundingClientRect().bottom,
          cardGap: cards[1].getBoundingClientRect().top - cards[0].getBoundingClientRect().bottom };
      })()`);
      check(
        `${width}: review spacing matches the existing card spacing`,
        Math.abs(spacing.reviewGap - spacing.cardGap) < 1,
        { spacing },
      );
      check(
        `${width}: no horizontal scroll`,
        await evaluate('document.documentElement.scrollWidth <= innerWidth'),
      );
      for (const rating of [3, 1, 5, 2, 4]) {
        await evaluate(
          `(() => { const b = document.querySelector('.booking-review-empty button[aria-label="Đánh giá ${rating} sao"]'); b.scrollIntoView({block:'center'}); b.focus(); b.click(); })()`,
        );
        await wait('document.querySelector(".booking-review-dialog:modal")');
        check(
          `${width}: selecting ${rating} opens the dialog with the same rating`,
          await evaluate(
            `document.querySelector('.booking-review-dialog input[value="${rating}"]').checked && document.querySelectorAll('.booking-review-dialog input:checked').length === 1`,
          ),
        );
        if (rating === 3) {
          await shot(`star-entry-modal-${width}`);
          check(
            `${width}: prefilled modal fits the viewport`,
            await evaluate(
              `(() => { const d = document.querySelector('.booking-review-dialog'); return d.scrollWidth <= d.clientWidth; })()`,
            ),
          );
        }
        check(`${width}: opening with ${rating} stars does not submit`, postCount === 0);
        await key('Escape');
        await wait('!document.querySelector(".booking-review-dialog")');
        check(
          `${width}: closing returns focus to the ${rating}-star button`,
          await evaluate(
            `document.activeElement.getAttribute('aria-label') === 'Đánh giá ${rating} sao'`,
          ),
        );
      }
      await evaluate(
        `document.querySelector('.booking-review-empty .cu-button').focus(); document.querySelector('.booking-review-empty .cu-button').click()`,
      );
      await wait('document.querySelector(".booking-review-dialog:modal")');
      check(
        `${width}: the write-review button keeps its original unselected entry`,
        await evaluate(
          `document.querySelectorAll('.booking-review-dialog input:checked').length === 0`,
        ),
      );
      await key('Escape');
      await wait('!document.querySelector(".booking-review-dialog")');
      check(
        `${width}: closing returns focus to the write-review button`,
        await evaluate(`document.activeElement.textContent === 'Viết đánh giá'`),
      );
      const ax = await rpc('Accessibility.getFullAXTree');
      check(
        `${width}: each star action has a distinct accessible name`,
        ax.nodes.filter(
          (n) => n.role?.value === 'button' && /^Đánh giá [1-5] sao$/.test(n.name?.value),
        ).length === 5,
      );
      await evaluate(
        `document.querySelector('.booking-review-card').scrollIntoView({block:'center'})`,
      );
      await shot(`star-entry-card-${width}`);
    }
    check('No review POST was sent', postCount === 0);
    check('No JavaScript runtime exceptions', failures.length === 0, { failures });
  } else {
    for (const width of [360, 768, 1280]) {
      await rpc('Emulation.setDeviceMetricsOverride', {
        width,
        height: 1000,
        deviceScaleFactor: 1,
        mobile: false,
      });
      policy = width === 360 ? 'get-error' : 'none';
      await rpc('Page.navigate', { url: `${base}/lich-chup/GS-1022` });
      if (width === 360) {
        await wait('document.querySelector(".booking-review-card .async-error")');
        check(
          'Review GET error leaves booking details visible',
          await evaluate(
            `Boolean(document.querySelector('h1') && [...document.querySelectorAll('h2')].some(e => e.textContent === 'Lịch sử thanh toán'))`,
          ),
        );
        await evaluate(
          `document.querySelector('.booking-review-card .async-error button').click()`,
        );
      }
      await wait('document.querySelector(".booking-review-empty button")');
      check(
        `${width}: no page horizontal scroll`,
        await evaluate('document.documentElement.scrollWidth <= innerWidth'),
      );
      await evaluate(
        `document.querySelector('.booking-review-card').scrollIntoView({block:'center'})`,
      );
      await shot(`review-empty-${width}`);
      await evaluate(`document.querySelector('.booking-review-empty .cu-button').click()`);
      await wait('document.querySelector("dialog.booking-review-dialog:modal")');
      const before = postCount;
      await evaluate(
        `document.querySelector('.booking-review-dialog button[type=submit]').click()`,
      );
      check(
        `${width}: empty form validates without POST`,
        postCount === before &&
          (await evaluate(
            'document.querySelectorAll(".booking-review-dialog .booking-review-error").length >= 2',
          )),
      );
      await evaluate(
        `document.querySelector('.booking-review-dialog input[value="5"]').click(); document.querySelector('.booking-review-dialog textarea').focus()`,
      );
      const draft = `Ảnh đẹp, studio tư vấn nhiệt tình. Kiểm tra ${width}.`;
      await rpc('Input.insertText', { text: draft });
      check(
        `${width}: modal fits and radio targets are accessible`,
        await evaluate(`(() => {
      const d = document.querySelector('.booking-review-dialog');
      return d.scrollWidth <= d.clientWidth && [...d.querySelectorAll('.booking-review-star')].every(e => e.getBoundingClientRect().height >= 44 && e.getBoundingClientRect().width >= 44);
    })()`),
      );
      await shot(`review-modal-${width}`);
      const modalAx = await rpc('Accessibility.getFullAXTree');
      check(
        `${width}: dialog and star controls have accessible names`,
        modalAx.nodes.some(
          (n) => n.role?.value === 'dialog' && n.name?.value === 'Đánh giá buổi chụp',
        ) &&
          modalAx.nodes.filter((n) => n.role?.value === 'radio' && /sao$/.test(n.name?.value))
            .length === 5,
      );
      await evaluate(
        `document.querySelector('.booking-review-dialog button[type=submit]').focus()`,
      );
      await key('Tab');
      check(
        `${width}: keyboard focus stays in modal`,
        await evaluate(`document.activeElement.getAttribute('aria-label') === 'Đóng đánh giá'`),
      );
      policy = 'post-error';
      await evaluate(
        `document.querySelector('.booking-review-dialog button[type=submit]').click()`,
      );
      await wait('document.querySelector(".booking-review-dialog [role=alert]")');
      check(
        `${width}: failed POST preserves draft and rating`,
        await evaluate(
          `document.querySelector('.booking-review-dialog textarea').value === ${JSON.stringify(draft)} && document.querySelector('.booking-review-dialog input[value="5"]').checked`,
        ),
      );
      policy = 'hold-post';
      held = null;
      const oldCount = postCount;
      await evaluate(
        `document.querySelector('.booking-review-dialog form').requestSubmit(); document.querySelector('.booking-review-dialog form').requestSubmit()`,
      );
      for (let i = 0; !held && i < 100; i++) await sleep(20);
      check(
        `${width}: in-flight guard sends one POST and disables actions`,
        held &&
          postCount === oldCount + 1 &&
          (await evaluate(
            `document.querySelector('.booking-review-dialog button[type=submit]').disabled && document.querySelector('.booking-review-close').disabled`,
          )),
      );
      await failResponse(held);
      held = null;
      await wait(
        'document.querySelector(".booking-review-dialog button[type=submit]:not(:disabled)")',
      );
      await key('Escape');
      await wait('!document.querySelector(".booking-review-dialog")');
      check(
        `${width}: Escape restores the write-review trigger`,
        await evaluate(`document.activeElement.textContent === 'Viết đánh giá'`),
      );
    }
    policy = 'none';
    await evaluate(`document.querySelector('.booking-review-empty .cu-button').click()`);
    await wait('document.querySelector(".booking-review-dialog:modal")');
    await evaluate(
      `document.querySelector('.booking-review-dialog input[value="5"]').click(); document.querySelector('.booking-review-dialog textarea').focus()`,
    );
    await rpc('Input.insertText', {
      text: 'Ảnh đẹp, studio tư vấn nhiệt tình và giao ảnh đúng hẹn.',
    });
    await evaluate(`document.querySelector('.booking-review-dialog button[type=submit]').click()`);
    await wait('document.querySelector(".booking-review-saved")');
    check(
      'Actual POST persists a review and focuses its heading',
      await evaluate(
        `document.activeElement.id === 'booking-review-heading' && !document.querySelector('.booking-review-dialog')`,
      ),
    );
    await shot('review-saved-1280');
    await rpc('Page.reload');
    await wait('document.querySelector(".booking-review-saved")');
    check(
      'Reload retains saved text and removes the create action',
      await evaluate(
        `document.querySelector('.booking-review-text').textContent === 'Ảnh đẹp, studio tư vấn nhiệt tình và giao ảnh đúng hẹn.' && !document.querySelector('.booking-review-empty button')`,
      ),
    );
    const publicFields = await evaluate(
      `(async () => { const d = await (await fetch('/api/reviews')).json(); return Object.keys(d.reviews[0]).sort(); })()`,
    );
    check(
      'Public API exposes only approved fields',
      JSON.stringify(publicFields) ===
        JSON.stringify(['authorName', 'createdAt', 'rating', 'reviewId', 'serviceId', 'text']),
    );
    const ax = await rpc('Accessibility.getFullAXTree');
    check(
      'Accessibility tree contains one main landmark',
      ax.nodes.filter((n) => n.role?.value === 'main').length === 1,
    );
    check('No JavaScript runtime exceptions', failures.length === 0, { failures });
  }
} catch (error) {
  failures.push(error.message);
  console.error(error.message);
  process.exitCode = 1;
} finally {
  mkdirSync(out, { recursive: true });
  writeFileSync(
    join(out, 'browser-results.json'),
    JSON.stringify(
      {
        base,
        results,
        failures,
        note: starEntryOnly
          ? 'Read-only star-entry checks against the real built app/API. Any unexpected POST is blocked in this browser; no review or demo database is changed.'
          : 'Real built app/API; read/write error responses and request holding injected only in this browser via CDP. Demo must be reseeded/reprepared after this run.',
      },
      null,
      2,
    ) + '\n',
  );
  try {
    await rpc('Browser.close');
  } catch {
    /* Chrome may close before acknowledging */
  }
  socket?.close();
  chrome.kill();
  await sleep(1000);
  if (
    dirname(resolve(profile)) === resolve(tmpdir()) &&
    profile.startsWith(join(tmpdir(), 'gradstudio-reviews-chrome-'))
  ) {
    try {
      rmSync(profile, { recursive: true, force: true, maxRetries: 3, retryDelay: 200 });
    } catch {
      console.warn('Temporary Chrome profile remains in the OS temp directory.');
    }
  }
}
