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
    if (x.exceptionDetails) throw Error(x.exceptionDetails.text + ' in ' + expression.slice(0, 80));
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
  async function key(name, code) {
    for (const type of ['keyDown', 'keyUp'])
      await rpc('Input.dispatchKeyEvent', {
        type,
        key: name,
        code: name,
        windowsVirtualKeyCode: code,
        ...(type === 'keyDown' && name === 'Enter' ? { text: '\r' } : {}),
      });
  }
  const enter = () => key('Enter', 13);
  const escape = () => key('Escape', 27);
  const frame = () =>
    evaluate(
      'new Promise(done => requestAnimationFrame(() => requestAnimationFrame(() => done(true))))',
    );
  // Every word of every dialog button stays on one line, so no word is cut in two.
  const unbroken = `(()=>{const r=document.createRange();return [...document.querySelectorAll('dialog[open] .gcal-actions .button')].every(b=>[...b.textContent.matchAll(/\\S+/gu)].every(m=>{r.setStart(b.firstChild,m.index);r.setEnd(b.firstChild,m.index+m[0].length);return r.getClientRects().length===1}))})()`;
  const measure =
    '(()=>{const d=document.querySelector("dialog[open]");const r=d.getBoundingClientRect();return {page:document.documentElement.scrollWidth-innerWidth,dialog:d.scrollWidth-d.clientWidth,right:Math.round(r.right-innerWidth),wide:[...d.querySelectorAll("*")].filter(e=>e.getBoundingClientRect().right>r.right).slice(0,3).map(e=>e.tagName+"."+e.className),small:[...d.querySelectorAll("button,a")].filter(b=>b.getBoundingClientRect().height<44).map(b=>b.textContent.trim()||b.ariaLabel)}})()';
  const fits = async (label) => {
    const m = await evaluate(measure);
    check(
      m.page <= 0 && m.dialog <= 0 && m.right <= 0 && !m.wide.length && !m.small.length,
      label + ' ' + JSON.stringify(m),
    );
  };
  // The dialog layout Vy asked for: title left and X right on one row with no gap above them,
  // the actions bottom right with the secondary action on the left.
  const layout = `(()=>{const d=document.querySelector("dialog[open]"),cs=getComputedStyle(d),dr=d.getBoundingClientRect(),h=d.querySelector("h2").getBoundingClientRect(),x=d.querySelector(".f7-provider-close").getBoundingClientRect(),acts=[...d.querySelectorAll(".gcal-actions > *")].map(e=>e.getBoundingClientRect()),bar=d.offsetWidth-d.clientWidth-parseFloat(cs.borderLeftWidth)-parseFloat(cs.borderRightWidth),inner={top:dr.top+parseFloat(cs.borderTopWidth)+parseFloat(cs.paddingTop),right:dr.right-parseFloat(cs.borderRightWidth)-bar-parseFloat(cs.paddingRight)};return {titleLeftOfX:h.right<=x.left+1,sameRow:Math.abs((h.top+h.bottom)/2-(x.top+x.bottom)/2)<=1,below:x.top>=h.bottom-1,topGap:Math.round(Math.min(h.top,x.top)-inner.top),xRight:Math.round(inner.right-x.right),actRight:acts.length?Math.round(inner.right-acts.at(-1).right):0,order:acts.length<2||acts[0].left<acts[1].left||acts[0].top<acts[1].top}})()`;
  const dialogLayout = async (label, enlarged) => {
    const m = await evaluate(layout);
    check(
      (m.titleLeftOfX || (enlarged && m.below)) &&
        (m.sameRow || (enlarged && m.below)) &&
        Math.abs(m.topGap) <= 1 &&
        Math.abs(m.xRight) <= 1 &&
        Math.abs(m.actRight) <= 1 &&
        m.order,
      label + ' dialog layout ' + JSON.stringify(m),
    );
  };
  const dialogHas = (text) =>
    evaluate(
      `!!document.querySelector('dialog[open]')?.textContent.includes(${JSON.stringify(text)})`,
    );
  const clickText = (text) =>
    evaluate(
      `[...document.querySelectorAll('dialog[open] button')].find(b=>b.textContent.trim()===${JSON.stringify(text)}).click()`,
    );
  const doubleClickText = (text) =>
    evaluate(
      `(()=>{const b=[...document.querySelectorAll('dialog[open] button')].find(x=>x.textContent.trim()===${JSON.stringify(text)});b.click();b.click()})()`,
    );
  const linkText = 'document.querySelector(".gcal-link").textContent.trim()';
  // Beside the map link: both logos at 24 px, no frame, side by side with a thin line when the
  // card is wide enough (32rem), stacked on two lines otherwise.
  const rowCheck = `(()=>{const bar=document.querySelector(".f7-link-bar"),rem=parseFloat(getComputedStyle(document.documentElement).fontSize),items=[...bar.querySelectorAll(".f7-link-row > *")].map(e=>e.getBoundingClientRect()),logos=[...bar.querySelectorAll(".gcal-logo")].map(e=>Math.round(e.getBoundingClientRect().width/rem*16)),link=document.querySelector(".gcal-link"),map=document.querySelector(".f7-map-link"),wide=bar.clientWidth>=25*rem,sep=getComputedStyle(items.length>1?bar.querySelector(".f7-link-row > * + *"):link,"::before").content,center=(bar.getBoundingClientRect().left+bar.getBoundingClientRect().right)/2,mid=(Math.min(...items.map(i=>i.left))+Math.max(...items.map(i=>i.right)))/2;return {logos,wide,sameRow:items.length<2||Math.abs(items[0].top-items[1].top)<items[0].height/2,stacked:items.length<2||items[1].top>=items[0].bottom-1,sep,frame:[link,map].map(e=>e&&getComputedStyle(e).borderTopWidth),centered:Math.abs(mid-center)<=2,color:getComputedStyle(link).color,page:document.documentElement.scrollWidth-innerWidth}})()`;
  const checkRow = async (label, expectMap, expectWide) => {
    const m = await evaluate(rowCheck);
    const two = expectMap;
    check(
      m.logos.length === (two ? 2 : 1) &&
        m.logos.every((w) => w >= 20 && w <= 24) &&
        m.frame.every((w) => w === '0px' || w === null) &&
        m.centered &&
        m.page <= 0 &&
        (!two || (m.wide ? m.sameRow && m.sep === '""' : m.stacked)) &&
        (!two || !expectWide || m.wide),
      label + ' link row ' + JSON.stringify(m),
    );
  };

  await rpc('Page.addScriptToEvaluateOnNewDocument', {
    source: `
localStorage.setItem('gradstudio.token',sessionStorage.getItem('as')||'token-u-linh');
const realFetch=window.fetch;
window.requests=0;
window.fetch=async(url,opt={})=>{
 const path=String(url);
 if(path==='/api/bookings/GS-1024'){const r=await realFetch('/api/bookings/GS-1020',opt);const j=await r.json();j.booking={...j.booking,code:'GS-1024',status:'Chờ cọc 30%',payments:[]};return Response.json(j)}
 const sleep=ms=>new Promise(r=>setTimeout(r,ms));
 if(path==='/api/calendar/connection/confirm'){
  await sleep(150);
  if(sessionStorage.getItem('confirmError'))return Response.json({error:{code:'INVALID_STATUS',message:'Lần kết nối này thuộc tài khoản khác và đã bị hủy.'}},{status:409});
  sessionStorage.setItem('calsync','1');window.confirms=(window.confirms||0)+1;
  return Response.json({connected:true});
 }
 if(path==='/api/calendar/connection'){
  if(opt.method==='DELETE'){sessionStorage.removeItem('calsync');sessionStorage.removeItem('calstate');return Response.json({connected:false,revoke:'failed'})}
  if(opt.method==='POST'){
   window.posts=(window.posts||0)+1;
   const [delay,url]=(window.postPlan||[]).shift()||[150,'/lich-chup?google-calendar=confirm'];
   await sleep(delay);
   return Response.json({url:location.origin+url});
  }
  if(window.slowGet)await sleep(window.slowGet);
  if(sessionStorage.getItem('u1fail'))return Response.json({error:{code:'INTERNAL',message:'Lỗi'}},{status:500});
  return Response.json({configured:true,connected:sessionStorage.getItem('calsync')==='1',reconnectRequired:false});
 }
 if(path.endsWith('/calendar-sync/retry')){
  window.requests++;await new Promise(r=>setTimeout(r,150));window.retried=true;
  return Response.json({status:'pending'},{status:202});
 }
 if(path.endsWith('/calendar-sync')){
  if(window.slowGet)await sleep(window.slowGet);
  if(sessionStorage.getItem('calsync')!=='1')return Response.json({status:null});
  const state=sessionStorage.getItem('calstate');
  if(state==='pending')return Response.json({status:window.deliver?'synced':'pending'});
  if(state)return Response.json({status:state});
  if(window.retried)return Response.json({status:window.deliver?'synced':'pending'});
  return Response.json({status:sessionStorage.getItem('calerr')==='1'?'error':null});
 }
 return realFetch(url,opt);
};
`,
  });
  const go = async (path) => {
    await rpc('Page.navigate', { url: base + path });
    await wait(
      `location.pathname==='${path}' && document.querySelector('.gcal-link:not([aria-disabled=true])')`,
    );
  };

  // [viewport width, root font size in px, device scale]: text enlarged to 200%, and browser
  // zoom 200% (half the CSS width at twice the pixel density).
  const cases = [
    [360, 16, 1],
    [360, 32, 1],
    [768, 16, 1],
    [768, 32, 1],
    [1280, 16, 1],
    [1280, 32, 1],
    [640, 16, 2],
    [384, 16, 2],
    [320, 16, 2],
  ];
  for (const [width, font, scale] of cases) {
    const label = `${width}px ${font}px${scale > 1 ? ' zoom 200%' : ''}`;
    await rpc('Emulation.setDeviceMetricsOverride', {
      width,
      height: 850,
      deviceScaleFactor: scale,
      mobile: false,
    });
    const size = () => evaluate(`document.documentElement.style.fontSize='${font}px';true`);

    // A. Not connected: the link beside the map link, the confirmation dialog, the keyboard.
    await rpc('Page.navigate', { url: base + '/lich-chup' });
    await wait("location.pathname==='/lich-chup' && document.querySelector('.gcal-link')");
    await evaluate('sessionStorage.clear();true');
    await rpc('Page.reload');
    await wait('document.querySelector(".gcal-link:not([aria-disabled=true])")');
    await size();
    check((await evaluate(linkText)) === 'Kết nối Google Calendar', label + ' label when off');
    await checkRow(label + ' off', true, width === 1280 && font === 16);
    await evaluate('document.querySelector(".gcal-link").focus()');
    await enter();
    await wait('document.querySelector("dialog[open]")');
    await frame();
    check(await dialogHas('Thêm lịch chụp vào Google Calendar?'), label + ' title');
    check(await dialogHas('Quyền riêng tư'), label + ' privacy');
    check(
      (await dialogHas('Đồng ý và kết nối')) && (await dialogHas('Để sau')),
      label + ' both buttons',
    );
    check(
      await evaluate('document.querySelector("dialog[open]").contains(document.activeElement)'),
      label + ' focus in dialog',
    );
    await fits(label + ' dialog fits');
    await dialogLayout(label + ' confirm', font > 16);
    check(await evaluate(unbroken), label + ' broken word');
    await escape();
    await wait('!document.querySelector("dialog[open]")');
    check(
      await evaluate('document.activeElement===document.querySelector(".gcal-link")'),
      label + ' focus back after Escape',
    );
    await evaluate('document.querySelector(".gcal-link").click()');
    await wait('document.querySelector("dialog[open]")');
    await clickText('Để sau');
    await wait('!document.querySelector("dialog[open]")');
    await evaluate('document.querySelector(".gcal-link").click()');
    await wait('document.querySelector("dialog[open]")');
    await doubleClickText('Đồng ý và kết nối');
    await wait(
      'location.search==="" && document.querySelector(".gcal-notice")?.textContent.includes("Đã kết nối")',
    );
    await wait(
      'document.querySelector(".gcal-link") && !/Kết nối|Đang kiểm tra/.test(document.querySelector(".gcal-link").textContent)',
    );
    check(
      (await evaluate('confirms===1')) &&
        (await evaluate('document.querySelector(".gcal-link").textContent.trim()')) !==
          'Kết nối Google Calendar',
      label + ' one confirm, then connected',
    );

    // B. A booking waiting for its deposit says when it will be added.
    await evaluate('sessionStorage.clear();true');
    await go('/lich-chup/GS-1024');
    await size();
    await checkRow(label + ' detail', false);
    await evaluate('document.querySelector(".gcal-link").click()');
    await wait('document.querySelector("dialog[open]")');
    check(
      await dialogHas('Sẽ tự thêm sau khi đặt cọc thành công và lịch được xác nhận.'),
      label + ' deposit wording',
    );
    await dialogLayout(label + ' deposit', font > 16);
    await escape();
    await wait('!document.querySelector("dialog[open]")');

    // C. Connected but failed: retry or reconnect, one request, then syncing and synced.
    await evaluate(
      'sessionStorage.clear();sessionStorage.setItem("calsync","1");sessionStorage.setItem("calerr","1");true',
    );
    await go('/lich-chup/GS-1020');
    await size();
    check(
      (await evaluate(linkText)) === 'Thử lại đồng bộ' &&
        (await evaluate('!!document.querySelector(".gcal-mark.is-alert")')),
      label + ' error label and mark',
    );
    await evaluate('document.querySelector(".gcal-link").click()');
    await wait('document.querySelector("dialog[open]")');
    check(
      (await dialogHas('Thử lại')) && (await dialogHas('Kết nối lại')),
      label + ' retry and reconnect',
    );
    await fits(label + ' error dialog fits');
    await dialogLayout(label + ' error', font > 16);
    check(await evaluate(unbroken), label + ' error broken word');
    await doubleClickText('Thử lại');
    await wait('document.querySelector("dialog[open]")?.textContent.includes("Đang cập nhật")');
    check(
      (await evaluate('requests===1')) &&
        (await evaluate(linkText)) === 'Đang đồng bộ…' &&
        (await evaluate('!!document.querySelector(".gcal-mark.is-spin")')),
      label + ' single retry, syncing label and spinner',
    );

    // D. Synced: open Google Calendar or disconnect.
    await evaluate('window.deliver=true;true');
    await wait('document.querySelector("dialog[open]")?.textContent.includes("Đã có trong lịch")');
    check(
      (await evaluate(linkText)) === 'Xem trên Google Calendar' &&
        (await evaluate('!!document.querySelector(".gcal-mark.is-check")')),
      label + ' synced label and tick',
    );
    check(
      await evaluate(
        '(()=>{const a=document.querySelector("dialog[open] a[href^=\\"https://calendar.google.com\\"]");return !!a&&a.target==="_blank"&&a.rel.includes("noopener")})()',
      ),
      label + ' open-calendar link',
    );
    await fits(label + ' synced dialog fits');
    await dialogLayout(label + ' synced', font > 16);
    await clickText('Ngắt kết nối');
    await wait('document.querySelector("dialog[open]")?.textContent.includes("Đã ngắt kết nối")');
    check(
      await evaluate(
        '(()=>{const a=document.querySelector("dialog[open] a[href^=\\"https://myaccount.google.com\\"]");return !!a&&a.getBoundingClientRect().height>=44&&document.documentElement.scrollWidth<=innerWidth})()',
      ),
      label + ' revoke fallback link',
    );
    await dialogLayout(label + ' disconnected', font > 16);
    await escape();
    await wait('!document.querySelector("dialog[open]")');
    check((await evaluate(linkText)) === 'Kết nối Google Calendar', label + ' back to off');
    console.info('Checked ' + label);
  }
  // E. Review of #96: focus after a reload, a consent that is no longer wanted, another customer.
  await rpc('Emulation.setDeviceMetricsOverride', {
    width: 768,
    height: 850,
    deviceScaleFactor: 1,
    mobile: false,
  });
  const focusIn = 'document.querySelector("dialog[open]")?.contains(document.activeElement)===true';
  const onLink = 'document.activeElement===document.querySelector(".gcal-link")';
  const open = async () => {
    await evaluate('document.querySelector(".gcal-link").click()');
    await wait('document.querySelector("dialog[open]")');
  };
  const buttonFocus = (text) =>
    evaluate(
      `[...document.querySelectorAll('dialog[open] button')].find(b=>b.textContent.trim()===${JSON.stringify(text)}).focus()`,
    );
  const fresh = async (path, store = '') => {
    await rpc('Page.navigate', { url: base + '/lich-chup' });
    await wait("location.pathname==='/lich-chup' && document.querySelector('.gcal-link')");
    await evaluate(`sessionStorage.clear();${store};true`);
    await rpc('Page.navigate', { url: base + path });
    await wait(`location.pathname==='${path}' && document.querySelector('.gcal-link')`);
  };

  // The answer of the consent says whether it worked; another customer's consent is refused.
  await fresh('/lich-chup', 'sessionStorage.setItem("confirmError","1")');
  await rpc('Page.navigate', { url: base + '/lich-chup?google-calendar=confirm' });
  await wait(
    'document.querySelector(".gcal-notice")?.textContent.includes("thuộc tài khoản khác")',
  );
  check(
    !(await evaluate('document.body.innerText.includes("Đã kết nối Google Calendar.")')) &&
      (await evaluate('location.search===""')),
    'E another customer: no connected notice, address cleaned',
  );

  // N5. Only the answer of confirm may say the connection worked; an address alone never does.
  const focusedNow = () =>
    evaluate(
      '(a=>a===document.body?"BODY":a.tagName+"|"+a.className+"|"+a.textContent.trim().slice(0,30))(document.activeElement)',
    );
  await fresh('/lich-chup');
  await sleep(400);
  // Where the page puts focus when it opens without any result in the address.
  const plain = await focusedNow();
  await rpc('Page.navigate', { url: base + '/lich-chup?google-calendar=connected' });
  await wait(
    "location.pathname==='/lich-chup' && document.querySelector('.gcal-link:not([aria-disabled=true])')",
  );
  await sleep(400);
  check(
    !(await evaluate('document.body.innerText.includes("Đã kết nối Google Calendar.")')),
    'N5 connected in the address shows no success',
  );
  check(
    await evaluate(
      'document.querySelector(".gcal-link").textContent.trim()==="Kết nối Google Calendar"',
    ),
    'N5 the link still offers to connect',
  );
  check(await evaluate('window.confirms===undefined'), 'N5 no confirm request for that address');
  check(await evaluate('location.search===""'), 'N5 address cleaned');
  const focused = await focusedNow();
  check(
    focused === plain,
    'N5 the address does not move the focus (' + focused + ' instead of ' + plain + ')',
  );
  for (const [result, text] of [
    ['denied', 'chưa cho phép'],
    ['failed', 'Chưa kết nối được'],
  ]) {
    await fresh('/lich-chup');
    await rpc('Page.navigate', { url: base + '/lich-chup?google-calendar=' + result });
    // wait() throws when the condition never holds; a thrown wait is a failed check.
    let shown = true;
    await wait(
      `document.querySelector(".gcal-notice")?.textContent.includes(${JSON.stringify(text)})`,
    ).catch(() => (shown = false));
    check(shown, `N5 ${result} is still reported`);
  }
  await fresh('/lich-chup');
  await rpc('Page.navigate', { url: base + '/lich-chup?google-calendar=confirm' });
  await wait(
    'document.querySelector(".gcal-notice")?.textContent.includes("Đã kết nối Google Calendar.")',
  );
  await sleep(600);
  check(
    (await evaluate(
      'document.querySelector(".gcal-notice")?.textContent.includes("Đã kết nối Google Calendar.")',
    )) && (await evaluate('window.confirms===1 && location.search===""')),
    'N5 a real confirm keeps its success notice',
  );

  // U1. Retry while the state cannot be read: focus stays in the dialog, Escape goes back.
  await fresh('/lich-chup', 'sessionStorage.setItem("u1fail","1")');
  await wait('document.querySelector(".gcal-link").textContent.includes("Kiểm tra")');
  await evaluate('document.querySelector(".gcal-link").focus()');
  await enter();
  await wait('document.querySelector("dialog[open]")');
  await evaluate('sessionStorage.removeItem("u1fail");window.slowGet=1200;true');
  await buttonFocus('Thử lại');
  await enter();
  await frame();
  check(await evaluate(focusIn), 'U1 focus in the dialog while reloading');
  await wait('document.querySelector("dialog[open]")?.textContent.includes("Thêm lịch chụp")');
  await sleep(150);
  check(await evaluate(focusIn), 'U1 focus in the dialog after reloading');
  await escape();
  await wait('!document.querySelector("dialog[open]")');
  check(await evaluate(onLink), 'U1 focus back on the link after Escape');

  // U2. Disconnect, then Escape while the state reloads slowly.
  await fresh(
    '/lich-chup',
    'sessionStorage.setItem("calsync","1");sessionStorage.setItem("calstate","synced")',
  );
  await wait('document.querySelector(".gcal-link").textContent.includes("Xem trên")');
  await open();
  await evaluate('window.slowGet=1500;true');
  await clickText('Ngắt kết nối');
  await wait('document.querySelector("dialog[open]")?.textContent.includes("Đã ngắt kết nối")');
  await escape();
  await wait('!document.querySelector("dialog[open]")');
  check(await evaluate(onLink), 'U2 focus on the link right after Escape');
  await wait('document.querySelector(".gcal-link").textContent.trim()==="Kết nối Google Calendar"');
  check(await evaluate(onLink), 'U2 focus still on the link after the reload');

  // A poll that answers later does not take focus away from where the customer went.
  await fresh(
    '/lich-chup',
    'sessionStorage.setItem("calsync","1");sessionStorage.setItem("calstate","pending")',
  );
  await wait('document.querySelector(".gcal-link").textContent.includes("Đang đồng bộ")');
  await open();
  await escape();
  await wait('!document.querySelector("dialog[open]")');
  await evaluate('document.querySelector(".f7-map-link").focus();window.deliver=true;true');
  await wait('document.querySelector(".gcal-link").textContent.includes("Xem trên")');
  check(
    await evaluate('document.activeElement===document.querySelector(".f7-map-link")'),
    'focus stays on the map link when the poll answers',
  );

  // U4. A consent the customer no longer wants must not take the browser to Google.
  const connectLater = async (plan) => {
    await fresh('/lich-chup');
    await evaluate(`window.postPlan=${plan};true`);
    await open();
    await clickText('Đồng ý và kết nối');
  };
  await connectLater('[[1500,"/fake-google-consent?n=1"]]');
  await escape();
  await wait('!document.querySelector("dialog[open]")');
  await evaluate('document.querySelector("header a[href=\\"/\\"]").click()');
  await sleep(2300);
  check(
    await evaluate('location.pathname!=="/fake-google-consent"'),
    'U4 closed and left: no redirect',
  );

  await connectLater('[[1000,"/fake-google-consent?n=1"],[3000,"/fake-google-consent?n=2"]]');
  await escape();
  await wait('!document.querySelector("dialog[open]")');
  await open();
  await clickText('Đồng ý và kết nối');
  await sleep(1800);
  check(await evaluate('location.pathname==="/lich-chup"'), 'U4 the first answer is dropped');
  await wait('location.pathname==="/fake-google-consent"');
  check(await evaluate('location.search==="?n=2"'), 'U4 only the second consent is followed');

  await connectLater('[[1500,"/fake-google-consent?n=1"]]');
  await escape();
  await wait('!document.querySelector("dialog[open]")');
  await evaluate(
    '[...document.querySelectorAll("button")].find(b=>b.textContent.trim()==="Đăng xuất").click()',
  );
  await sleep(2300);
  check(await evaluate('location.pathname!=="/fake-google-consent"'), 'U4 signed out: no redirect');
  console.info('Checked review of #96');
  if (errors.length) throw Error(errors.join(', '));
} finally {
  ws?.close();
  chrome.kill();
}
