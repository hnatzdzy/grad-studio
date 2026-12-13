/* global window, URL, location, MutationObserver, document */
import assert from 'node:assert/strict';

// Run with the customer bell browser suite on a fresh, disposable Express seed.
// Observe the first render before /auth/me settles, including requests that get cancelled.
function observeShell() {
  window.probe = { headers: 0, mains: 0, requests: [] };
  const original = window.fetch;
  window.fetch = function (input, options) {
    const path = new URL(input.url ?? input, location.href).pathname;
    if (path.startsWith('/api/')) window.probe.requests.push(path);
    return original.call(this, input, options);
  };
  new MutationObserver((records) => {
    for (const record of records) {
      for (const node of record.addedNodes) {
        if (node.nodeType !== 1) continue;
        for (const tag of ['header', 'main']) {
          const selector = tag + '.pub-' + tag;
          if (node.matches(selector) || node.querySelector(selector)) window.probe[tag + 's']++;
        }
      }
    }
  }).observe(document, { childList: true, subtree: true });
}

export async function checkHeader({ base, rpc, evaluate, wait, key, results }) {
  const { identifier } = await rpc('Page.addScriptToEvaluateOnNewDocument', {
    source: '(' + observeShell.toString() + ')()',
  });
  async function visit(path) {
    await evaluate('window.leaving = true');
    await rpc('Page.navigate', { url: base + path });
    await wait(
      '!window.leaving && window.probe && document.querySelector(".customer-unread-count")',
    );
  }
  for (const width of [360, 768, 1280]) {
    function record(name, ok, details) {
      results.push({ name: width + ': ' + name, ok, details });
    }
    await rpc('Emulation.setDeviceMetricsOverride', {
      width,
      height: 950,
      deviceScaleFactor: 1,
      mobile: width === 360,
    });
    for (const path of ['/', '/goi', '/goi/pkg-ky-yeu']) {
      await visit(path);
      await wait('document.querySelector("main h1")');
      const { headers, mains, requests } = await evaluate('window.probe');
      const count = (url) => requests.filter((item) => item === url).length;
      const packageCount = count('/api/catalogue/packages/pkg-ky-yeu');
      record(path + ' keeps the original header and main', headers === 1 && mains === 1, {
        headers,
        mains,
      });
      record(
        path + ' loads each resource once',
        count('/api/catalogue') === 1 &&
          count('/api/auth/me') === 1 &&
          count('/api/customer/notifications') === 1 &&
          packageCount === (path.includes('pkg-') ? 1 : 0),
        requests,
      );
    }

    for (const selector of ['.customer-account-menu', '.customer-notifications']) {
      await evaluate(`document.querySelector('${selector} summary').focus()`);
      await key('Enter');
      await wait(`document.querySelector('${selector}').open`);
      const last = selector === '.customer-account-menu' ? 'button' : '.customer-all-notices';
      await evaluate(`document.querySelector('${selector} ${last}').focus()`);
      await key('Tab');
      const closed = await evaluate(`!document.querySelector('${selector}').open`);
      const outside = await evaluate(`(() => {
        window.tabTarget = document.activeElement;
        return window.tabTarget !== document.body && !document.querySelector('${selector}').contains(window.tabTarget);
      })()`);
      await key('Escape');
      record(selector + ' closes on Tab out', outside && closed);
      record(
        selector + ' Escape preserves outside focus',
        outside && (await evaluate('document.activeElement === window.tabTarget')),
      );
    }

    await visit('/chon-anh/GS-1020');
    await wait('document.querySelector(".cu-g-check:enabled")');
    await evaluate('document.querySelector(".cu-g-check").click()');
    await wait('document.querySelector(".cu-g-check:checked")');
    const height = await evaluate('document.querySelector("header").offsetHeight');
    await rpc('Emulation.setTouchEmulationEnabled', { enabled: true });
    for (const selector of ['.customer-notifications', '.customer-account-menu']) {
      const point = await evaluate(`(() => {
        const rect = document.querySelector('${selector} summary').getBoundingClientRect();
        return { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 };
      })()`);
      await rpc('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] });
      await rpc('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await wait(`document.querySelector('${selector}').open`);
      record(
        'F9 ' + selector + ' touch keeps header height and page width',
        await evaluate(
          `document.querySelector('header').offsetHeight === ${height} && document.documentElement.scrollWidth <= innerWidth`,
        ),
      );
      await key('Escape');
    }
    await rpc('Emulation.setTouchEmulationEnabled', { enabled: false });
    record(
      'F9 retains draft and one gallery load',
      await evaluate(`
      document.querySelector('.cu-g-check').checked &&
      window.probe.requests.filter(p => p.endsWith('/gallery')).length === 1`),
    );
  }
  await visit('/thong-bao');
  await rpc('Page.removeScriptToEvaluateOnNewDocument', { identifier });
  const failures = results.filter((test) => !test.ok);
  assert.equal(failures.length, 0, failures.map((test) => test.name).join(', '));
}
