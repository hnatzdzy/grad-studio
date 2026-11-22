# Verification evidence — latest automated rerun 09/11/2026 (after AI-LOG 51)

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
| Page height | equals the footer's bottom on all 9 runs (checked by a separate assistant probe after AI-LOG 51; an invisible column of screen-reader text had made studio at 768 px 430 px taller) |
| Flow | index → footer link *Admin: Tư vấn & xếp lịch* → studio → *Tạo booking* → booking clicked for real at all three widths; the *Thanh toán cọc 30%* button is disabled and its note is visible |
| Scripts | Only local `app.js`; every page and the full flow still work with JavaScript disabled |

## Contrast — `scripts/check_contrast.py`

[contrast-results.json](contrast-results.json): WCAG luminance formula on the palette pairs actually used; every text pair ≥ 4.5:1. Text over the hero photo is measured separately from rendered pixels (next section).

## Text over the hero photo — `scripts/check_hero_contrast.py`

[hero-contrast.json](hero-contrast.json): for 34 text elements in the header and hero of `index.html` at 360/768/1280 px, the script renders the background without text, takes the lightest pixel behind each element (99th percentile) and compares it with the computed text colour. All pass; lowest 5.06:1. The first run failed two items at 1280 px (4.0:1 and 4.37:1); the overlay was made darker behind the text column.

## Accessibility tree

[accessibility-index.json](accessibility-index.json), [accessibility-studio.json](accessibility-studio.json), [accessibility-booking.json](accessibility-booking.json): Chrome's accessibility tree at 360 px, captured by script and read by the assistant (landmarks, headings, names of textboxes and buttons). This was **automated**; nobody has yet opened the DevTools Accessibility pane.

## HTML validation — Nu checker, File upload

**Current receipts: uploaded by Vy, a person.** `index.html` and `studio.html` were uploaded again on 10/11/2026 after their last change (AI-LOG 60, vnu 26.11.10, 0 errors, 0 warnings). For `booking.html` (09/11/2026, after AI-LOG 55): Vy uploaded the final `index.html`, `studio.html` and `booking.html` to the public checker https://validator.w3.org/nu/ (vnu 26.11.9) by File upload: "Document checking completed. No errors or warnings to show." on all three. Her screenshots are `validator-index.png`, `validator-studio.png`, `validator-booking.png` (saved unchanged); each `.txt` records the SHA-256 of the file in the repository at that time. The table below and the paragraphs after it describe earlier rounds; `validator-index.json` and `validator-booking.json` are assistant results for earlier versions.

| Page | Text | Screenshot | JSON |
| --- | --- | --- | --- |
| index.html | [txt](validator-index.txt) | [png](validator-index.png) | [json](validator-index.json) |
| studio.html | [txt](validator-studio.txt) | [png](validator-studio.png) | — |
| booking.html | [txt](validator-booking.txt) | [png](validator-booking.png) | [json](validator-booking.json) |

**0 errors, 0 warnings** on all three final pages, from the **public** checker https://validator.w3.org/nu/ (vnu 26.11.9), 09/11/2026 after the last page changes (AI-LOG 48–49). The `.png`/`.txt` files are the checker's page after a File upload through its web UI; the `.json` files are the same files sent to its `out=json` endpoint. Both were run by the assistant (Claude Code); each receipt carries the SHA-256 of the page, which matches `browser-results.json`. (Earlier receipts in these files came from a local `vnu.jar` 26.11.3, when the public site answered 403.) `studio.html` changed after that (the calendar fix in commit `4149f38`), so its receipt is newer: Vy uploaded the current file to the public checker by File upload, 0 errors, 0 warnings (vnu 26.11.9), screenshot in `validator-studio.png`, SHA-256 in `validator-studio.txt`; the old assistant JSON for the previous version was removed.

**Public W3C, done by Vy (a person) on 09/11/2026, before AI-LOG 48–49:** `booking.html` is unchanged since; `index.html` and `studio.html` changed afterwards, so `validator-index-public.png` and `validator-studio-public.png` show the previous versions of those pages. File upload at https://validator.w3.org/nu/ (checker vnu 26.11.4), "Document checking completed. No errors or warnings to show." on all three pages — [index](validator-index-public.png), [studio](validator-studio-public.png), [booking](validator-booking-public.png). Vy sent the three screenshots in chat; the assistant saved them here unchanged.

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

1. ~~Tab through the three pages to see the focus outline~~ — Vy, 09/11 (below). Still open: clicking through the whole flow with JavaScript disabled, recorded as such.
2. ~~Console at 360/768/1280~~ — done by Vy on 09/11, 9 of 9 as expected (below). Paste in the Console `document.documentElement.clientWidth`, `document.documentElement.scrollWidth > document.documentElement.clientWidth` and `[...document.querySelectorAll('body *')].filter(e => e.getBoundingClientRect().right > document.documentElement.clientWidth)`; expect the width, `false` and `[]`.
3. Look at Elements → Accessibility on each page.
4. ~~Upload the three pages to the public W3C checker~~ — done by Vy on 09/11 after AI-LOG 55 (`validator-*.png/.txt`). The `validator-*-public.png` files are her earlier uploads of older versions.
5. Add to AI-LOG any real mistake found by a team member.

## Manual checks by Vy — DevTools (09/11/2026)

Vy ran these herself in Chrome and sent the screenshots; the assistant saved them unchanged.

**Accessibility tree** (Elements → Accessibility → Show accessibility tree):
- [index: banner, navigation, main](manual-a11y-index-landmarks.png) and [index: contentinfo](manual-a11y-index-contentinfo.png): RootWebArea "Dịch vụ & tư vấn · GradStudio"; skip link; banner with the logo link; navigation "Điều hướng khách hàng"; main with its regions; contentinfo.
- [studio: banner, navigation, main](manual-a11y-studio-landmarks.png): RootWebArea "Tư vấn & xếp lịch · GradStudio"; banner; navigation "Điều hướng studio"; main; contentinfo with navigation "Ví dụ GS-1024 theo từng vai trò".
- [studio: heading](manual-a11y-studio-h1.png): heading "Tư vấn & xếp lịch", Role heading, **Level 1**. The heading was visually hidden (`sr-only`) when this was checked; since 10/11 it is a visible title row above the three columns.
- [booking: banner, navigation, main](manual-a11y-booking-landmarks.png): RootWebArea "Lịch chụp của tôi · GradStudio"; banner; navigation "Điều hướng khách hàng"; main.
- [booking: heading](manual-a11y-booking-h1.png): heading "Lịch chụp của tôi", Role heading, **Level 1**.

**Contrast with the colour picker** (Styles → colour swatch → Contrast ratio), checked by Vy:
| Page | Text | Colour | Ratio |
| --- | --- | --- | ---: |
| index.html | description under "Cả lớp, một khung hình" | #6d6054 | 5.01 |
| booking.html | "Giờ bạn yêu cầu ban đầu" (09:00 row, dimmed) | #7b746d | 4.53 |
| booking.html | "13:00 – 14:00" (gold) | #8b7149 | 4.53 |
| studio.html | "Linh · 17:25" (chat time label) | #6d6054 | 5.65 |

The chat bubble text on studio.html has no own colour and inherits the ink colour (#2b2118), which is well above 4.5:1.

**Console and keyboard on the final pages** (09/11/2026, after AI-LOG 55), by Vy in Chrome with the device toolbar set to Responsive:
- [index](manual-console-index.png), [studio](manual-console-studio.png), [booking](manual-console-booking.png): at widths 360, 768 and 1280 she typed `document.documentElement.clientWidth` → 360 / 768 / 1280, `document.documentElement.scrollWidth > document.documentElement.clientWidth` → `false`, and the right-edge filter → `[]`, on all three pages (9 of 9). JavaScript was disabled in DevTools for all of these checks — Vy, afterwards: "mình tắt hết ròi á"; the screenshots themselves do not show it.
- [studio: full accessibility tree](manual-a11y-studio-tree.png): skip link "Đến nội dung chính"; banner (logo link, navigation "Điều hướng studio"); main with heading "Tư vấn & xếp lịch" (Role heading, Level 1), complementary "Khách đang chờ", region "Nguyễn Thùy Linh", complementary "Thứ Bảy, 24/10"; contentinfo with navigation "Ví dụ GS-1024 theo từng vai trò".
- Keyboard: asked to press Tab through each page and look for the brown focus outline around every link and button, Vy answered "có" (yes). No screenshot of this check.
