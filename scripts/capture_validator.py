"""Capture genuine File upload UI results from an official local Nu instance."""
import hashlib
from pathlib import Path
from datetime import datetime
from zoneinfo import ZoneInfo
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
ENDPOINT = 'http://127.0.0.1:8888/'
with sync_playwright() as p:
    browser = p.chromium.launch(channel='chrome',headless=True)
    page = browser.new_page(viewport={'width':1280,'height':900})
    for name in ['index','scheduling','appointment']:
        path = ROOT / f'{name}.html'
        page.goto(ENDPOINT)
        page.locator('#docselect').select_option('file')
        page.locator('input[type=file]').set_input_files(str(path))
        with page.expect_navigation():
            page.locator('#submit').click()
        text = page.locator('body').inner_text()
        assert 'Document checking completed. No errors or warnings to show.' in text,text
        page.screenshot(path=str(ROOT / 'checks' / f'validator-{name}.png'),full_page=True)
        receipt = f'File: {path.name}\nChecked: {datetime.now(ZoneInfo("Asia/Ho_Chi_Minh")).isoformat()}\nSHA-256: {hashlib.sha256(path.read_bytes()).hexdigest()}\nEndpoint: {ENDPOINT}\nMethod: browser UI, File upload, actual local HTML file\nEngine: official validator/validator release 26.11.3 (93ef029)\nIMPORTANT: local official Nu instance; public validator.w3.org/nu was blocked by Cloudflare HTTP 403. This is NOT a successful public W3C upload.\n\n--- Actual checker page text ---\n'+text+'\n'
        (ROOT / 'checks' / f'validator-{name}.txt').write_text(receipt,encoding='utf-8')
        print(name,': 0 errors, 0 warnings; local File upload screenshot saved',flush=True)
    browser.close()
