# Customer final verification: decline focus, leaving while an answer is out, removed-extra notice at 32 px — 10 December 2026

- **Brief:** `docs/brief/entries/pa4/2026-12-10T23-09-hang-customer-final-verification-gaps.md`, committed in `6b573f0`.
- **Harness and evidence:** [`customer-final-verification/`](customer-final-verification/README.md).
- **This turn changes no product source.**
- **Who ran what:** everything below was run by the assistant (Claude Code, Claude Opus 5.5) on Hằng's machine, in headless Chrome. No person looked at the screens. No screen reader, DevTools Accessibility pane or other browser was used. The earlier customer counts (regression 94/94, 33/33, 153/153; O1 86/86, 17/17, 34/34, 41/41) are earlier Claude runs, not rerun here.

## Result

| Scenario | Case of the brief | Checks | Nu (local) |
| --- | --- | --- | --- |
| `decline` | 1 | **70/70** | 6 documents, 0 errors, 0 warnings |
| `pending-leave` | 2 | **38/38** | 3 documents, 0 errors, 0 warnings |
| `catalogue-32` | 3 and 4 | **67/69**: 2 failures, both product findings (below) | 9 documents, 0 errors, 0 warnings |

Checks by kind:

| Scenario | `ui` | `api-inspect` | `setup` | `cdp` | `env` |
| --- | --- | --- | --- | --- | --- |
| `decline` | 47/47 | 12/12 | 7/7 | — | 4/4 |
| `pending-leave` | 23/23 | 6/6 | 3/3 | 3/3 | 3/3 |
| `catalogue-32` | 55/57 | 4/4 | 4/4 | — | 4/4 |

The kinds:
- `ui`: CDP input on the real pages and what they then show;
- `api-inspect`: GETs by the harness, made with the token that the UI sign-in stored;
- `setup`: Thảo on A1 (Admin UI), or the catalogue fixture on the test database;
- `cdp`: the network interference.

## Findings

Both findings come from case 3 at 360 px with Chrome text at 32 px. At 768 and 1280 px every check passes. Both are in Hằng's customer source. Nothing was changed.

### F1 (medium): Shift+Tab hides the focused extra under the site header on the request form

- **Reproduce:**
  1. Use Chrome with its font size at 32 px, 360 px wide, on `/yeu-cau?conversationId=conv-first-reply`, with the removed-extra notice shown.
  2. Tab to **Gửi yêu cầu**, then press Shift+Tab three times.
- **Result:** the third stop is the checkbox **Thuê áo cử nhân**, at y = 160 px. The sticky site header ends at 209 px.
  - `elementFromPoint` at the checkbox's centre gives `div.pub-header-inner`.
  - The fourth stop, **Bỏ Trang điểm khỏi yêu cầu** (y = 160, h = 322), has its top 49 px under the header. Its centre is visible.
  - Evidence: `results/catalogue-32/keyboard/cat32-360-tab.json` (`back`), the screenshot `keyboard/cat32-360-shift-tab-stop-3.png` (the focused box cannot be seen), and the observation in `results.json`.
- **Same cause, not a failed check:**
  - After **Bỏ Trang điểm khỏi yêu cầu**, focus goes to the left-out note `#yc-extras-saved` (y = 146, h = 768).
  - The note's centre is visible, so the check passes.
  - Its first line starts under the header.
- **Likely cause:**
  - `client/src/components/customer/customer.css:543-550` gives `scroll-padding-top: calc(2 * var(--space-8))` only to `:root:has(.cu-chat)`. That was the chat fix (F5).
  - The request form (`BookingRequestPage.jsx`, the same stylesheet) has none, so browser focus scrolling puts a target at the top edge, under the 209 px header.
  - Forward Tab in the same walks was not covered.
- **Proposed fix (not done):** give the form the same scroll padding, for example `:root:has(.cu-form)`, or one rule for every customer page that uses the sticky header. Then rerun `catalogue-32` as its regression. The header itself (`public.css`, shared) was not examined for ownership.

### F2 (low): the removed-extra notice makes the extras fieldset wider than its box at 360 px

- **What happens:** at 360 px and 32 px text, `fieldset.cu-fieldset` (*Dịch vụ thêm (không bắt buộc)*) has a client width of 215 px, but its content is 253 px wide.
  - The hint, the notice (`.cu-callout`) and the boxes stick out 38 px to the right.
  - The notice's text and **Bỏ Trang điểm khỏi yêu cầu** stick out 6 px.
  - The beige notice crosses the right border of the form card. See `shots/cat32-notice-top-360.png` and `cat32-blocked-text-32-360.png`.
- **What still works:**
  - The page does not scroll sideways.
  - All 26 line boxes of the notice text are inside the screen width and are the top element at their middle.
  - The text is not cut.
- **Not before or after:** with the same measure, the form has nothing too wide after the customer takes the extra out, nor after the extra is restored (6 observations in `results.json`). It comes with the notice.
- **Likely cause:** `.cu-fieldset` is a one-column grid with `min-width: 0` (`customer.css:365-372`). The column takes the min-content width of its widest item: here the notice with the button **Bỏ Trang điểm khỏi yêu cầu** (`BookingRequestPage.jsx:713-733`) and its padding at 32 px. This is not measured further.
- **Proposed fix (not done):** let the column shrink, for example `grid-template-columns: minmax(0, 1fr)`, or let the button wrap inside the notice.

### Observation (not a failed check): the list row of the thread that was left keeps its old state

- **Seen in `pending-leave`, case `thread`:**
  - Linh declined, then picked `conv-linh-1024` before the answer came back.
  - After the release, the list row of `conv-linh-pending` still read *Đang chờ bạn trả lời đề xuất* while the server had stored `declined`.
  - When she opened that thread again, the GET showed the truth.
- **Why:** `ThreadWorkspace.jsx:497` drops an answer that comes back after unmount (`if (!alive.current) return;`), so the page's list is not patched.
- **Assessment:** this follows the documented rule (an answer acts only where it was sent from; the app is not realtime). Nothing leaked into the new view. Recorded for Hằng to decide; it is not proposed as a defect.

## Case 1: Từ chối with the keyboard (`decline`)

- **Seed and setup:**
  - Phúc, `conv-reschedule-offer`. On the fresh seed it has `prop-reschedule-offer` declined, no booking, and 3 messages.
  - Before each of the 6 rounds, Thảo (her own profile) opens A1 with the thread, presses **Kiểm tra lịch**, then **Gửi đề xuất vào chat**. Each time: `POST …/proposals` 201.
  - That is Admin UI setup, as the brief allows, not the customer flow.
  - Each round therefore has its own pending proposal, `prop-1` … `prop-6`, checked by GET. No disabled button is pressed.
- **Each round,** in the profile with text at 16 or 32 px and at 360, 768 or 1280 px:
  1. A typed URL of the thread (a new document).
  2. Tab from the top to **Từ chối** of that card. Every stop is on screen and not covered (8 to 16 stops).
  3. Enter.
- **Checked in all 6 rounds:**
  - exactly one `POST /api/conversations/conv-reschedule-offer/proposal-answers` with `{proposalId: prop-n, decision: "declined"}`;
  - 201, and the answer's `currentProposal` is that ID, `declined`;
  - the card reads *Bạn đã từ chối*, and no **Đồng ý** or **Từ chối** is left in the thread;
  - focus on that card's `h3.cu-card-title`, the last proposal card, `aria-describedby` → *Bạn đã từ chối*;
  - the focused element is on screen, and `elementFromPoint` at its middle is the heading itself. At 32 px and 360 px the heading is at y = 581 and 154 px tall, below the header.
  - Chrome's AX node for `document.activeElement` is a `heading` named *ĐỀ XUẤT LỊCH CHỤP*, with description *Bạn đã từ chối*.
  - Layout: no horizontal scroll, no cut card, one `main`, one h1, no skipped level.
  - The GET afterwards: that proposal is declined, the last message is its `proposalAnswer` (`declined`), and there is no booking.
- **Totals:** 6 POSTs in all, every one declined.
- **Evidence:**
  - `api/decline-*-answer.json` and `-thread.json`;
  - `ui/decline-*-focus.json`;
  - `keyboard/decline-*-before.png` and `-after.png`;
  - `shots/admin-decline-*.png`;
  - `network-admin.json`.

## Case 2: leaving the view while the answer is out (`pending-leave`)

- **Setup:**
  - Linh at 1280 px (16 px text), threads `conv-linh-pending` (A) and `conv-linh-1024` (B, GS-1024). Both threads are titled *Gói Tốt nghiệp Premium*, so the URL and `data-proposal-id` tell them apart.
  - Round 1 uses the seed's `prop-linh-pending`. Rounds 2 and 3 use `prop-1` and `prop-2`, sent by Thảo on A1.
- **Network interference (`cdp`):**
  - `Fetch.enable` on `*/proposal-answers`, at the **response stage**.
  - Each time, the server had already answered **201**. The browser held that answer and released it with `Fetch.continueResponse`, with no change to status, headers or body.
  - While it was held, the card's two buttons were disabled.

| Round | Answer (keys: Tab, Enter) | Left by (before the release) | After the release | Came back by |
| --- | --- | --- | --- | --- |
| `route` | Đồng ý | header link **Thông báo** (mouse), the app's navigation to `/thong-bao` | still `/thong-bao`; focus on its h1 as before; no chat, card, notice or alert | browser **Back** (history) |
| `thread` | Từ chối | the row of B in the list (mouse), the same mounted `/chat` | still B; focus on B's heading `#cu-thread-title` (the app's choice after picking a row) as before; same scroll; no card or alert of A | the row of A in the list (mouse) |
| `sign-out` | Đồng ý | **Đăng xuất** in the header (mouse) | still `/dang-nhap`, no token, no chat; focus as before | A's URL typed, the route guard, the sign-in form with keys |

- **Checked for each round:**
  - URL, focus, heading, notice, scroll and alerts are identical before and after the release.
  - There is one POST with the exact `proposalId` and decision.
  - Coming back reads the thread again with a new GET. The card reads *Bạn đã đồng ý* or *Bạn đã từ chối*, it has no button, focus is not on it, and no POST is added.
  - The harness's GET: that proposal has the decision, stored once.
- **Totals:** 3 POSTs in all. Nothing was sent again.
- **What was not used:** `history.pushState`, request mocking, a changed response.
- **Evidence:** `ui/leave-*.json` (the held request with stage and status, the state before and after the release) and `shots/leave-*-before-release.png` / `-after-release.png`.

## Cases 3 and 4: removed extra at 32 px, then put back (`catalogue-32`)

- **Fixture** (`catalogue-fixture.mjs`, test database only, one transaction per step, `setup` checks):
  - `add-test-packages` adds `pkg-thu-nghiem-mot` and `pkg-thu-nghiem-hai`, two copies of `pkg-ky-yeu`.
  - `drop-first` saves the rows of `Trang điểm` to `api/fixture-captured-trang-diem.json`: 1 `extras` row and 3 `package_extras` rows (Chân dung CV, Kỷ yếu, Premium). It then removes them and `pkg-thu-nghiem-mot`.
  - `restore-extra` inserts exactly those 4 rows again and removes `pkg-thu-nghiem-hai`.
  - Only copies of packages are removed, so every original row can go back.
  - The GET afterwards: the restored `Trang điểm` is equal to the one before (name, description, place in the list).
- **The real trigger:**
  - The only control that reloads the catalogue on the open form is **Tải lại danh sách gói**. It appears after the server refuses a request because its package is gone.
  - The form stays open in the 32 px profile from the prefill to the end. A `window` marker set after it opened is still there after both reloads, and no thread GET is added.
- **Steps:**
  1. Bảo sends `Gói thử nghiệm một`, 12 people, 28/10 06:30 and the three extras, with keys on the 16 px profile (201).
  2. The 32 px profile opens the form from that request.
  3. With keys, Bảo moves the day to 29/10, takes `Thuê áo cử nhân` out and writes a message.
- **Round 1** (`drop-first`):
  - **Gửi yêu cầu**: one POST, the server answers 400 `request.packageId`.
  - **Tải lại danh sách gói** (keys): one `GET /api/catalogue`.
  - The notice names `Trang điểm`, says that the request will go without it and that the studio may have to propose again, and offers **Bỏ Trang điểm khỏi yêu cầu**.
  - The draft stays, `Thuê áo cử nhân` is not brought back, and the gone-package notice shows.
  - Bảo picks `Gói thử nghiệm hai` with the arrow keys. The head count is still 12.
- **At 1280, 768 and 360 px:**
  - Text: the notice is 32 px, with 6, 10 and 26 line boxes. Every line is inside the screen width and is the top element at its middle. No horizontal scroll. Cut boxes: none at 1280 and 768; at 360, **F2**.
  - The button, brought to the middle of the screen, is on screen, not covered and not cut.
  - Keyboard: Tab from the start to the button, Tab on to **Gửi yêu cầu**, Shift+Tab back to the button. Every stop is on screen and not covered at 1280 and 768. At 360: **F1**.
  - Refused send: **Gửi yêu cầu** with the extra still chosen sends **no POST**. Focus goes to `#yc-extras-drop`, on screen and not covered (at 360 px: y = 369, header bottom 209), and `#yc-extras-error` names `Trang điểm`.
- **Bảo takes it out** (Enter on the focused button, 360 px):
  - The notice goes, and the left-out note names `Trang điểm` and has focus. Its centre is on screen; its top is under the header (see F1).
  - The draft stays: 29/10 06:30, `Gói thử nghiệm hai`, 12 people, `Thuê áo dài`, the message.
  - The note's lines (15, 7 and 5 at 360, 768 and 1280 px) are inside the screen width and visible.
- **Round 2 (case 4)** (`restore-extra`, 1280 px):
  - The same 400 and reload on the same document.
  - `Trang điểm` is offered again and its box is **not ticked**. There is no removed-extra notice and no left-out note.
  - The draft stays, and the gone-package notice shows.
  - After **Chưa chọn gói**: `Kỷ yếu lớp`, 12, and `Thuê áo dài` only.
  - At 1280, 768 and 360 px, Tab reaches the unticked box with every stop on screen and not covered.
- **Totals:** 3 POSTs in all (1 sent, 2 refused by the server). The thread has 2 messages.

## Harness errors during this turn

Each was fixed in the harness, then the scenario was run again from a fresh seed. None changed a product expectation.

1. **`decline`, first run (23:23:50, 64/70).**
   - The AX check searched the whole tree for a node with `focused` and found the document's `RootWebArea`.
   - It now asks Chrome for the AX node of `document.activeElement` (`Accessibility.getPartialAXTree` on its object).
   - The DOM checks of the same run already showed focus on the right heading.
2. **`catalogue-32`, first run (23:26:33, 65/69).**
   - Two checks expected the gone-package notice to name the package. The product text is *Gói bạn chọn không còn trong danh mục. Bạn chọn lại nhé.*, and the earlier harness only checked that it shows.
   - They now check that it shows.
   - F1 and F2 were already red in this run.
3. **`catalogue-32`, runs 2 (23:28:19) and 3 (23:29:57).** These runs added detail, with no change to any expectation:
   - which descendants stick out of the fieldset;
   - the same measure after the removal and after the restore;
   - screenshots of the notice;
   - a screenshot of any covered stop.

   The result was 67/69 each time.

Also, the walk "from the top" starts where Chrome's sequential focus starting point is. That is the earlier helper, copied unchanged. In `catalogue-32` it goes through the rest of the form and the header before it wraps to the form. Every one of those stops was checked.

## Environment and run

- **Git:**
  - Branch `hang/pa4-staff-gallery-api`, HEAD `6b573f029ee933d2ba1fb1fbd08946b48f2a8f91` (the brief). Baseline `7d945ff` is an ancestor.
  - Tracked files and the index were clean, with no `MERGE_HEAD`. The only untracked folders were `client/dist/` and this turn's files.
- **`client/dist/`:** the sorted list of its 99 file hashes is the same at the start and the end. The SHA-256 of that list is `437f8c4e…a9a39`. Nothing was built into it.
- **Build:** temp `vite build` outside the repo, `index.html` `b86b3aa8…f787f9c`.
- **Database:**
  - `127.0.0.1:55437/gradstudio_test`, container `gradstudio-hang-pg17-test`. It was stopped at the start, started for the runs, and stopped again after them.
  - Before each scenario: Express stopped, then `checks/customer-po36-ui/setup.mjs` (unchanged, SHA-256 `3c1f895a…`), which refuses to run while another session is connected.
  - After the last run: 0 other sessions.
- **Express:** on :3001, with a random `JWT_SECRET`, gateway and SMTP variables empty, `APP_NOW=2026-10-23T14:00`, and uploads in a temp folder (removed afterwards).
- **Tools:** Chrome 158.0.8127.108 headless with temporary profiles (removed), Node v22.20.0, Nu 26.12.9 local (`vnu.jar` `92b0cb70…`), OpenJDK 21.0.8.
- **Final runs, sequential, each from a fresh seed (+07:00):**

  | Scenario | Started |
  | --- | --- |
  | `decline` | 23:24:58 |
  | `pending-leave` | 23:25:47 |
  | `catalogue-32` | 23:31:24 |

- **SHA-256 as run:**
  - harness: `5424aff79032fee405efc2116eb5df27900b95a8ece11c55df8b47654e5fc2fc`;
  - fixture: `b9bfec03b88ee1071ea0b38814a4b1e103a31a658a9f953f7a8af35f59ca47c7`.
- **Evidence files:** 177 files in `customer-final-verification/` (55 PNG with a valid signature), plus this report.
  - 18 rendered documents, kept raw byte for byte. All 18 SHA-256 match `w3c.json` (`documents`) and `results.json` (`rendered`).
  - Their only whitespace exception is trailing whitespace on line 12 (the rendered root's blank line), as in the earlier customer evidence.
  - Every other text file ends with a newline and has no CR and no trailing whitespace.
  - JSON formatted with Prettier.
  - No token or password in any result file. Checked by the harness, and again with a search for JWT-like strings.
- **Repo checks after the evidence was written:**
  - `npm run check` (Prettier and ESLint): passed;
  - `node --check` of the two modules: passed;
  - `git diff --check`: clean, since no tracked file changed.

## Not run, or not reachable

- Cases 1–4 on other browsers, touch, page zoom, or OS text scaling. Only Chrome's font-size setting was used.
- Case 2 at 360/768 px and at 32 px: only 1280 px with 16 px text. Switching threads on the same page needs the list beside the thread (≥ 80rem).
- Case 2 with a request-stage hold (the POST not yet at the server): not done. The response stage is the case the brief names, where the server has saved the answer.
- Case 4 at 32 px with a refused send: nothing is refused after the restore, by design. Only layout and Tab were checked.
- F1 and F2 on pages other than this form.
- The full server, PA3, PA4 and Admin/F9 suites, and the earlier customer scenarios: not rerun, since no product source changed.

## Manual checks still needed (a person)

| Check | Why the runs above do not cover it |
| --- | --- |
| Screen reader (NVDA or VoiceOver): what is announced after Từ chối, at the refused send and at the left-out note | The AX role, name and description are Chrome's tree, not speech |
| DevTools Accessibility pane on the declined card and the notice | Not opened |
| Contrast of the notice and the pills at 32 px | Not measured |
| 200 % page zoom and OS text scaling, in Chrome, Firefox and Safari | Only Chrome's font setting, headless |
| Touch, and a real phone at 360 px | Mouse and keyboard events only |
| F1 and F2 by eye, after a fix | The screenshots show them; a fix needs its own check |

## Codex review — 10 December 2026, 23:38

Codex inspected the actual customer CSS and request markup, the two saved failure details and both screenshots (covered Shift+Tab stop and notice crossing the form border). The F1 checkbox rectangle at y160–200 lies under the header ending at209; the screenshot does not show the focused checkbox. The root scroll-padding rule is scoped to .cu-chat, so it does not apply to .cu-request. F2 records a253px scroll width in a215px extras fieldset; .cu-fieldset is a grid without an explicit shrinkable track. These observations support both product findings. The proposed CSS causes remain hypotheses until a fix is run; Codex did not patch or live-probe the browser styles.

Recorded results independently counted by Codex: decline70/70, pending-leave38/38, catalogue-3267/69, exactly the two reported failures. All18 rendered HTML hashes match their Nu manifests with no error/warning messages. The177 files under customer-final-verification contain55 valid PNG signatures and122 text files without CR bytes and with final newlines. Trailing whitespace is confined to line12 of18 raw HTML documents. Harness and fixture hashes match the reported5424aff79032fee405efc2116eb5df27900b95a8ece11c55df8b47654e5fc2fc andb9bfec03b88ee1071ea0b38814a4b1e103a31a658a9f953f7a8af35f59ca47c7.

Codex ran node --check for both modules, npm run check and read-only Git checks; all passed. No product source, index, commit or push changed during the review. Browser/Express/DB/Nu execution and historical dist preservation remain Claude's checks; Codex did not repeat them.

Recommendation: preserve this red evidence and make a small customer-owned CSS fix for F1/F2, then rerun the same checks without weakening them. Keep the stale thread-list observation as a documented non-realtime limitation for this bounded task; do not add polling or change response/session semantics to address it here. The successful decline/pending-leave/extra-restoration cases narrow those earlier gaps but do not establish manual screen-reader, contrast, zoom, touch or cross-browser acceptance. Record commits and any source-fix brief still require the agreed commit workflow before the next handoff.
