/* global fetch, WebSocket */
import assert from 'node:assert/strict';
import { Buffer } from 'node:buffer';
import console from 'node:console';
import { mkdir, writeFile } from 'node:fs/promises';
import process from 'node:process';
import { setTimeout, clearTimeout } from 'node:timers';
import { URL } from 'node:url';

// Run against built Vite previews and a separate Chrome debugging profile on 9337.
// Every API response comes from the real mock or Express. Only mock mode queries
// are added by the browser harness; no application response is fabricated.
const target = process.argv[2] ?? 'mock';
assert.ok(['mock', 'express'].includes(target));
const base = target === 'mock' ? 'http://127.0.0.1:4174' : 'http://127.0.0.1:4173';
const output = new URL('./', import.meta.url);
const screenshots = new URL('../../screenshots/', import.meta.url);
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function connect(id) {
  const pages = await (await fetch('http://127.0.0.1:9337/json/list')).json();
  const page = pages.find((item) => (id ? item.id === id : item.type === 'page'));
  assert.ok(page, 'Chrome debugging page exists');
  const socket = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((resolve) => socket.addEventListener('open', resolve, { once: true }));
  let serial = 0;
  const pending = new Map();
  const exceptions = [];
  socket.addEventListener('message', ({ data }) => {
    const event = JSON.parse(data);
    if (event.id) {
      const request = pending.get(event.id);
      if (!request) return;
      clearTimeout(request.timer);
      pending.delete(event.id);
      if (event.error) request.reject(new Error(event.error.message));
      else request.resolve(event.result);
    } else if (event.method === 'Runtime.exceptionThrown') {
      exceptions.push(event.params.exceptionDetails.text);
    } else if (event.method === 'Fetch.requestPaused') {
      const local = ['localhost', '127.0.0.1'].includes(new URL(event.params.request.url).hostname);
      call(local ? 'Fetch.continueRequest' : 'Fetch.failRequest', {
        requestId: event.params.requestId,
        ...(local ? {} : { errorReason: 'BlockedByClient' }),
      }).catch((error) => exceptions.push(error.message));
    }
  });
  function call(method, params = {}) {
    return new Promise((resolve, reject) => {
      const id = ++serial;
      const timer = setTimeout(() => reject(new Error(`CDP timeout: ${method}`)), 15000);
      pending.set(id, { resolve, reject, timer });
      socket.send(JSON.stringify({ id, method, params }));
    });
  }
  async function evaluate(expression) {
    const reply = await call('Runtime.evaluate', {
      expression,
      awaitPromise: true,
      returnByValue: true,
    });
    if (reply.exceptionDetails) throw new Error(reply.exceptionDetails.text);
    return reply.result.value;
  }
  await call('Page.enable');
  await call('Runtime.enable');
  return { id: page.id, call, evaluate, exceptions, close: () => socket.close() };
}

let browser = await connect();
const fresh = await browser.call('Target.createTarget', { url: 'about:blank' });
await browser.call('Target.closeTarget', { targetId: browser.id });
browser.close();
browser = await connect(fresh.targetId);
const results = [];
async function waitFor(expression) {
  const until = Date.now() + 12000;
  while (Date.now() < until) {
    if (await browser.evaluate(expression)) return;
    await pause(40);
  }
  throw new Error(`Browser condition timed out: ${expression}`);
}
const section = `([...document.querySelectorAll('main section')].find(s=>s.querySelector(':scope > h2')?.textContent==='Tiến trình ảnh'))`;
async function navigate(path) {
  await browser.call('Page.navigate', { url: base + path });
}
async function mode(value) {
  await browser.evaluate(`sessionStorage.setItem('f7-gallery-mode',${JSON.stringify(value)})`);
}
async function snapshot(label, code = 'GS-1024') {
  const data = await browser.evaluate(`(()=>{
    const gallery=${section};
    const headings=[...document.querySelectorAll('main h2')].map(n=>n.innerText);
    const counts={booking:0,reminders:0,gallery:0,paymentPosts:0};
    for(const r of window.f7Requests??[]){
      if(r.method==='GET'&&r.path==='/api/bookings/${code}')counts.booking++;
      if(r.method==='GET'&&r.path==='/api/reminders')counts.reminders++;
      if(r.method==='GET'&&r.path==='/api/bookings/${code}/gallery')counts.gallery++;
      if(r.method==='POST'&&r.path==='/api/payments')counts.paymentPosts++;
    }
    return {width:innerWidth,scrollWidth:document.documentElement.scrollWidth,h1:document.querySelectorAll('h1').length,
      headings,core:['Lịch đã thống nhất','Nhắc lịch','Thanh toán','Lịch sử thanh toán'].every(h=>headings.includes(h)),
      galleryLoading:!!gallery?.querySelector('[data-loading]'),galleryError:!!gallery?.querySelector('[role=alert]'),
      galleryText:gallery?.innerText,mainErrors:document.querySelectorAll('main [role=alert]').length,
      counts,requests:window.f7Requests,text:document.querySelector('main')?.innerText};})()`);
  assert.equal(data.core, true, `${label}: core remains visible`);
  assert.equal(data.h1, 1, `${label}: one h1`);
  assert.ok(data.scrollWidth <= data.width, `${label}: no horizontal overflow`);
  if (code === 'GS-1024') {
    for (const amount of ['1.800.000', '540.000', '1.260.000'])
      assert.ok(data.text.includes(amount));
  }
  results.push({ label, ...data });
  return data;
}

async function mockApi(path, body, role = 'linh') {
  const response = await fetch('http://127.0.0.1:4318/api' + path, {
    method: body === undefined ? 'GET' : path.endsWith('/selection') ? 'PUT' : 'POST',
    headers: { Authorization: `Bearer token-u-${role}`, 'Content-Type': 'application/json' },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  assert.ok(response.ok, `Mock setup/read ${path}: ${response.status}`);
  return response.json();
}

const button = (text) =>
  `[...document.querySelectorAll('main button')].find(b=>b.textContent.trim().startsWith(${JSON.stringify(text)}))`;
async function doubleClick(text) {
  await browser.evaluate(
    `(()=>{const b=${button(text)};if(!b)throw Error('Button missing');b.click();b.click();})()`,
  );
}
async function finishMockPayment(code, type) {
  await waitFor(
    `location.pathname.startsWith('/thanh-toan-thu/') && !!${button('Thanh toán thành công')}`,
  );
  await doubleClick('Thanh toán thành công');
  await waitFor(
    `location.pathname.startsWith('/ket-qua-thanh-toan/') && !document.querySelector('main [data-loading]')`,
  );
  const calls = await browser.evaluate('window.f7Requests');
  const creates = calls.filter((r) => r.method === 'POST' && r.path === '/api/payments');
  const outcomes = calls.filter(
    (r) => r.method === 'POST' && /\/payments\/[^/]+\/result$/.test(r.path),
  );
  assert.equal(creates.length, 1);
  assert.equal(creates[0].status, 201);
  assert.equal(outcomes.length, 1);
  assert.equal(outcomes[0].status, 200);
  const { booking } = await mockApi('/bookings/' + code);
  assert.equal(
    booking.payments.filter((p) => p.type === type && p.status === 'Đã thanh toán').length,
    1,
  );
  assert.equal(booking.status, 'Đã đặt lịch');
  results.push({
    label: `double-click-${type}-applied-once`,
    code,
    creates,
    outcomes,
    bookingStatus: booking.status,
  });
}

async function instrument() {
  await browser.call('Fetch.enable', {
    patterns: [{ urlPattern: 'http*', requestStage: 'Request' }],
  });
  await browser.call('Page.addScriptToEvaluateOnNewDocument', {
    source: `window.f7Requests=[];const originalFetch=window.fetch;window.fetch=async(input,options)=>{
      let path=typeof input==='string'?new URL(input,location.href):null;
      if(path&&/^\\/api\\/bookings\\/[^/]+\\/gallery$/.test(path.pathname)){
        const mode=sessionStorage.getItem('f7-gallery-mode');
        if(['error','slow','empty'].includes(mode)){path.searchParams.set('mode',mode);input=path.pathname+path.search;}
      }
      const entry={path:path?.pathname??String(input),method:options?.method??'GET'};window.f7Requests.push(entry);
      try{const r=await originalFetch(input,options);entry.status=r.status;return r;}catch(error){entry.error=error.name;throw error;}
    };`,
  });
}

try {
  await mkdir(output, { recursive: true });
  await instrument();
  await navigate('/dang-nhap');
  await waitFor('!!document.querySelector("main")');
  await browser.evaluate(`(async()=>{
    const r=await fetch('/api/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:'linh@gradstudio.test',password:'demo1234'})});
    if(!r.ok)throw Error('Demo login failed');localStorage.setItem('gradstudio.token',(await r.json()).token);
  })()`);

  if (target === 'mock') {
    const existing = await fetch('http://127.0.0.1:4318/api/bookings/GS-1024', {
      headers: { Authorization: 'Bearer token-u-linh' },
    });
    if (existing.status === 404)
      await mockApi(
        '/admin/bookings',
        {
          conversationId: 'conv-linh-1024',
          assignments: { makeup: 'u-mai', shoot: 'u-tuan', edit: 'u-tuan' },
        },
        'thao',
      );
    else assert.equal(existing.status, 200);
  }

  for (const width of [360, 768, 1280]) {
    await browser.call('Emulation.setDeviceMetricsOverride', {
      width,
      height: 900,
      deviceScaleFactor: 1,
      mobile: false,
    });
    await mode(target === 'mock' ? 'error' : 'normal');
    await navigate('/lich-chup/GS-1024');
    await waitFor(`!!${section}?.querySelector('[role=alert]')`);
    const failure = await snapshot(`${target}-gallery-error`);
    assert.deepEqual(failure.counts, { booking: 1, reminders: 1, gallery: 1, paymentPosts: 0 });
    assert.equal(failure.mainErrors, 1);
    assert.ok(
      failure.requests.some(
        (r) => r.path.endsWith('/gallery') && r.status === (target === 'mock' ? 500 : 404),
      ),
    );
    const screenshot = await browser.call('Page.captureScreenshot', {
      format: 'png',
      captureBeyondViewport: true,
    });
    await writeFile(
      new URL(`f7-gallery-${target}-error-${width}.png`, screenshots),
      Buffer.from(screenshot.data, 'base64'),
    );
    await writeFile(
      new URL(`${target}-rendered-${width}.html.txt`, output),
      await browser.evaluate('document.documentElement.outerHTML'),
    );
    const ax = await browser.call('Accessibility.getFullAXTree');
    results.at(-1).landmarks = [
      ...new Set(
        ax.nodes
          .map((n) => n.role?.value)
          .filter((r) => ['banner', 'navigation', 'main', 'contentinfo'].includes(r)),
      ),
    ];

    await mode('normal');
    await browser.evaluate(`${section}.querySelector('button').click()`);
    if (target === 'mock') {
      await waitFor(`!!${section}?.querySelector('.f7-progress')`);
    } else {
      await waitFor(`!!${section}?.querySelector('[role=alert]')`);
    }
    const retry = await snapshot(`${target}-retry`);
    assert.deepEqual(retry.counts, { booking: 1, reminders: 1, gallery: 2, paymentPosts: 0 });

    if (target === 'mock') {
      await mode('slow');
      await navigate('/lich-chup/GS-1024');
      await waitFor(`!!${section}?.querySelector('[data-loading]')`);
      const slow = await snapshot('gallery-slow-core-visible');
      assert.equal(slow.galleryLoading, true);
      await waitFor(`!!${section}?.querySelector('.f7-progress')`);
      await snapshot('gallery-slow-complete');

      await mode('empty');
      await navigate('/lich-chup/GS-1024');
      await waitFor(`!!${section}?.querySelector('.f7-progress')`);
      const empty = await snapshot('gallery-empty-lists');
      assert.equal(empty.galleryError, false);

      await mode('normal');
      await navigate('/lich-chup/GS-1024');
      await waitFor(`!!${section}?.querySelector('.f7-progress')`);
      const normal = await snapshot('gallery-normal');
      assert.deepEqual(normal.counts, { booking: 1, reminders: 1, gallery: 1, paymentPosts: 0 });
    }
  }

  if (target === 'mock') {
    await mode('normal');
    await navigate('/lich-chup/GS-1020');
    await waitFor(`!!${section}?.querySelector('.f7-progress')`);
    assert.equal(await browser.evaluate(`!!${button('Thanh toán 70%')}`), false);
    const initial = (await mockApi('/bookings/GS-1020/gallery')).gallery;
    const chosen = [initial.previews[0].photoId];
    const eligible = await mockApi('/bookings/GS-1020/selection', { photoIds: chosen });
    assert.equal(eligible.gallery.canPayRemaining, true);

    await mode('error');
    await navigate('/lich-chup/GS-1020');
    await waitFor(`!!${section}?.querySelector('[role=alert]')`);
    await snapshot('remaining-eligibility-unknown-on-gallery-error', 'GS-1020');
    assert.equal(await browser.evaluate(`!!${button('Thanh toán 70%')}`), false);
    await mode('normal');
    await browser.evaluate(`${section}.querySelector('button').click()`);
    await waitFor(`!!${button('Thanh toán 70%')}`);

    // Keep this page stale while another tab actually pays the remaining amount.
    const stale = browser;
    const paymentTab = await browser.call('Target.createTarget', { url: 'about:blank' });
    browser = await connect(paymentTab.targetId);
    await instrument();
    await navigate('/lich-chup/GS-1020');
    await waitFor(`!!${button('Thanh toán 70%')}`);
    await doubleClick('Thanh toán 70%');
    await finishMockPayment('GS-1020', 'remaining');
    assert.deepEqual(browser.exceptions, []);
    await browser.call('Target.closeTarget', { targetId: paymentTab.targetId });
    browser.close();
    browser = stale;
    const before = (await mockApi('/bookings/GS-1020')).booking.payments.length;
    await doubleClick('Thanh toán 70%');
    await waitFor(`!!document.getElementById('booking-payment-error')`);
    const refused = await snapshot('server-refuses-stale-remaining-eligibility', 'GS-1020');
    const attempts = refused.requests.filter(
      (r) => r.method === 'POST' && r.path === '/api/payments',
    );
    assert.equal(attempts.length, 1);
    assert.equal(attempts[0].status, 409);
    assert.equal((await mockApi('/bookings/GS-1020')).booking.payments.length, before);

    await mode('error');
    await navigate('/lich-chup/GS-1024');
    await waitFor(`!!${section}?.querySelector('[role=alert]')`);
    await doubleClick('Thanh toán cọc 30%');
    await finishMockPayment('GS-1024', 'deposit');
    await navigate('/lich-chup/GS-1024');
    await waitFor(`!!${section}?.querySelector('[role=alert]')`);
    const paid = await snapshot('paid-deposit-and-reminder-visible-with-gallery-error');
    assert.ok(!paid.text.includes('Chưa có nhắc lịch cho GS-1024'));
    const reminders = (await mockApi('/reminders')).reminders.filter(
      (r) => r.bookingCode === 'GS-1024',
    );
    assert.equal(reminders.length, 1);

    await mode('slow');
    await navigate('/lich-chup/GS-1024');
    await waitFor(`!!${section}?.querySelector('[data-loading]')`);
    await mode('normal');
    await browser.evaluate(`document.querySelector('main a[href="/lich-chup"]').click()`);
    await waitFor(`!!document.querySelector('main a[href="/lich-chup/GS-1020"]')`);
    await browser.evaluate(`document.querySelector('main a[href="/lich-chup/GS-1020"]').click()`);
    await waitFor(`!!${section}?.querySelector('.f7-progress')`);
    await pause(2200);
    const latest = await snapshot('late-gallery-answer-does-not-replace-new-booking', 'GS-1020');
    assert.ok(latest.text.includes('Booking GS-1020'));
    assert.ok(!latest.text.includes('GS-1024'));
    assert.ok(
      latest.requests.some((r) => r.path === '/api/bookings/GS-1024/gallery' && r.status === 200),
    );
  }

  await mode('normal');
  await navigate('/lich-chup/GS-1022');
  await waitFor(`!!document.querySelector('main [role=alert]')`);
  const denied = await browser.evaluate(
    `({text:document.querySelector('main').innerText,requests:window.f7Requests})`,
  );
  assert.ok(denied.requests.some((r) => r.path === '/api/bookings/GS-1022' && r.status === 403));
  assert.equal(
    denied.requests.filter((r) => r.path.endsWith('/gallery') || r.path === '/api/reminders')
      .length,
    0,
  );
  results.push({ label: 'ownership-failure-does-not-request-associated-data', ...denied });
  assert.deepEqual(browser.exceptions, []);
} finally {
  await writeFile(
    new URL(`${target}-browser.json`, output),
    JSON.stringify(
      { checkedAt: new Date().toISOString(), target, results, exceptions: browser.exceptions },
      null,
      2,
    ) + '\n',
  );
  browser.close();
}
console.info(
  `${target}: ${results.length} browser observations passed; 360/768/1280, core visible, local retry, request counts and overflow checked.`,
);
