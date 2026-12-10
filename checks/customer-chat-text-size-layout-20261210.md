# Customer chat with enlarged browser text (F5): layout fix check, 10 December 2026

Brief: `docs/brief/entries/pa4/2026-12-10T16-15-hang-customer-chat-text-size-layout.md`, committed in `7691fb0`. Earlier evidence, unchanged: [customer-po36-ui-fix-20261210.md](customer-po36-ui-fix-20261210.md) with `checks/customer-po36-ui/results-after-fix/`, and the baseline `checks/customer-po36-ui/results/`. Output of this run: `checks/customer-po36-ui/results-after-layout/`. Everything below was run by the assistant (Claude Code) in headless Chrome; no person, no screen reader and no DevTools pane checked it.

## Result

| Scenario | After the F1–F4 fix (`results-after-fix/`) | After this fix (`results-after-layout/`) |
| --- | --- | --- |
| `change` | 91/93, 2 failed (F5) | **93/93** |
| `costume` | 31/31 | **31/31** |
| `text-size` (new) | — | **152/152** |

- `change` and `costume` ran with their checks unchanged: same names in the same order as `results-after-fix/` (compared by script: none missing, none added). The two F5 checks now pass with the same measurement (Tab stops and the focused alert, on screen and not covered by `elementFromPoint` at the middle of the visible part), at the same 32 px text, 360 px width and 900 px height.
  - `keyboard text-200 360: Tab reaches Đồng ý on the stale view (7 stops)`: before, the message log and **Đồng ý** were covered by `header.cu-pane-head`; now no stop is covered.
  - `keyboard text-200 360: one POST answered 409; focus on the alert of that card`: before, `coveredBy: button.cu-button` (the composer's **Gửi**); now one POST, 409, focus on that card's `role=alert`, not covered.
- Nu 26.12.9 on the rendered customer documents: `change` 11, `costume` 3, `text-size` 12, **0 errors, 0 warnings** each. The 26 SHA-256 values match the `documents` of each `w3c.json`.

## Source change (`client/src/components/customer/customer.css` only)

`git diff --numstat`: 18 added, 19 removed. SHA-256 `9c995508…bc8bc5` before, `95221a7e…5fa71` after.

1. `.cu-pane-head`, `.cu-composer`, `.cu-readonly-foot` are no longer `position: sticky` (with their `top`/`bottom`/`z-index`); the `position: static` override inside `@media (min-width: 80rem)` is removed because it is now the default. Under 80rem they are in the page's flow.
   - Why this and not a narrower breakpoint: media queries in `rem` follow the browser's text size, so with text at 32 px the `48rem` and `80rem` layouts start at 1536 and 2560 px. At 768 and 1280 px with 32 px text the chat is in its narrow layout, where the sticky header and box took most of the screen. Keeping them sticky from 48rem would still be sticky for any 32 px window from 1536 px wide.
   - The thread still opens at its newest message (`scrollToEnd` in `ThreadWorkspace.jsx`, unchanged), so the box is on screen when the chat opens (checked in all 24 state × width × text-size cells below).
2. `:root:has(.cu-chat) { scroll-padding-top: calc(2 * var(--space-8)); }`. The site header (`.pub-header`, `public.css`, shared, not changed) is sticky. Without page scroll-padding, Shift+Tab put **Từ chối** under it at 768 and 1280 px with 32 px text, and PageDown moved 787 px per step at 360 px while only 691 px are below the 209 px header, so ~96 px per page were never shown. Chrome uses the root's scroll-padding for focus scrolling and for PageDown (probed: 787 → 423 px steps with 13rem). The header is `--space-8` high and wraps to a second row at 360 px with 32 px text (measured 209 px); 8rem is 256 px there. Only on the chat page (`:has(.cu-chat)`).
3. `.cu-pane-heading p` wraps (`overflow-wrap: anywhere`) instead of `overflow: hidden; white-space: nowrap; text-overflow: ellipsis`. At 360 px with 16 px text the booked line *Booking: GS-1025* was 83 px wide for 142 px of text: the code link was cut and its middle was under the **Tải tin mới** icon (Tab stop `coveredBy: span.cu-refresh-icon`). Found by the new `booked-360` Tab check, pre-existing and not caused by item 1.

No markup, JS, shared component or hook, `studio-chrome.css`, `public.css`, API, server, mock, contract, schema or seed was changed. The F1–F4 code (state, reason, focus effect, busy/version/session guards) is untouched; the focus effect's `scrollIntoView({ block: 'center' })` is unchanged.

## Harness change

`checks/customer-po36-ui/customer-po36-ui.browser.mjs`: +348, −2 (`git diff --numstat`). SHA-256 `4c8bb542…31241` before, `3b2a9e11…b5776d` as run. The two removed lines are the scenario list (`change|costume` → `change|costume|text-size`) and the dispatch (`else await runCostume` → `else if … runCostume … else runTextSize`). No check, selector, expectation, viewport or text size of `change` or `costume` changed. `KEYS` gains `PageDown`. `checks/customer-po36-ui/README.md` describes the new scenario and output folder.

New scenario `text-size` (its own fresh seed):

1. Hoa (16 px, 1280 px) opens **Gửi yêu cầu đặt lịch** from the chat with Tab + Enter and changes her request to 27/10 09:00 with keys only, as in `change` → invalidated.
2. Matrix at each state, invalidated, pending (after Thảo's proposal on A1), accepted, booked (after Thảo's booking): Hoa's two profiles (16 px, 32 px) × 360/768/1280 px, each a new history entry (through `about:blank`, see "Went wrong"):
   - opens at the newest message, the box on screen and not covered, no horizontal scroll (24 checks);
   - layout and AX checks of the shared `capture` (48), screenshots, the 16 px HTML for Nu;
   - Tab from the top of the page to the box (24) and Shift+Tab from the box back to the pane header (24), every stop on screen and not covered;
   - pending: **Đồng ý** and **Từ chối** among those stops, uncovered (6).
3. 32 px, 360 px: a successful **Đồng ý** with Tab and one Enter: one POST, 201, accepted, `Đã chốt lịch`; focus on the heading of the card just accepted, on screen and not covered. The stale 409 path of `change` is kept as it was.
4. 32 px, 360/768/1280: PageDown from the top to the end of the page, every step longer than 0 and no longer than the screen below the site header (max step 563 px; 691 px below the header at 360, 771 at 768/1280), the box on screen and not covered on the way.
5. 32 px, 360 px: Tab to the box, Vietnamese text, Enter: one POST `kind: text`, 201; the new message ends on screen above the box and below the site header; the focused box on screen and not covered.
6. 32 px, 360 px, booked: a reload keeps the newest message and the box on screen; **Chi tiết** with Tab + Enter opens with focus inside, uncovered, and links the booking; Esc closes it and focus returns to **Chi tiết**, uncovered.

## Run

- Git: branch `hang/pa4-staff-gallery-api`, HEAD `7691fb0`, baseline `f0a56ed` verified as its ancestor, empty index, no `MERGE_HEAD`. `client/dist/`: 99 files, SHA-256 list taken before and after (`437f8c4e…` list hash), identical.
- Build: `npx vite build --outDir <scratchpad>/build --emptyOutDir` outside the repo; final build `index.html` SHA-256 `c588f0a8…c84d6`.
- DB `127.0.0.1:55437/gradstudio_test` (container `gradstudio-hang-pg17-test`, started for this run with Docker Desktop). Before each scenario: Express stopped, `checks/customer-po36-ui/setup.mjs` (0 other sessions, reset, shared seed; `conv-offer-accepted` `Đã chốt lịch`, accepted, 3 messages, no booking).
- Express on :3001 as in the README: random JWT secret, VNPay/ZaloPay and SMTP empty, `APP_NOW=2026-10-23T14:00`, uploads in the scratchpad. Stopped after each scenario.
- Chrome 158.0.8127.108 headless, temporary profiles removed by the harness. Nu 26.12.9 (jar `92b0cb70…`), OpenJDK 21.0.8.
- Final runs, sequential, Asia/Saigon: `costume` 16:41:02, `change` 16:41:35, `text-size` 16:51:12, each `--out checks/customer-po36-ui/results-after-layout/<scenario> --vnu … --java …`, exit 0. Then `npx prettier --write "checks/customer-po36-ui/results-after-layout/**/*.json"`.
- Hoa changed her request and answered through the UI; Thảo used A1 in her own profile. The harness sent GET requests only.
- `npm run check`: passed. `git diff --check` on the tracked changes: clean. The 184 new text files of `results-after-layout/` (61 PNG apart): LF only, final newline. Trailing whitespace only on line 12 of the 26 rendered `.html.txt` files: a whitespace-only line inside `<div id="root">` of the rendered document, kept byte for byte (as in `results-after-fix/`).

## Went wrong (earlier runs of this session, outputs in the scratchpad, not kept)

1. With only item 1 of the CSS, `change` (harness unchanged, without Nu) gave 92/92: both F5 checks passed.
2. The first `text-size` run gave 141/151. Causes:
   - Harness, mine: after `Page.navigate` to the URL already open, Chrome keeps the history entry and its `history.state`, so the app's ScrollManager restored the entry's last position as on a reload (probed: same `gsEntry`; through `about:blank` a new one and the newest message). The matrix and the 32 px steps now use a new entry (`visit`).
   - Harness, mine: PageDown positions were read 150 ms after the key, before the animated scroll ended, so the loop stopped after one step; a probe showed readings in the middle of the animation (549/952/564 px). They are now read once the position is stable for 400 ms.
   - Harness, mine: two checks compared `scrollY` with the end of the page, which includes the footer, and one required the middle of a 472 px new message to be uncovered while the 32 px box takes most of the screen; they now check the box and the end of the message.
   - Real: Shift+Tab put **Từ chối** under the sticky site header (768 and 1280 px, 32 px), and PageDown steps were longer than the screen below the header → item 2.
   - Real: the booking link cut at 360 px, 16 px → item 3.
3. With items 2 and 3 and the corrected checks: `text-size` 151/151 (without Nu), then the final runs above.

## Open

- Below 80rem the message box no longer stays at the bottom of the screen while reading older messages, as it did in the export (also at 100 % text). It is on screen when the thread opens and after sending, and Tab and PageDown reach it. This is a design change for Hằng to accept or reject.
- The comments of `ThreadWorkspace.jsx` (around lines 378 and 457) still describe a sticky box and pane header. The brief allows markup changes only when needed, so the JSX was not touched; the code behaves the same either way.
- `scroll-padding-top` is sized from the header as measured here (one row of `--space-8`, two rows at 360 px with 32 px text). A header with more rows (longer menu, text above 32 px) is not covered. The header itself (`public.css`) is shared and was not changed.
- Not run: the 80rem layout with 32 px text (2560 px wide and more), text sizes other than 16 and 32 px, other heights than 900 px, focus after **Từ chối**, `Thuê áo dài`, screen reader, touch, other browsers. Admin/F9 and the full server, PA3 and PA4 suites were not rerun (CSS-only change). O1 (the form starts from the latest request), Admin focus and Yến's legacy extras are outside this brief.
- AX results come from Chrome's accessibility tree over the DevTools protocol; they do not show what a screen reader announces.

## Codex review — 10 December 2026, 18:18

Codex reviewed the actual CSS and harness diffs against HEAD7691fb0. Only customer.css changes product source. The bodies of runChange and runCostume remain identical after newline normalization; the new scenario and dispatch do not weaken their checks. Recorded names and order match the prior change93 and costume31 results. Codex independently counted the stored JSON: change93/93, costume31/31 and text-size152/152; all26 rendered HTML hashes match their Nu manifests with recorded zero errors and warnings. CSS SHA-256 is95221a7e1e545447743859e8a0c5c4fe6c70b15445f352acc5aadfc1d135fa71; harness SHA-256 is3b2a9e1173f05bce09ee93dbca40545885938a4a1b1782f776fc9f3bfeb5776d.

The245 evidence files include61 PNGs with valid signatures and184 text files with final newlines and no CR bytes. Trailing whitespace is confined to line12 of26 rendered HTML files, consistent with the stated byte-preservation exception. Codex viewed the successful32px/360 acceptance-focus screenshot and the stale409-focus screenshot; the relevant focused targets are visible below the site header. It also inspected the recorded PageDown geometry and existing80rem CSS. Desktop already used static header/composer before this change; the behavioral change applies below that breakpoint.

Codex ran node --check on the harness, npm run check, and tracked git diff --check; all passed. Codex did not rerun browser, Nu, DB, build or server tests. Their execution counts above remain Claude's local results, not CI or manual acceptance. Initial/final dist preservation is Claude's recorded comparison; Codex did not independently reproduce that historical comparison.

No blocking source defect was found within the checked viewport/text-size matrix. Acceptance still requires Hằng's decision to let the composer scroll with the page below80rem. The fixed8rem scroll-padding is a bounded allowance for the measured header, not a general guarantee for arbitrary header content, text sizes or viewport heights. Stale sticky comments in ThreadWorkspace.jsx are a documentation nit; no runtime source change is needed for this review. The untested conditions and other ownership items listed above remain open. Nothing was staged, committed or pushed during this review.
