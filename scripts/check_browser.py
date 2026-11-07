"""PA#2 evidence: existing Python Playwright + installed Chrome, no app dependencies.
Run from repository root: python -X utf8 scripts/check_browser.py
The app has no JavaScript; evaluate/CDP are test instrumentation only.
"""
import hashlib
import json
from datetime import datetime
from pathlib import Path
from zoneinfo import ZoneInfo
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
PAGES = ['index', 'studio', 'booking']
WIDTHS = [360, 768, 1280]
MEASURE = r"""() => {
  const visible = e => e.getBoundingClientRect().width > 0 && e.getBoundingClientRect().height > 0;
  const label = e => `${e.tagName.toLowerCase()}${e.id ? '#'+e.id : ''}.${e.className}`;
  const all = [...document.querySelectorAll('body *')];
  const controls = [...document.querySelectorAll('a,button,summary,input:not([type=checkbox]),textarea,select')].filter(visible);
  const headings = [...document.querySelectorAll('h1,h2,h3,h4,h5,h6')].filter(visible).map(e=>({level:Number(e.tagName[1]),text:e.textContent.trim()}));
  return {
    clientWidth: document.documentElement.clientWidth,
    scrollWidth: document.documentElement.scrollWidth,
    horizontalScroll: document.documentElement.scrollWidth > document.documentElement.clientWidth,
    pastRightEdge: all.filter(e=>e.getBoundingClientRect().right > document.documentElement.clientWidth).map(label),
    pastLeftEdge: all.filter(e=>e.getBoundingClientRect().left < -0.5).map(label),
    undersizedTargets: controls.filter(e=>e.getBoundingClientRect().height < 44).map(e=>({element:label(e),height:e.getBoundingClientRect().height,text:e.textContent.trim()})),
    smallText: all.filter(visible).filter(e=>[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim())).filter(e=>parseFloat(getComputedStyle(e).fontSize)<16).map(label),
    headings,
    landmarks: {header:document.querySelectorAll('body > header').length,nav:document.querySelectorAll('nav[aria-label]').length,main:document.querySelectorAll('main').length,footer:document.querySelectorAll('body > footer').length},
    unlabeledInputs: [...document.querySelectorAll('input,textarea,select')].filter(e=>!e.labels?.length).map(label),
    brokenImages: [...document.images].filter(e=>!e.complete||e.naturalWidth===0).map(e=>e.getAttribute('src')),
    imagesWithoutAlt: [...document.images].filter(e=>!e.hasAttribute('alt')).map(label),
    scripts: [...document.scripts].filter(s => !(s.getAttribute('src') === 'app.js' && s.defer)).length + document.querySelectorAll('[onclick],[onload],[onchange],[onsubmit],[oninput]').length,
    viewport: document.querySelector('meta[name=viewport]')?.content,
    title:document.title,
    targets: [...document.querySelectorAll('a[href],form[action]')].map(e=>e.getAttribute(e.tagName==='FORM'?'action':'href')),
    controls: controls.map(e=>({element:label(e),text:e.textContent.trim().slice(0,100),height:e.getBoundingClientRect().height})),
    overflowMasking: all.concat(document.documentElement).filter(e=>!['IMG','INPUT','TEXTAREA','SELECT'].includes(e.tagName)).filter(e=>['hidden','clip'].includes(getComputedStyle(e).overflowX)).map(label)
  };
}"""


def main():
    (ROOT / 'screenshots').mkdir(exist_ok=True)
    (ROOT / 'checks').mkdir(exist_ok=True)
    result = {'checkedAt': datetime.now(ZoneInfo('Asia/Ho_Chi_Minh')).isoformat(), 'mode': 'file://; JavaScript disabled; headless installed Chrome; deviceScaleFactor 1', 'pages': [], 'flow': [], 'failures': []}
    with sync_playwright() as p:
        browser = p.chromium.launch(channel='chrome', headless=True)
        result['browser'] = browser.version
        for name in PAGES:
            for width in WIDTHS:
                context = browser.new_context(java_script_enabled=False, viewport={'width':width,'height':900}, device_scale_factor=1, locale='vi-VN')
                page = context.new_page()
                page.goto((ROOT / f'{name}.html').as_uri())
                page.evaluate('document.fonts.ready')
                page.locator('img').evaluate_all('(images) => images.forEach(i => i.loading="eager")')
                page.wait_for_function('Array.from(document.images).every(i=>i.complete)')
                page.wait_for_timeout(1000)  # let CSS entrance animations finish: overflow can appear only after they end
                measured = page.evaluate(MEASURE)
                measured.update({'page':name,'width':width})
                measured['invalidTargets'] = []
                for target in measured['targets']:
                    filename, _, fragment = target.partition('#')
                    dest = ROOT / (filename or f'{name}.html')
                    if target.startswith(('/', 'http:', 'https:', 'javascript:')) or target == '#' or not dest.is_file():
                        measured['invalidTargets'].append(target)
                    elif fragment and f'id="{fragment}"' not in dest.read_text(encoding='utf-8'):
                        measured['invalidTargets'].append(target)
                measured['labelFocus'] = []
                for field in page.locator('input:not(:disabled),textarea:not(:disabled),select:not(:disabled)').all():
                    field_id = field.get_attribute('id')
                    page.locator(f'label[for="{field_id}"]').click()
                    measured['labelFocus'].append({'id':field_id,'focused':field.evaluate('(e)=>document.activeElement===e')})
                page.evaluate('document.activeElement.blur(); window.scrollTo(0,0)')
                page.mouse.move(0, 0); page.wait_for_timeout(800)  # no hover state (gallery strip) in screenshots
                page.screenshot(path=str(ROOT / 'screenshots' / f'{name}-{width}.png'), full_page=True)
                session = context.new_cdp_session(page)
                ax = session.send('Accessibility.getFullAXTree')
                useful_ax = [{'role':n.get('role',{}).get('value'),'name':n.get('name',{}).get('value'),'properties':n.get('properties',[])} for n in ax['nodes'] if not n.get('ignored')]
                if width == 360:
                    (ROOT / 'checks' / f'accessibility-{name}.json').write_text(json.dumps(useful_ax, ensure_ascii=False, indent=2),encoding='utf-8')
                for summary in page.locator('details > summary').all():
                    summary.click()
                expanded = page.evaluate(MEASURE)
                measured['expandedDetails'] = {k:expanded[k] for k in ['horizontalScroll','pastRightEdge','undersizedTargets','smallText']}
                for key in ['horizontalScroll','pastRightEdge','pastLeftEdge','undersizedTargets','smallText','unlabeledInputs','brokenImages','imagesWithoutAlt','scripts','invalidTargets','overflowMasking']:
                    if measured[key]: result['failures'].append(f'{name}@{width}: {key}: {measured[key]}')
                for key, value in measured['expandedDetails'].items():
                    if value: result['failures'].append(f'{name}@{width} expanded: {key}: {value}')
                if measured['clientWidth'] != width: result['failures'].append(f'{name}@{width}: viewport mismatch')
                if sum(h['level']==1 for h in measured['headings']) != 1: result['failures'].append(f'{name}: not exactly one h1')
                if any(b['level']>a['level']+1 for a,b in zip(measured['headings'],measured['headings'][1:])): result['failures'].append(f'{name}: skipped heading level')
                if not all(f['focused'] for f in measured['labelFocus']): result['failures'].append(f'{name}: label focus failed')
                result['pages'].append(measured)
                context.close()
        for width in WIDTHS:
            context = browser.new_context(java_script_enabled=False,viewport={'width':width,'height':900})
            page = context.new_page()
            page.goto((ROOT / 'index.html').as_uri())
            page.get_by_role('link',name='Admin: Tư vấn & xếp lịch').click()
            studio_ok = page.url.split('?')[0].endswith('/studio.html')
            page.get_by_role('button',name='Tạo booking').click()
            booking_ok = page.url.split('?')[0].endswith('/booking.html')
            pay = page.get_by_role('button',name='Thanh toán cọc 30%')
            payment_ok = pay.is_disabled() and 'Chưa thanh toán được' in page.locator('#thanh-toan').inner_text()
            result['flow'].append({'width':width,'indexToStudio':studio_ok,'studioFormToBooking':booking_ok,'disabledPaymentWithNote':payment_ok})
            if not all([studio_ok,booking_ok,payment_ok]): result['failures'].append(f'Flow failed at {width}')
            context.close()
        browser.close()
    result['sha256'] = {name:hashlib.sha256((ROOT/name).read_bytes()).hexdigest() for name in ['index.html','studio.html','booking.html','styles.css']}
    (ROOT / 'checks' / 'browser-results.json').write_text(json.dumps(result,ensure_ascii=False,indent=2),encoding='utf-8')
    print(json.dumps({'runs':len(result['pages']),'flow':result['flow'],'failures':result['failures']},ensure_ascii=False,indent=2))
    raise SystemExit(bool(result['failures']))


if __name__ == '__main__':
    main()
