# Request form at large browser text: F1 and F2 fixed in CSS — 10 December 2026

- **Brief:** `docs/brief/entries/pa4/2026-12-10T23-38-hang-customer-request-large-text-css-fix.md`, committed in `6de78fa`.
- **Findings fixed:** F1 and F2 of [customer-final-verification-20261210.md](customer-final-verification-20261210.md). That report and its `results/` are unchanged.
- **Who ran what:** everything below was run by the assistant (Claude Code, Claude Opus 5.5) on Hằng's machine, in headless Chrome. No person looked at the screens, and no screen reader, Accessibility pane or other browser was used.
- **Not covered by earlier results:** GitHub CI and the published #84 head (`7d945ff`) do not include this change.

## Result

| Scenario | Red evidence (`results/`, first run) | Before the fix, this harness (`results-after-form-css/before-css/`) | After the fix (`results-after-form-css/`) |
| --- | --- | --- | --- |
| `catalogue-32` | 67/69 (F1, F2) | 75/79: the same 2, plus 2 added checks red | **79/79** |
| `catalogue-16` (new control, form at 16 px) | — | 78/78 | **78/78** |
| `decline` | 70/70 | — | **70/70** |
| `pending-leave` | 38/38 | — | **38/38** |

- **The 177 first-run checks (70 + 38 + 69) are all still there and all pass**, compared by name with the first run's `results.json`.
- In `catalogue-32`, 68 names are identical. The F2 check carries the number of measured line boxes in its name: it was *26 line boxes*, and is now *34*, because the notice is narrower now that it stays inside the form. Its logic is unchanged.
- The harness adds 10 checks to `catalogue-32`, named `(added)`. `catalogue-16` is a new scenario.
- **Nu (local 26.12.9, `vnu.jar` `92b0cb70…`):**
  - after the fix: 27 documents, 0 errors and 0 warnings;
  - before-css runs: 18 documents, 0 errors and 0 warnings.

## Source change: CSS only, Hằng's `client/src/components/customer/customer.css`

- **Size:** +22 lines, 0 removed. SHA-256 `ce4244aa…d611f4`; at HEAD it was `95221a7e…5fa71`.
- **F1:** `:root:has(.cu-request) { scroll-padding-top: calc(2 * var(--space-8)); }`.
  - This is the same value as the chat's rule, which is kept as it was.
  - `.cu-request` is the root of the request page only.
  - The value is `8rem`: 256 px at 32 px text, against a 209 px header at 360 px; 128 px at 16 px text.
- **F2:**
  - `.cu-request .cu-fieldset { grid-template-columns: minmax(0, 1fr); }`: the grid track no longer takes the min-content width of the notice.
  - `.cu-request .cu-callout .cu-button { max-width: 100%; padding-inline: var(--space-3); overflow-wrap: anywhere; }`: with the track shrunk, the button **Bỏ Trang điểm khỏi yêu cầu** (side padding `--space-5`, 48 px at 32 px text) did not fit the notice's 151 px of content. With `--space-3` it fits, at 151 × 322 px, and every word stays whole (`shots/cat32-notice-drop-360.png`). `overflow-wrap: anywhere` breaks a word only when it cannot fit on a line of its own.
- **Not changed:**
  - JSX or JS, labels, semantics, the POST guard, the explicit removal, the catalogue lists, the draft, focus targets and O1;
  - `public.css` and the shared header;
  - server, contract, mock and seed;
  - no `overflow: hidden`, no `!important`, no fixed width, and the notice text is the same.

## Before and after (360 px, Chrome text 32 px)

| Measure | Before (`before-css/catalogue-32`) | After |
| --- | --- | --- |
| Shift+Tab stop **Thuê áo cử nhân** | y = 160, header bottom 209, `elementFromPoint` → `div.pub-header-inner` | y = 638, not covered |
| Shift+Tab stop **Bỏ Trang điểm khỏi yêu cầu** | y = 160, h = 322 (top 49 px under the header) | y = 416 |
| First line of the focused left-out note | top 174, `elementFromPoint` → the header | top 302, the note itself |
| Extras fieldset | client width 215, content 253 (38 px over) | nothing wider than its box |
| Notice text | 26 line boxes, all inside the screen | 34 line boxes, all inside the screen, inside the form card |
| Button | 189 px wide, 6 px past the fieldset | 151 × 322 px, words whole |

- At 768 and 1280 px, with 16 or 32 px text, nothing changed from green to red.
- `catalogue-16` was green before and after.
- **Evidence:**
  - `results-after-form-css/catalogue-32/keyboard/cat32-360-tab.json` and `ui/cat32-notice-360.json`;
  - `ui/cat32-dropped-first-line.json`;
  - `shots/cat32-notice-top-360.png`, `cat32-notice-drop-360.png`;
  - `keyboard/cat32-dropped-360.png`;
  - the before images and JSON at the same paths under `before-css/`.

## Checks still covered after the fix

- **Catalogue restore (case 4):**
  - `Trang điểm` is offered again and is not ticked;
  - the draft (29/10 06:30, message, `Thuê áo dài`, 12 people after Chưa chọn gói) stays;
  - the refused send still sends no POST and moves focus to the button;
  - 3 POSTs in all.
- **The form at 16 and 32 px, 360/768/1280 px, in three states:**
  - with the notice: notice lines, Tab, Shift+Tab, refused send;
  - after the removal: left-out note lines;
  - after the restore: Tab to the box.
- **The chat (F5):** the new rule needs `.cu-request` in the document, so the chat page keeps only its own rule. `decline` (the chat at 360/768/1280 px with 16 and 32 px text, Tab to Từ chối, focus on the heading) and `pending-leave` pass unchanged. The 153-check `text-size` scenario was not rerun.

## Harness change

`customer-final-verification.browser.mjs`: +163 −98 (`git diff --numstat`). SHA-256 `1997800e…bca1` (the first run's was `5424aff7…`). Fixture unchanged (`b9bfec03…`).

- **`runCatalogue32` became `runCatalogue(pages, px)`.**
  - With 32 every check name, file name and step is the first run's. The 98 removed lines are those strings turned into templates (`cat32` → `${C}`) and Prettier's reflow.
  - With 16 (`catalogue-16`), the form opens in the 16 px page by a typed URL instead of the second profile's sign-in, and the font check expects 16px.
- **10 added checks in `catalogue-32`, each named `(added)`.** At each width:
  1. Every Tab and Shift+Tab stop outside the header starts below the header's bottom (3 checks).
  2. So does the focused button after the refused send (3 checks).
  3. So do the Tab stops after the restore (3 checks).

  At 360 px, the first line of the focused left-out note is below the header and on top (1 check).

  They exist because the first run's centre test passed for a control only partly under the header. Two of them were red before the fix.
- **`FOCUS` also returns** `inHeader` and `vh`. No first-run check reads them.
- **Harness error of this turn:**
  - The first version of the added stop check also required each stop to end on the screen.
  - The first before-css run (23:48) gave `catalogue-16` 77/78. A textarea at 360 px ended 33 px below the screen, because Chrome scrolls a focused textarea only to its caret. That measures the browser, not the header.
  - The bottom condition was removed, and both before-css runs were repeated from a fresh seed (23:49 and 23:50).
  - The `catalogue-32` reds were the same in both versions.

## Environment and run

- **Git:**
  - Branch `hang/pa4-staff-gallery-api`, HEAD `6de78fa` (the brief), with `6b573f0` and `7d945ff` as ancestors.
  - Index clean, no `MERGE_HEAD`, no reset, stash or checkout.
- **`client/dist/`:** the sorted list of its 99 file hashes is the same at the start and the end; the SHA-256 of that list is `437f8c4e…a9a39`.
- **Builds:** temp `vite build` outside the repo.
  - before: `index.html` `b86b3aa8…`, the same as the first run;
  - after: `167e69b3…`.
- **Database:** `127.0.0.1:55437/gradstudio_test`, container `gradstudio-hang-pg17-test`.
  - It was stopped at the start, started for the runs, and stopped after them, with 0 other sessions.
  - Before each scenario: Express stopped, then `checks/customer-po36-ui/setup.mjs`.
- **Express:** on :3001, with a random JWT secret, no gateway or SMTP, `APP_NOW=2026-10-23T14:00`, and temp uploads (removed afterwards).
- **Tools:** Chrome 158 headless with temporary profiles (removed), Node v22.20.0, OpenJDK 21.0.8.
- **Final runs, sequential, each from a fresh seed (+07:00):**

  | Scenario | Build | Started |
  | --- | --- | --- |
  | before-css `catalogue-32` | before | 23:50:00 |
  | before-css `catalogue-16` | before | 23:50:48 |
  | `catalogue-32` | after | 23:52:01 |
  | `catalogue-16` | after | 23:52:58 |
  | `decline` | after | 23:53:48 |
  | `pending-leave` | after | 23:54:35 |

- **Evidence:** 409 files in `results-after-form-css/` (112 PNG).
  - 45 raw rendered documents, kept byte for byte; all SHA-256 match `w3c.json`.
  - Their only whitespace exception is line 12 (the rendered root's blank line), as before.
  - Every other text file has a final newline, no CR and no trailing whitespace.
  - JSON formatted with Prettier. No token or password.
- **Repo checks:** `npm run check` (Prettier and ESLint) passed, `node --check` of both modules passed, and `git diff --check` was clean.

## Limits and manual checks still needed

- The F1 rule is checked on the request form only. Other customer pages with the sticky header and no scroll padding were not examined.
- No full form matrix at 200 % page zoom, OS text scaling, other browsers or touch.
- The 153-check chat `text-size` scenario, O1/prefill, Admin, the full server, PA3 and PA4 were not rerun (CSS-only change, scoped to `.cu-request`).
- The stale thread-list row after leaving a thread stays a recorded limit.
- **Manual checks still needed (a person):**
  - a screen reader at the refused send and at the left-out note;
  - the DevTools Accessibility pane;
  - contrast of the notice;
  - 200 % zoom in Chrome, Firefox and Safari;
  - a real phone;
  - viewing the narrow notice by eye at 32 px.

## Codex review — 11 December 2026, 00:02

Codex read the actual CSS and harness diffs and inspected the saved 360 px notice-button and focused-note screenshots. The source change adds only the three request-scoped CSS rules described above; the chat rule and shared header are unchanged. The notice button stays inside its callout with whole words, and the focused note begins below the header. A tall note still needs scrolling; this evidence does not require the whole note to fit simultaneously.

Codex independently counted the saved results: before-css catalogue-32 is 75/79 with the two original and two added failures; catalogue-16 is 78/78. After-css results are 79/79, 78/78, 70/70 and 38/38 respectively. All 177 original assertion names and order remain, allowing only the measured line-count substitution from 26 to 34. The diff preserves their predicates and adds the header-top checks. All 45 rendered HTML hashes match their Nu manifests (zero errors/warnings); the 409 evidence files include 112 PNG signatures. Text whitespace exceptions are confined to line 12 of the 45 raw HTML files. The original results, report and fixture have no Git diff. The 99 dist files still match the previously recorded aggregate hash.

One nonblocking wording nit remains: the added refused-send check name says the button “ends on the screen”, but its predicate only checks the top against the header. The original visibility/occlusion checks still run. Treat this as a header-top check, not proof that its bottom is visible; preserve the recorded run's label rather than rewriting its evidence.

Codex ran npm run check, node --check for both modules, and read-only Git checks successfully. Codex did not rerun Express, Chrome, DB scenarios, builds or Nu. Those runs remain Claude's evidence. No stage, commit or push was performed during this review. Recommendation: accept the bounded F1/F2 CSS fix; manual accessibility and the binary checker decision remain open.
