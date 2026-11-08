# Handoff to Codex: GradStudio PA#2 (state at 2026-11-08)

Written by a previous assistant (Claude) for the next assistant. Vy (team leader) is moving the work to you. This file is a working note, not a deliverable: Vy decides whether it stays in the final ZIP (`scripts/package_submission.py` zips everything except `node_modules`, `.venv`, `__pycache__`, `.pa2-tools` and `*.zip`).

## 0. Who you work for and how

- User: Nguyễn Nhật Vy, team leader. Team: 23120192 Nguyễn Nhật Vy, 23120193 Trần Kim Yến, 23120201 Nguyễn Thị Trúc Hằng. The team are the product owners.
- Course CSC13008 (Web application development). Assignment PA#2: responsive prototype of GradStudio, the class final project. **Due Wed 11/11/2026 22:00.**
- **Reply to Vy in Vietnamese.** Vy writes informally; answer plainly.
- Every reply must say **which files you changed and what you did**. Save decisions Vy settles (record them in `AI-LOG.md` and your own memory).
- Vy keeps **text at 16 px minimum** (deliberate decision; the prototype uses 11–15 px, we do not copy that).
- Never claim a check you did not run. Never invent user prompts, peer feedback, human checks, validator results or rejected AI suggestions (AGENTS.md "Never").
- Never rewrite Git history, never attribute work to a teammate who did not do it. Commits stay incremental. Branch: `main`.
- Do not submit anything. Vy submits.

## 1. Read these first, in this order

1. `AGENTS.md`: the team rules. They override habits. Read all of it.
2. `GradStudio-final-project-brief.pdf`: the reference for grading. Read the three screens and the **"Fix these"** list. `brief.md` is its text summary.
3. `PA2-rubric-responsive-prototype.pdf`: the updated rubric (05/11/2026). Criteria are measured by opening the pages **with JavaScript off**. The brief plus "Fix these" is the reference, **not** the PA#1 prototype.
4. `PROTOTYPE.md`: six required sections. §4 lists every difference from the authors' PA#1 prototype and why. Keep it true whenever you change a page.
5. `AI-LOG.md`: contemporaneous log, entries 1–22 plus. Add an entry for each real mistake, check, fix. Separate assistant self-checks from student review.
6. `PROPOSAL.md`, `docs/pa1/` (the brief's screenshots and PA#1 images; **never change or overwrite them**), `prototype/` (PA#1 prototype screenshots and `LINK.md`), `reference/`.
7. `SELF_ASSESSMENT_REPORT.md` and `checks/README.md`: current proposed score and what evidence exists.
8. `docs/buoc-C-do-tuong-phan.md`: contrast-measuring guide for Vy plus reference ratios.

## 2. Project in one paragraph

Static HTML + plain CSS, no framework, no build. Three pages: `index.html` (Screen 1, customer: services and chat, Linh's question) → `studio.html` (Screen 2, Admin: after Linh agrees, 14:00, Đã chốt lịch, Tạo booking enabled, 09:00 clash note) → `booking.html` (Screen 3, customer: GS-1024 waiting for the deposit). One `styles.css`. The only script is `app.js` (progressive enhancement: yearbook polaroids fall and can be dragged). Every page must work and show all content with JS off. Fonts are local (`assets/fonts`: Playfair Display, Be Vietnam Pro).

Story constants that must not change: Linh's initial 09:00 conflict; Mai busy 08:00–12:00; Linh's agreement; makeup 13:00–14:00 with Mai; shoot 14:00–16:00 with Tuấn in Phòng B; admin Thảo; booking GS-1024; Gói Tốt nghiệp Premium (2 hours, 30 edited photos); 1.800.000đ total, 540.000đ deposit (30%), 1.260.000đ remainder. A waiting deposit is not a confirmed reservation.

Status names: conversations Chưa trả lời / Đang tư vấn / Đã chốt lịch / Hoàn thành; bookings Chờ cọc 30% (Screen 3 may say "Đã thống nhất lịch · Chờ cọc 30%") / Đã đặt lịch / Hoàn thành.

## 3. Rules that cost points (rubric and AGENTS.md)

- **Contrast:** body text and buttons ≥ 4.5:1 (measured in the DevTools colour picker). A grey that fails contrast is a listed deduction. Text ≥ 16 px; stand-alone links, buttons and summaries ≥ 44 px tall; visible keyboard focus.
- **Layout:** mobile first; breakpoints `48rem` and `68.75rem`; check widths 360, 768, 1280 px. Spacing tokens 4/8/12/16/24/32/48/64 px. No fixed page or card width. No `overflow-x: hidden/clip`, no clipped text, no fixed-height scrolling panels, no nested scroll areas. Use `clip-path` or `object-view-box` instead of `overflow: hidden` for cropping, and `svg { overflow: visible }` (the browser check flags overflow masking).
- **Semantics:** `lang="vi"`, UTF-8, viewport meta, descriptive title, header, labelled nav, exactly one main, one h1, sequential headings, footer. Anchors for navigation, buttons for actions. Every input has a visible label. Every image has appropriate alt.
- **Fix these:** no photos of identifiable people (our own illustrations, initials, or licensed images with source named in `PROTOTYPE.md`); **no demo controls** (Màn 1/2/3, Đặt lại demo, Mô phỏng…); actions without a page (send message, pay deposit, Xem đường đi) are **disabled buttons with a short visible note**; no floating chat box; no links to nowhere (footer links, Xem đường đi, Ảnh đã chọn were named); no premature "giữ lịch" promise; one state per static page; one consistent story.
- **Never:** `!important`, layout tables, skipped heading levels, placeholder-only labels, clickable divs, inline handlers, JS-only menus, CDN-dependent CSS/fonts/images, root-relative page URLs, empty or bare `href="#"`, React/Vue, new runtime dependency.

## 4. Where the work stands

At the 08/11 calendar clarification, the browser check with JS off (`scripts/check_browser.py`) passed at 360/768/1280 and palette contrast (`scripts/check_contrast.py`) passed. The local Nu validator previously returned 0 errors / 0 warnings on all three unchanged HTML pages; the JS-on enhancement check passed before this CSS-only clarification.

Recent work (see `git log`): hover effects and faces grid like the PA#1 prototype; round collapsed chat bubble; falling and draggable polaroids (`app.js`); prototype-style footer; booking page rebuilt to look like the PA#1 prototype, deviating only where "Fix these" or contrast requires. Vy's standing wish: **make pages look like the PA#1 prototype exactly, except where Fix these (or the 4.5:1 rule) requires otherwise, and tell Vy every deviation.** Every deviation goes into `PROTOTYPE.md` §4.

### Booking colour decision (important)

Prototype icon shapes, borders, connectors, top bar and caramel `#8e6126` are copied; the rejected 09:00 icon and connector are now lighter. The prototype's muted greys (espresso 35–55%: 2.12–3.64:1) and gold text `#c9a46a` (2.30:1) **fail 4.5:1**. After Vy's 08/11 clarification, weekday labels inside the white calendar card and the rejected 09:00 event use `--bk-muted-soft #7b746d` (4.53:1); unselected date numbers use caramel `#8e6126` (5.32:1) so the numbers remain distinct. The rejected 09:00 title is medium weight; its × icon, strike and dashed connector are fainter; text stays at 4.53:1. Muted text on the cream page background uses `--bk-muted #756e67` (4.66:1); gold text remains `--bk-gold-text #8b7149` (4.54:1). Vy explicitly chose on 08/11 to keep the 4.5:1 threshold when asked whether to fade the 09:00 text further. **Do not switch to the prototype greys unless Vy later explicitly accepts the deduction risk**, and then log it in `AI-LOG.md`.

### Latest fix, 2026-11-08

Times and day numbers on the booking calendar are 24 px lining figures (the `font:` shorthand resets `font-variant-numeric`, so it is set again after the shorthand in `.booking-week strong` and `.booking-time`). Vy was comparing numbers' font against the prototype; the last screenshot looked right, but Vy has not confirmed. Vy may still point at: weekday names and "TUẦN 43" (ours are 16 px, prototype 11–12 px; kept per Vy's 16 px rule), price card figures (Be Vietnam Pro, not compared yet).

Vy corrected the previous large card-width change, then asked to widen the GS-1024 card slightly: desktop now uses a fluid 63/37 grid (about 23 px more for the card at 1280 px, measured in Chrome). Keep the full status `Đã thống nhất lịch · Chờ cọc 30%` and both texts at 16 px. At 1280 px they share a row; at narrower widths they may wrap without clipping. Recheck at 360/768/1280 px.

## 5. What Vy still has to do by hand (do not do these for Vy; do not fake them)

- Re-upload `index.html`, `studio.html`, `booking.html` to the public W3C checker and overwrite `checks/validator-*-public.png` (current images are stale for all three).
- Step B (browser Accessibility pane), Step C (DevTools colour picker; guide in `docs/buoc-C-do-tuong-phan.md`), Step D (Console and keyboard). Results go in `AI-LOG.md` / the report as "human check".
- Open `index.html` in Chrome, scroll to the yearbook, confirm polaroids fall and drag (the previous assistant never saw it live).
- Open `studio.html` and check the h1 after the removed `.page-intro h1` rule.
- Decide: tab label "Chờ cọc" vs "Chờ cọc 30%" (currently "Chờ cọc 30%", kept per the brief's status names); keep or drop the disabled "Xem đường đi" button.

## 6. What you do after Vy's results

1. Fix anything Vy's checks find; re-run the checks (section 7); commit incrementally with a clear message; log it in `AI-LOG.md`.
2. Revise `SELF_ASSESSMENT_REPORT.md`: currently proposed **94** (rows 20/25/18/9/9/8/5 against rubric criteria). Change scores only from real evidence; all seven rows need evidence; the ZIP name total must match.
3. Repackage: `python scripts/package_submission.py` (takes the total from `SELF_ASSESSMENT_REPORT.md`, refuses to overwrite an existing ZIP, includes `.git`). ZIPs live one folder up (`D:\Nam4\Web\Homework\`): `…_92.zip` is **stale, never submit it**; an old `…_98.zip` also exists. **Ask Vy before deleting or renaming any ZIP.**
4. Nine full-page PNGs (3 pages × 360/768/1280) live in `screenshots/` (`index-*`, `studio-*`, `booking-*`; the older `scheduling-*` and `appointment-*` sets may be leftovers: ask Vy before deleting). Re-capture after visual changes.

## 7. Commands

Windows, Git Bash or PowerShell; use `python` (not `python3`). Set `PYTHONIOENCODING=utf-8` for scripts that print Vietnamese.

- `python scripts/check_browser.py`: Playwright + Chrome, JS off; widths 360/768/1280; overflow, landmarks, headings, labels, alt, tap sizes, links, flow. Expect `"failures": []`.
- `python scripts/check_html.py`: local Nu validator (needs its server running; if output is empty, restart it).
- `python scripts/check_contrast.py`: palette pairs ≥ 4.5:1. Add every new text/background pair you introduce.
- `python scripts/check_hero_contrast.py`: text over the hero photo, from rendered pixels.
- `python scripts/check_enhancement.py`: JS on; polaroid drop and drag, no overflow; writes `checks/enhancement-js-on.json`.
- `scripts/capture_validator.py`: captures validator result screenshots. The **public** W3C screenshots must come from Vy's real upload.

## 8. Pitfalls already hit

- `font:` shorthand resets `font-variant-*`; set variants after it.
- `overflow: hidden` anywhere (even on image wrappers) is flagged: use `clip-path`, `object-view-box`.
- Scaling images to crop faces causes right-edge overflow: use `object-view-box`.
- SVGs default to `overflow: hidden`: set `overflow: visible`.
- CRLF line endings in some files: edits with multi-line strings may miss; check endings.
- The check script counts scripts: only `app.js` with `defer` is allowed, no inline handlers.
- A disabled payment button must keep the visible note "Chưa thanh toán được trong bản mẫu…" (the browser check searches for it).
- Do not add explanatory notes or eyebrow text the prototype does not have unless Fix these requires it; Vy compares screenshots side by side and removes anything extra.
