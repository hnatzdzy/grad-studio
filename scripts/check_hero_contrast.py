"""Measure real text contrast over the photo hero of index.html.

For each text element in the header and the hero copy, the script renders the page
(JavaScript off) with all text made transparent, takes the lightest background pixel
inside the element's box (99th percentile of luminance) and compares it with the
element's computed text colour. The transparent-text style is test instrumentation
only; it is never part of the site CSS.
Run: python -X utf8 scripts/check_hero_contrast.py
"""
import io
import json
from datetime import datetime
from pathlib import Path
from zoneinfo import ZoneInfo
from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
SELECTOR = '.site-header-dark .brand, .site-header-dark .site-nav a, .site-header-dark .account > span:last-child, .hero .eyebrow, .hero h1, .hero h1 em, .hero-lead, .hero-trust li, .scroll-cue'


def lum(rgb):
    def ch(v):
        v /= 255
        return v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4
    r, g, b = rgb[:3]
    return 0.2126 * ch(r) + 0.7152 * ch(g) + 0.0722 * ch(b)


def blend(fg, bg):
    a = fg[3]
    return tuple(round(fg[i] * a + bg[i] * (1 - a)) for i in range(3))


def main():
    result = {'checkedAt': datetime.now(ZoneInfo('Asia/Ho_Chi_Minh')).isoformat(), 'method': __doc__.strip().splitlines()[2:6], 'runs': [], 'failures': []}
    with sync_playwright() as p:
        browser = p.chromium.launch(channel='chrome')
        for width in [360, 768, 1280]:
            page = browser.new_context(java_script_enabled=False, viewport={'width': width, 'height': 900}).new_page()
            page.goto((ROOT / 'index.html').as_uri())
            page.wait_for_timeout(1000)
            items = page.evaluate('''(sel) => [...document.querySelectorAll(sel)].map(e => {
                const r = e.getBoundingClientRect(); const c = getComputedStyle(e).color.match(/[\\d.]+/g).map(Number);
                return {text: e.textContent.trim().slice(0, 40), box: [r.left, r.top + scrollY, r.right, r.bottom + scrollY], color: [c[0], c[1], c[2], c.length > 3 ? c[3] : 1], size: parseFloat(getComputedStyle(e).fontSize), weight: getComputedStyle(e).fontWeight};
            })''', SELECTOR)
            # second load with a test-only rule appended to styles.css (add_style_tag hangs with JavaScript off)
            extra = '* { color: transparent !important; text-shadow: none !important; border-color: transparent !important; }'
            css = (ROOT / 'styles.css').read_text(encoding='utf-8') + chr(10) + extra
            page.route('**/styles.css', lambda route: route.fulfill(status=200, content_type='text/css', body=css))
            page.goto((ROOT / 'index.html').as_uri())
            page.wait_for_timeout(1000)
            shot = Image.open(io.BytesIO(page.screenshot(full_page=True))).convert('RGB')
            for it in items:
                x0, y0, x1, y1 = [round(v) for v in it['box']]
                crop = shot.crop((max(0, x0), max(0, y0), min(shot.width, x1), min(shot.height, y1)))
                pixels = sorted(list(crop.get_flattened_data())[::3], key=lum)
                if not pixels:
                    continue
                bg = pixels[int(len(pixels) * 0.99) - 1 if len(pixels) > 1 else 0]
                fg = blend(it['color'], bg)
                lf, lb = lum(fg), lum(bg)
                ratio = round((max(lf, lb) + 0.05) / (min(lf, lb) + 0.05), 2)
                large = it['size'] >= 24 or (it['size'] >= 18.66 and int(it['weight']) >= 700)
                need = 3.0 if large else 4.5
                row = {'width': width, 'text': it['text'], 'fontSize': it['size'], 'lightestBackground': bg, 'textColour': fg, 'ratio': ratio, 'required': need, 'pass': ratio >= need}
                result['runs'].append(row)
                if not row['pass']:
                    result['failures'].append(row)
            page.close()
        browser.close()
    (ROOT / 'checks' / 'hero-contrast.json').write_text(json.dumps(result, ensure_ascii=False, indent=2), encoding='utf-8')
    worst = sorted(result['runs'], key=lambda r: r['ratio'] / r['required'])[:6]
    print(json.dumps({'checked': len(result['runs']), 'failures': len(result['failures']), 'worst': [(r['width'], r['text'], r['ratio'], r['required']) for r in worst]}, ensure_ascii=False, indent=1))
    raise SystemExit(bool(result['failures']))


if __name__ == '__main__':
    main()
