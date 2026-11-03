# Full-page screenshots, JavaScript disabled

Captured 04/11/2026 (Asia/Ho_Chi_Minh) by the assistant's Playwright script in installed Chrome **156.0.8078.80**, directly from `file://`, widths 360/768/1280 CSS px, viewport height 900, device scale factor 1. Actual browser screenshots, not design exports.

| Page | Phone | Tablet | Desktop |
| --- | --- | --- | --- |
| index.html | [360](index-360.png) | [768](index-768.png) | [1280](index-1280.png) |
| scheduling.html | [360](scheduling-360.png) | [768](scheduling-768.png) | [1280](scheduling-1280.png) |
| appointment.html | [360](appointment-360.png) | [768](appointment-768.png) | [1280](appointment-1280.png) |

Native disclosures start closed. All main-flow content is visible; opening every disclosure was also measured. The open deposit panel is `../checks/appointment-payment-360.png`. Before-fix images are in `../checks/before-*.png`, separate from this final set.

Reproduce: `python -X utf8 scripts/check_browser.py`, requiring Python Playwright and Chrome only for testing. The pages have no such dependency.
