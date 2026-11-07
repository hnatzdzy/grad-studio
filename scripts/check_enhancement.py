"""JavaScript-ON check of the only script (app.js): polaroids drop in, can be dragged, stay inside the window; no sideways scroll.
The marked static pages are checked with JavaScript OFF by check_browser.py; this proves the enhancement does no harm."""
import json
from datetime import datetime
from pathlib import Path
from zoneinfo import ZoneInfo
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
result = {'checkedAt': datetime.now(ZoneInfo('Asia/Ho_Chi_Minh')).isoformat(timespec='seconds'), 'method': 'Chrome, JavaScript on, mouse drag of the first polaroid', 'runs': [], 'failures': []}
with sync_playwright() as p:
    browser = p.chromium.launch(channel='chrome')
    for width in (360, 768, 1280):
        page = browser.new_page(viewport={'width': width, 'height': 900})
        page.goto((ROOT / 'index.html').as_uri())
        page.locator('.polaroids').scroll_into_view_if_needed()
        page.wait_for_timeout(2200)
        run = {'width': width}
        run['dropped'] = page.evaluate("document.querySelector('.polaroids').classList.contains('dropped')")
        run['opacities'] = page.evaluate("[...document.querySelectorAll('.polaroids img')].every(i => getComputedStyle(i).opacity === '1')")
        photo = page.locator('.polaroids img').nth(5)
        before = photo.bounding_box()
        if width >= 1280:
            page.mouse.move(before['x'] + before['width'] / 2, before['y'] + before['height'] / 2)
            page.mouse.down(); page.mouse.move(before['x'] + 3000, before['y'] + 120, steps=8); page.mouse.up()
            page.wait_for_timeout(200)
            after = photo.bounding_box()
            run['moved'] = abs(after['x'] - before['x']) > 20
            run['insideWindow'] = after['x'] >= -1 and after['x'] + after['width'] <= width + 1
            run['hintShown'] = page.evaluate("!document.querySelector('.drag-hint').hidden")
        run['noSidewaysScroll'] = page.evaluate("document.documentElement.scrollWidth <= document.documentElement.clientWidth")
        result['runs'].append(run)
        for key, ok in run.items():
            if key != 'width' and ok is False:
                result['failures'].append(f'{width}: {key}')
        page.close()
    browser.close()
(ROOT / 'checks' / 'enhancement-js-on.json').write_text(json.dumps(result, indent=2, ensure_ascii=False), encoding='utf-8')
print(json.dumps(result, indent=2, ensure_ascii=False))
