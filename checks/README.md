# Verification evidence — latest automated rerun 09/11/2026

Everything below was run by the **assistant** (Claude Code) and read by it. None of it is a manual check by a student; the team still has to do the steps in the last section before submitting.

## Browser, JavaScript off — `scripts/check_browser.py`

[browser-results.json](browser-results.json): installed Chrome, `file://`, JavaScript disabled, viewports 360/768/1280 × 900. It stores SHA-256 hashes of the HTML and CSS so stale evidence can be spotted.

| Check | Result |
| --- | --- |
| Runs | 3 pages × 3 widths = **9/9 pass**, `failures: []` |
| `clientWidth` | equals 360 / 768 / 1280 |
| `scrollWidth > clientWidth` | false in all 9 |
| Elements past the right or left edge | `[]` in all 9 |
| `overflow-x: hidden/clip` | none |
| Stand-alone links, buttons, summaries | all ≥ 44 px tall |
| Text size | nothing under 16 px |
| Headings | one h1 per page, no skipped level |
| Landmarks | one header, main, footer; named navs |
| Labels / alt / images | every input has a label (clicking the label focuses enabled fields); every image has alt and loads |
| Links and form actions | every file and fragment exists; none is `#`, root-relative or external |
| Flow | index → *Mở cuộc trò chuyện của Linh* → studio → *Tạo booking* → booking clicked for real at all three widths; the *Thanh toán cọc 30%* button is disabled and its note is visible |
| Scripts | Only local `app.js`; every page and the full flow still work with JavaScript disabled |

## Contrast — `scripts/check_contrast.py`

[contrast-results.json](contrast-results.json): WCAG luminance formula on the palette pairs actually used; every text pair ≥ 4.5:1. The hero is now a dark flat illustration under a dark overlay; the conservative bound used for the old photo is still lower than the real contrast.

## Text over the hero photo — `scripts/check_hero_contrast.py`

[hero-contrast.json](hero-contrast.json): for 34 text elements in the header and hero of `index.html` at 360/768/1280 px, the script renders the background without text, takes the lightest pixel behind each element (99th percentile) and compares it with the computed text colour. All pass; lowest 5.06:1. The first run failed two items at 1280 px (4.0:1 and 4.37:1); the overlay was made darker behind the text column.

## Accessibility tree

[accessibility-index.json](accessibility-index.json), [accessibility-studio.json](accessibility-studio.json), [accessibility-booking.json](accessibility-booking.json): Chrome's accessibility tree at 360 px, captured by script and read by the assistant (landmarks, headings, names of textboxes and buttons). This was **automated**; nobody has yet opened the DevTools Accessibility pane.

## HTML validation — Nu checker, File upload

| Page | Text | Screenshot | JSON |
| --- | --- | --- | --- |
| index.html | [txt](validator-index.txt) | [png](validator-index.png) | [json](validator-index.json) |
| studio.html | [txt](validator-studio.txt) | [png](validator-studio.png) | [json](validator-studio.json) |
| booking.html | [txt](validator-booking.txt) | [png](validator-booking.png) | [json](validator-booking.json) |

**0 errors, 0 warnings** on all three pages, from the official Nu Html Checker 26.11.3 (`vnu.jar`, run locally by the assistant, File upload through its web UI). The receipts carry the SHA-256 of each page.

**Public W3C, done by Vy (a person) on 05/11/2026:** File upload at https://validator.w3.org/nu/, "Document checking completed. No errors or warnings to show." on all three pages — [index](validator-index-public.png), [studio](validator-studio-public.png), [booking](validator-booking-public.png). These public screenshots are stale after later page revisions; Vy must upload all three final HTML files again before submitting.

## JavaScript on — `scripts/check_enhancement.py`

[enhancement-js-on.json](enhancement-js-on.json): the only script, `app.js`, run in Chrome at 360/768/1280 px: the yearbook copy is revealed, the polaroids fall and settle inside their stage, a dragged card follows the mouse, *Thả lại* drops them again, no script errors, no sideways scroll; with JavaScript off the *Thả lại* button is hidden. With `prefers-reduced-motion` the photos stay in the static grid (checked once by hand-run script, 09/11).

## Earlier images

`before-index-768.png` and `before-scheduling-1280.png` are screenshots of the earlier draft, kept as before-fix evidence for AI-LOG entry 05. They do not show the current pages.

## Reproduce

```powershell
python -X utf8 scripts/check_browser.py
python -X utf8 scripts/check_contrast.py
java -Dnu.validator.servlet.bind-address=127.0.0.1 -cp .pa2-tools/vnu.jar nu.validator.servlet.Main 8888   # separate terminal
python -X utf8 scripts/check_html.py
python -X utf8 scripts/capture_validator.py
```

## Team still to do before submitting

1. Open `index.html` with DevTools → Disable JavaScript; click through the three pages and Tab through them to see the focus outline.
2. At 360, 768 and 1280 px paste in the Console `document.documentElement.clientWidth`, `document.documentElement.scrollWidth > document.documentElement.clientWidth` and `[...document.querySelectorAll('body *')].filter(e => e.getBoundingClientRect().right > document.documentElement.clientWidth)`; expect the width, `false` and `[]`.
3. Look at Elements → Accessibility on each page.
4. Upload `index.html` and `studio.html` again to https://validator.w3.org/nu/ (File upload) and replace `validator-index-public.png` / `validator-studio-public.png`.
5. Add to AI-LOG any real mistake found by a team member.
