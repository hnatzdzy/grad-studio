# A1 tab reflow — 30 November 2026

Branch `yen/a1-tab-reflow`, from main `e490d44` (after PR #40, the shared header). The only source change is the `.a1-tabs` rule in `client/src/pages/admin/conversations.css`. No markup, API, mock or shared header change.

## Cause

`.a1-desk` sets `overflow-wrap: anywhere`, which the tab buttons inherit, so the minimum width of a label drops to one letter. The three `flex: 1` buttons could not wrap and were squeezed to equal widths.

The fix lets the strip wrap (`flex-wrap: wrap`) and restores `overflow-wrap: normal` inside it, so a button is never narrower than its word. The corner radius is half the height of a one-row strip, built from the tokens: one row stays a pill and two rows become a rounded box. No overflow property was added.

## Figma

`InboxPage.tsx` renders `Inbox.tsx` and a loading skeleton; the tabs are in `Inbox.tsx:396–417`. The prototype uses three equal grid columns, 14 px semibold text, the group label “Khu vực hiển thị” and a sticky bar. The app keeps its `nav` labelled “Phần hội thoại”, 16 px medium text and a bar that scrolls with the page; none of these changed here.

Three equal columns with 14 px text were tried as a style overlay on the unfixed build at 360 px / 32 px: the words stay whole but overflow their buttons (Chat `scrollWidth` 93, Booking 139, `clientWidth` 82). This matches the G1 observation of the published prototype (`checks/shared-header-reflow/README.md`).

## Method

Python Playwright 1.63.0 driving the installed Chrome 158.0.8127.88, headless, with real scrollbars, viewport height 800. The font size is the browser's own setting, written into a new profile before launch (`webkit.webprefs.default_font_size` 16 or 32), not CSS zoom and not a style override. With 32 px the `48rem` media query starts at 1536 px, so the tabs also show at 768 and 1280 px. Each run signs in as the demo admin on a production build served by `vite preview`, against its own freshly started mock in `normal` mode, and opens `/admin/hoi-thoai`.

Raw output: `results-before.json` (build of `e490d44` code) and `results-after.json`.

## Measurements

Width × height of each button in CSS px, with the number of text lines.

| Viewport / font | Before | After |
| --- | --- | --- |
| 360 / 16 | 98.33 × 44 each, 1 line | unchanged; screenshot identical pixel for pixel |
| 360 / 32 | 82.33 × 288 each; Chat 3, Lịch 3, Booking 6 lines | Chat and Lịch 127.5 × 88 on row 1, Booking 263 × 88 on row 2; 1 line each; strip height 306 → 202 |
| 768 / 16 | strip hidden | hidden; identical |
| 768 / 32 | 218.33 × 88 each, 1 line | unchanged (strip image differs in 6 pixels by one colour level) |
| 1280 / 16 | strip hidden | hidden; identical |
| 1280 / 32 | 389 × 88 each, 1 line | unchanged; identical |
| 320 / 32 (extra) | about 70 × 336; 4, 4 and 7 lines | three rows, 223 × 88, 1 line each |

The 360 / 32 “before” numbers equal those recorded in G1 (`650bce5`). After the change no button has `scrollWidth` larger than `clientWidth`, every text rectangle lies inside its button, every button lies inside the strip, and the page `scrollWidth` equals its `clientWidth` in each run and each of the three views.

## Accessible names

Read from Chrome's accessibility tree, the same before and after: navigation “Phần hội thoại” with buttons “Chat”, “Lịch” and “Booking”, `pressed` true on the selected one and false on the others. At 768 and 1280 px with 16 px text the strip and its buttons are ignored by the tree.

## Keyboard

In every run that shows the tabs (360 / 16, 360, 768, 1280 and 320 / 32): Tab reaches Chat, then Lịch and Booking in that order; Enter on Lịch and Space on Booking show the matching panel and move `pressed`; Shift+Tab goes back to Chat and Space selects it; further Tabs leave the strip for the refresh button. Each focused tab matched `:focus-visible` with the 3 px outline, was the top element at its centre and was inside the viewport. `screenshots/a1-tab-reflow/after-360-200-focus.png` shows the ring on the second row.

## Seen elsewhere in A1, not changed

At 360 / 32 other A1 text still breaks inside a word, because `.a1-desk` keeps `overflow-wrap: anywhere`: for example the dates, “nghiệp”, “Studio” and “Phòng” in chat bubbles, the proposal badge and time ranges in the chat view, `phong` in a schedule lane, and a date and the word “booking” on a button in the booking view. This branch covers the tabs only.

## Not covered

No screen reader, real phone, Safari or Firefox. W3C was not rerun because the markup did not change. The `slow`, `error` and `empty` mock modes were not rerun because the strip's style does not depend on them. Yến has not yet accepted the local result.
