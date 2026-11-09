# Full-page screenshots, JavaScript disabled

Captured 09/11/2026 (Asia/Ho_Chi_Minh) by `scripts/check_browser.py` in installed Chrome, directly from `file://`, widths 360/768/1280 CSS px, viewport height 900, device scale factor 1. They are real browser screenshots, not design exports, and match the current HTML and CSS (the script stores their hashes in `checks/browser-results.json`).

| Page | Phone | Tablet | Desktop |
| --- | --- | --- | --- |
| index.html | [360](index-360.png) | [768](index-768.png) | [1280](index-1280.png) |
| studio.html | [360](studio-360.png) | [768](studio-768.png) | [1280](studio-1280.png) |
| booking.html | [360](booking-360.png) | [768](booking-768.png) | [1280](booking-1280.png) |

Reproduce: `python -X utf8 scripts/check_browser.py` (needs Python Playwright and Chrome for testing only; the pages need neither).
