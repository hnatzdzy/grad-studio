"""JavaScript-ON check of the only script (app.js): the yearbook copy is revealed, the polaroids fall and settle inside their stage,
can be dragged, "Thả lại" drops them again; no sideways scroll. Also checks that "Thả lại" is hidden with JavaScript OFF.
The marked static pages are checked with JavaScript OFF by check_browser.py; this proves the enhancement does no harm."""
import json
from datetime import datetime
from pathlib import Path
from zoneinfo import ZoneInfo
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
result = {'checkedAt': datetime.now(ZoneInfo('Asia/Ho_Chi_Minh')).isoformat(timespec='seconds'), 'method': 'Chrome, JavaScript on: physics drop, mouse drag of one polaroid, replay button; JavaScript off: replay button hidden', 'runs': [], 'failures': []}
INSIDE = """() => { const s = document.querySelector('.polaroids').getBoundingClientRect();
  return [...document.querySelectorAll('.polaroids img')].every(i => { const r = i.getBoundingClientRect();
    return r.left >= s.left - 40 && r.right <= s.right + 40 && r.bottom <= s.bottom + 40; }); }"""
with sync_playwright() as p:
    browser = p.chromium.launch(channel='chrome')
    for width in (360, 768, 1280):
        page = browser.new_page(viewport={'width': width, 'height': 900})
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.goto((ROOT / 'index.html').as_uri())
        page.locator('.yearbook-section').scroll_into_view_if_needed()
        page.wait_for_timeout(6000)
        run = {'width': width}
        run['noScriptErrors'] = not errors
        run['copyRevealed'] = page.evaluate("document.querySelector('.yearbook-copy').classList.contains('revealed')")
        run['physicsOn'] = page.evaluate("document.querySelector('.polaroids').classList.contains('physics')")
        run['allInsideStage'] = page.evaluate(INSIDE)
        run['replayShown'] = page.evaluate("!document.querySelector('.replay').hidden")
        photo = page.locator('.polaroids img').nth(5)
        if width >= 1280:
            before = photo.bounding_box()
            page.mouse.move(before['x'] + before['width'] / 2, before['y'] + before['height'] / 2)
            page.mouse.down(); page.mouse.move(before['x'] - 150, before['y'] - 120, steps=10)
            page.wait_for_timeout(400)
            held = photo.bounding_box()
            page.mouse.up()
            run['followedPointer'] = abs(held['x'] - before['x']) > 40 or abs(held['y'] - before['y']) > 40
            page.wait_for_timeout(3000)
            run['stillInsideAfterDrag'] = page.evaluate(INSIDE)
            run['hintShown'] = page.evaluate("!document.querySelector('.drag-hint').hidden")
        page.locator('.replay').click()
        page.wait_for_timeout(250)
        run['replayRestarted'] = page.evaluate("[...document.querySelectorAll('.polaroids img')].some(i => i.getBoundingClientRect().bottom < document.querySelector('.polaroids').getBoundingClientRect().top + 5)")
        page.wait_for_timeout(5000)
        run['settledAgain'] = page.evaluate(INSIDE)
        run['noSidewaysScroll'] = page.evaluate("document.documentElement.scrollWidth <= document.documentElement.clientWidth")
        result['runs'].append(run)
        for key, ok in run.items():
            if key != 'width' and ok is False:
                result['failures'].append(f'{width}: {key}')
        page.close()
    context = browser.new_context(java_script_enabled=False, viewport={'width': 1280, 'height': 900})
    page = context.new_page()
    page.goto((ROOT / 'index.html').as_uri())
    no_js = {'width': 'JS off', 'replayHiddenWithoutJs': page.locator('.replay').bounding_box() is None}
    result['runs'].append(no_js)
    if not no_js['replayHiddenWithoutJs']:
        result['failures'].append('JS off: replayHiddenWithoutJs')
    browser.close()
(ROOT / 'checks' / 'enhancement-js-on.json').write_text(json.dumps(result, indent=2, ensure_ascii=False), encoding='utf-8')
print(json.dumps(result, indent=2, ensure_ascii=False))
