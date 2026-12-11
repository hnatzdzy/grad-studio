# R7 synchronization integration and customer focus fixes (11 December 2026)

Brief: `docs/brief/entries/pa4/2026-12-11T12-31-hang-integrate-r7-sync-and-fix-customer-focus.md`, committed in `15f4af0350b0a9d62b7c54cd047ade6a026e73eb`. Work by Claude Code (Claude Opus 5.5) for Hằng, in the main working copy, one task at a time, from 12:37 to 13:40 +07. Evidence: [`pa4-r7-sync-customer-focus-20261211/`](pa4-r7-sync-customer-focus-20261211/README.md).

**One local merge commit was created, as the brief allows: `365673bf554c496d4d64fb989c708949f2c963e1`.** The UI change, the evidence, this report and the AI-LOG entry are **not staged or committed**. Nothing was pushed and nothing was written to GitHub (it was only read: `git fetch`, `git ls-remote`, `gh pr view 77`, `gh api` GET of comment 7609312726). No test, helper, fixture, contract, seed, checker, runner, mock, server or `docs/` file was changed; `client/dist/` and every earlier file under `checks/` are byte-identical at start and end.

The earlier red results stay as they are: the full-suite **FAIL 679/680** on `6b80fd3` (`pa4-integration-20261211/server-full.tap`) and the matrix **FAIL 431/447** (`pa4-remaining-verification-20261211/shell-matrix*`). The snapshot “waiting for Yến” in the report of 10:26 is history; Yến answered at 10:58 +07 (below).

## 1. Integration of #77 at `b325a1f` (brief §A)

| Step | Fact |
| --- | --- |
| Start | branch `hang/pa4-staff-gallery-api`, HEAD `15f4af0` (the brief commit on `dd0aa38`); index clean, only `client/dist/` untracked |
| Remote (12:37 +07) | `refs/heads/yen/bookings-admin` and `refs/pull/77/head` = `b325a1f9656019d697e04914a8fa3f7b0d46c5ab`; #77 OPEN, Draft, base `main`. `main` `1ace55b`, #84 `7d945ff`, unchanged. `b325a1f` was not in the local branch; `c0ce349` (the earlier #77) is |
| Delta `c0ce349..b325a1f` | exactly `1801e56` (brief), `f3c80e8` (test), `b325a1f` (AI-LOG), all by Tran Kim Yen; 4 paths: `server/test/R7-admin-payment-expiry.test.js` (+40 −6), two new Yến brief/AI-LOG files, two `Update` lines added to Yến's own AI-LOG entry of 00:34. No product source |
| Review of the test diff | the wait is now `waitForBothClocks`: polls every 5 ms until SQL says both `clock_timestamp() >= deadline` and the Node ISO time `>= deadline`; the deadline stays a `timestamptz` string in SQL, so its microseconds are kept (the old `new Date(deadline)` truncated them); timeout by `performance.now()` (monotonic, 2 s) with both values in the error. Before the wait, one SQL row asserts `started < deadline`, `clock_timestamp() < deadline` and Node `< deadline` (the request is blocked before the deadline). After the wait it asserts `pg_past` and `node_past`. The HTTP status and the stored payment assertions of `afterLockWait` are untouched (no hunk there). Matches Yến's comment [7609312726](https://github.com/NhatVy177/grad-studio/pull/77#issuecomment-7609312726) |
| Merge | `git merge --no-ff --no-commit b325a1f9656019d697e04914a8fa3f7b0d46c5ab`: no conflict; staged paths exactly the 4 above; each staged blob equals its blob in `b325a1f` |
| Checks before the commit | `npm run check` exit 0. `git diff --cached --check`: **one line**, `docs/brief/entries/pa4/2026-12-11T10-34-yen-r7-clock-synchronization.md:16: new blank line at EOF`, inside Yến's file as committed in `1801e56`. Work stopped there and Hằng was asked; she chose to keep the file byte for byte and commit, as with Yến's 00:11 brief file in the earlier integration |
| Merge commit | **`365673bf554c496d4d64fb989c708949f2c963e1`**, parents `15f4af0` and `b325a1f`, tree `304f2f26932360042fca985c278485cbaee66344`, author and committer Truc Hang, 12:43:47 +07, message *Merge the R7 clock synchronization of #77 at b325a1f into the integration branch*, no co-author or sign-off. `git diff --stat HEAD^1 HEAD` = the same 4 paths |

Not adopted from #77: Yến's CI (run `48709448723`, server 673/673 on her branch) and her local probes (30/30, old source 0/3) are hers and were not rerun here; they are not the result of this 680-test tree.

## 2. Server on the integrated tree

Both with the wrapper (README), the server tree of `365673b`:

| Run | Result | File |
| --- | --- | --- |
| R7 Admin file | **21/21**, 0 fail/cancelled/skipped/todo, 20.4 s | `server/r7-admin.tap` |
| Full server, `--test-concurrency=1`, **once** | **680/680 PASS**, 84 suites, 0 fail/cancelled/skipped/todo, 346.5 s, exit 0 (12:44:59–12:50:45 +07); stderr empty | `server/server-full.tap` |

Clock lines of the three lock-wait cases (the test prints them on success). From the printed values, the request started waiting 500 ms before the deadline each time, and at release PostgreSQL was past the deadline by 3.7–10.0 ms (file run) and 13.9–19.3 ms (full run), Node by 1.3–6.7 ms and 12.0–17.8 ms. All six have `pg_past` and `node_past` true.

This is a **new, separate result**: the integrated tree with Yến's synchronization passes the full suite once on this machine. It does not prove what caused the earlier 679/680 run, and that run stays FAIL in its own record. No retry was needed or made; no targeted rerun was needed. PA#3/PA#4 contracts and strict mode were not rerun (only a test file changed); strict 174/175 (`gallery.md:443`) is unchanged and still FAIL.

## 3. Causes and the UI change (brief §B, §C)

Diff: `client/src/components/customer/gallery/useBarSticks.js` +49, `gallery.css` +10, `client/src/components/catalogue/catalogue.css` +24 −1. All three are Hằng's F9/F1 files. No JSX, shared hook, `ScrollManager`, shared header, payment code, API, contract or dependency changed.

### F-C, K11 focus under the bottom bar

- **Cause (from the evidence):** the bar is `position: sticky; bottom: 0`. Chrome scrolls a newly focused control only when it is outside the scroll port; a check box or zoom button inside the window but under the bar was “visible” to it, so it stayed there (`visibleFraction 0`, covered by `.cu-g-bar-row`/`.cu-g-why` in the baseline). The new targeted walk also found that **Shift+Tab** put controls under the sticky site header (also where the bar does not stick: 1280 px and text 200 %/360), and that at text 200 % in a 600 px high window a zoom button stayed two-thirds under the bar, because Chrome leaves a partly visible control alone.
- **Change:**
  1. `gallery.css`: on the page that has the bar only (`:root:has(.cu-g-bar)`), `scroll-padding-bottom: var(--cu-g-bar-room, 0)` and `scroll-padding-top: calc(2 * var(--space-8))`, the value `customer.css` already uses for the chat and the request form (the header's two rows at 32 px).
  2. `useBarSticks.js`, a second effect while the bar sticks: sets `--cu-g-bar-room` on `<html>` to the bar's measured `offsetHeight` (ResizeObserver: messages, wrapping, text size; `0px` from 80rem where the bar is hidden); on `focusin` of a `:focus-visible` control inside the page part with the bar, if it is under the bar it calls `scrollIntoView({ block: 'end' })`, if under the header `{ block: 'start' }`; both keep to the scroll padding. When the bar grows while a control has focus (the limit message after a tick), the same check runs. Mouse/touch focus is not moved. The listener, the observer and the property are removed when the bar stops sticking or the page unmounts.
  - Why `end`/`start` and not `nearest`: measured on the 600 px case, `scrollIntoView({ block: 'nearest' })` left the zoom button where it was (top 367.7 → 367.7, bar at 407) while `block: 'end'` put it at 318.7.
- Unchanged: the sticky/static rule of `useBarSticks`, tab order, sizes, selection, draft, limit, dialog, payment lock/conflict/retry, API calls, labels.

### F-E, home hero dots at large text

- **Cause:** `.f1-hero-dots` is anchored `right` with no width limit. At 32 px text each dot is 2.75rem = 88 px, so the row is 440 px in a 345 px wide hero and runs off the left, where `.f1-hero { overflow: clip }` cuts it: `Ảnh 1` at left −127 px (baseline), `Ảnh 2` at −39 px. The focused pause/play button (`right: 0`, `nowrap`) was at −24 px as well.
- **Change (`catalogue.css`):** the group gets `max-width: calc(100% - 2 * var(--space-4))` (`--space-8` from 48rem) and `justify-content: flex-end`; the dot list wraps (`flex-wrap: wrap; justify-content: flex-end; min-width: 0`), so the dots take a second row from the right. The focused pause/play button gets `max-width: 100%; white-space: normal`, so its label wraps inside the group. The second row would have pushed the focused button over the last line of the hero list (“Chọn ảnh ngay trong tài khoản”, seen in the screenshot of the first after-run), so the hero text keeps one more target height below it **only when the dots wrap**: `padding-bottom: calc(var(--space-8) * 2 + clamp(0rem, (5 * var(--tap-size) + 2 * var(--space-4) - 100%) * 1000, var(--tap-size)))`. In every other configuration the clamp is 0 and the layout is unchanged.
- **For review:** the factor `1000` only turns the sign of the difference into 0 or the full extra row; it is not a spacing value, but AGENTS.md §5 says “no magic numbers”. If the team prefers, the alternative is a container query on the hero, which the codebase does not use yet.
- Unchanged: names `Ảnh 1…5`, `aria-current`, pause/play name and behavior, autoplay policy (focus in the group freezes it), 44 px targets, images, text.

## 4. Verification after the change (brief §D)

“Before” for the matrix is the **committed** red baseline (`pa4-remaining-verification-20261211/shell-matrix`), read, not rerun: its build `index.html` hash `27c038bf…` equals the before build of this turn, and the client source is unchanged since. The targeted script is new, so it was **run** on both builds.

| Check | Before | After |
| --- | --- | --- |
| Shell matrix, unchanged harness, 19 routes × 7 configurations + flow checks | 431/447 (committed) | **437/447**. The 6 F-C/F-E checks now pass: `public / text200-w360` and `/chon-anh/GS-1020` at w360, w768, zoom200, zoom400, text200-w1280. 0 new failures. Still failing: the **10 F-D** native date/time checks (`/yeu-cau` × 7, `/admin/hoi-thoai` w768, `/admin/booking` w768/w1280), unchanged, needing a person |
| Targeted F9/F1, 86 checks (same names) | **55/86** (run) | **86/86** |
| F9 acceptance `unpaid`, `paid-link`, `final-link` | 80/80, 38/38, 40/40 (committed) | **80/80, 38/38, 40/40**, same names; dialog close/focus, choice/save, live payment and draft, receive all pass |
| Chat at 32 px (`customer-po36-ui --scenario text-size`) | 152/152 (`results-after-layout`) | **153/153** (+1 check added to the harness in `8bb3e80`) |
| Request form at 32 px (`customer-final-verification --scenario catalogue-32`) | 78/78 (integration, no Nu) | **79/79** (+ the Nu check) |
| Nu 26.12.9 on newly rendered HTML | — | 35 documents (F9 14, chat 12, request 9), **0 errors, 0 warnings** |

Targeted before → after, per area (details in `targeted-*/results.json`):

- F9 Tab walk: failed at w360, w768, text200-w768, text200-w1280, both zooms and 1280 × 600 (controls entirely or partly under the bar) → pass everywhere.
- F9 Shift+Tab walk: failed in all 9 configurations (under the header; under the bar at 1280 × 600) → pass.
- End of the grid: failed at w360, w768, 1280 × 600 → pass.
- Bar made taller by the limit message: the focused check box hidden at w360, text200-w768, 1280 × 600; the next stops hidden at w360, w768, text200-w768, zoom400, 1280 × 600 → pass. Static bar (text 200 %/360) and hidden bar (1280): no property, pass both times.
- Navigation: `/chat` and `/yeu-cau` after F9 keep `scroll-padding-top` 256 px (32 px text) / 128 px (16 px) and bottom 0, no `--cu-g-bar-room`, before and after. Back to F9 sets it again to the bar's height (after only).
- F1: text200-w360 failed (dots and pause/play outside the window) → pass; the other 7 configurations pass both times. After: no horizontal scroll, targets ≥ 44 px, the focused pause/play over no dot and no hero text.
- Same images before/after: `targeted-before/shots` and `targeted-after/shots` (e.g. `*-f9-w768-*`, `*-f9-text200-w1280-*`, `*-f1-text200-w360-*`); baseline stop shots `016-…-w768.png`, `032-…-text200-w1280.png`, `001-public-text200-w360.png`.

Other checks: Prettier and ESLint on the changed files and the new script; `npm run check` exit 0 after the last file was written; `git diff --check` on the UI diff clean.

## 5. Still red, open or not run

| Item | Status |
| --- | --- |
| F-D native `type=date`/`time` ring (10 matrix checks) | still FAIL in headless Chrome, **needs a person** (checklist E of the 10:26 report); not changed |
| F-B strict `gallery.md:443` | still FAIL 174/175, not rerun |
| Admin F2/F3/F4 (Yến) | open, not touched |
| Earlier full suite 679/680, matrix 431/447 | kept as recorded |
| Real Ctrl + zoom, other browsers, screen reader, touch | not done (headless Chrome only; zoom emulated) |
| Benchmark of the new tree, PA#3/PA#4 contract reruns, Nu on earlier documents | not run |
| CI on the integrated head | none (not pushed) |

## 6. What went wrong and how it was caught

- Trial runs of the new targeted script (scratchpad, not evidence) failed for its own reasons: `localStorage` read on `about:blank`; a hero-text check that used whole `li` boxes (a false overlap at 768 px, seen in the screenshot); a “fully shown” rule from 9 hit-test points that the photo number badge always broke, replaced by geometry; a tick loop that started after the last tile.
- The first UI version used `block: 'nearest'`; the trial still showed the 1280 × 600 zoom buttons under the bar. A probe in the page showed `nearest` does not move them and `end` does; changed.
- The first after-run (kept as `targeted-after-run1`, superseded) showed the F1 change made the focused pause/play cover the last hero line; the hero padding step was added. The same run showed the bar-growth check was wrongly applied at 1280 px where the bar is hidden; the script was corrected and **both** before and after were run again.
- `catalogue-32` was first started without `--fixture-env`; it stopped at its environment check before any page check and was run again with the temporary env file.

## 7. Draft for Hằng to post on #77 (not sent)

> @liberosis121 Cảm ơn Yến đã xử lý nhanh và ghi rõ bằng chứng nha. Hằng đã ghép đúng `b325a1f` vào cây tích hợp local bằng merge commit `365673b` (chưa push). Trên cây này (Windows, Node 22.20.0, PostgreSQL 17.11): file R7 Admin **21/21**, full server `--test-concurrency=1` chạy một lần **680/680**, không fail/cancel/skip/todo. Ba log lock-wait đều có cả PostgreSQL và Node qua hạn trước khi nhả khóa. Kết quả 679/680 cũ vẫn giữ trong hồ sơ, Hằng không coi lần này là chứng minh nguyên nhân lần đó. @NhatVy177 Vy review giúp diff đồng bộ ở `f3c80e8` khi rảnh nhé, cảm ơn Vy.

## 8. Proposed commits (for Hằng to approve; author Truc Hang, no AI co-author)

Run `npm run check` before each.

1. `client/src/components/customer/gallery/useBarSticks.js`, `client/src/components/customer/gallery/gallery.css`: *Keep keyboard focus on the photo choice page clear of the sticky bar and header*
2. `client/src/components/catalogue/catalogue.css`: *Keep the home hero dots and pause button inside the hero at large text*
3. `checks/pa4-r7-sync-customer-focus-20261211/` and `checks/pa4-r7-sync-customer-focus-20261211.md`: *Report the R7 synchronization integration and the customer focus checks*
4. `docs/ai-log/entries/pa4/2026-12-11T13-40-hang-integrate-r7-sync-and-fix-customer-focus.md`: *Record the R7 synchronization integration and customer focus fixes in the AI log*

Staged whitespace check of commit 3: exclude exactly these 36 raw files: `customer-catalogue-32.txt`; `customer-catalogue-32/html/*.html.txt` (9); `customer-chat-text-size/html/*.html.txt` (12); `f9-acceptance-unpaid/rendered/*.html.txt` (8); `f9-acceptance-paid-link/rendered/*.html.txt` (3); `f9-acceptance-final-link/rendered/*.html.txt` (3). Every other text file of the folder has no trailing blank.

**Size:** the folder is 141 MB, of which `targeted-before/shots` 72 MB (100 PNG) and `targeted-after/shots` 53 MB (64 PNG), mostly F1 stops at DPR 2 and 4. `screenshots.sha256` lists all 304 PNG. If you prefer a subset, a reasonable one is the F9 shots of w768, text200-w1280, zoom400 and 1280 × 600 (failing before, the same stops after), the bar-grown and end-of-grid shots, and the F1 text200-w360 shots; the manifest keeps the hash of the rest.

## 9. Decisions for Hằng

1. Approve the commit grouping (and whether to commit all screenshots or a subset).
2. Accept the clamp step in the hero padding, or ask for another form.
3. Whether to post the #77 draft (§7).
4. Push and CI of the integrated head remain a separate decision.

## 10. Review corrections (11 December 2026, 13:46–14:23 +07)

Brief: `docs/brief/entries/pa4/2026-12-11T13-43-hang-review-customer-focus-fix.md`, committed in `56d122e2caf4b8f0fa2a2a4a579bf466480121de` (HEAD at the start; the merge `365673b` below it is unchanged, no new merge). Evidence: [`pa4-r7-sync-customer-focus-20261211/review-20261211-1343/`](pa4-r7-sync-customer-focus-20261211/review-20261211-1343/README.md). §1–§9 above are the record of the first turn and are not rewritten; where this section differs, this section is current. Nothing staged, committed or pushed; no GitHub call in this turn.

### 10.1 What the review pointed out

1. **F9, static review by Codex:** `useBarSticks` starts with `sticks === true` and `fits()` returns `null` when the bar is hidden (`offsetHeight` 0 from 80rem), so `sticks` stays `true`; the focus handler only required `bar` and `sticks`, and compared the control with `bar.getBoundingClientRect().top`, which is 0 for a hidden bar. A visible control could then be scrolled with `scrollIntoView({ block: 'end' })`. Codex had not run a browser. The earlier 86/86 only showed that stops end visible and the property is unset or `0px`, not that nothing scrolls needlessly.
2. **F1:** the hero padding `clamp(0rem, (… - 100%) * 1000, var(--tap-size))` used the factor 1000; Hằng has not approved an exception to AGENTS.md “no magic numbers”.

### 10.2 F9: the trigger, reproduced

A new probe (`focus-guard.browser.mjs`, README of the folder) ran first on the handed-over build (review-before, `index.html` `53c405e5…`) and on the original build without any fix (`27c038bf…`). It spies on `Element.prototype.scrollIntoView` to tell the page's scrolls from the browser's.

- **Reproduced.** At 1280 px (bar `display: none`, `offsetHeight` 0, box top 0, `sticks` still true) the handler called `scrollIntoView({ block: 'end' })` on stops already in full view: Tab to a zoom button at 461 px moved the page from `scrollY` 119 to 0 (the button to 580 px) after resizing 768 → 1280; at 1280 × 600 Tab moved 0 → 24 and Shift+Tab 24 → 0, and even the scripted `focus({ preventScroll: true })` of the probe's set-up was followed by a scroll to the end. The same call also defeated the header case there: a check box under the header was aligned to the bottom instead.
- **A second needless scroll, found by the same probe, not by the handler:** at 768 px with 32 px text, Tab to a zoom button in full view (350–438 px; header 129, bar top 659) scrolled the page by 66 px with no `scrollIntoView` call. With the original build it did not move. Isolated in the page: with `scroll-padding-top` 256 px (the first fix's `calc(2 * var(--space-8))`) Chrome scrolls; with 0, 129 or 140 px it does not; with 200 px it scrolls 10 px. So the constant top padding taller than the real header (129 px there) made Chrome scroll controls in full view.

### 10.3 F9 correction (`useBarSticks.js`, `gallery.css`)

- The effect now runs while the bar element exists (not only while `sticks`). The bar is avoided only when it **really shows** (`offsetHeight > 0`) and the control **overlaps its real box** (`box.bottom > cover.top && box.top < cover.bottom`); `sticks === true` alone no longer counts. The header case is checked independently (`box.top < header bottom`, sticky/fixed header only), also where the bar is static or hidden. A control in full view is not scrolled; mouse/touch focus (not `:focus-visible`) is not scrolled.
- `scroll-padding-top` is the **measured** header: `--cu-g-header-room` = the sticky header's bottom (65 px at 16 px text, 129 px at 32 px/768, 209 px at 32 px/360). `--cu-g-bar-room` is set only while the bar sticks and shows, and removed (not `0px`) when it is static or hidden. Both are measured on resize of the bar or the header (ResizeObserver) and of the window, and removed with the listener and the observer when the page goes.
- Unchanged: the sticky/static rule, the growth reveal after the limit message, sizes, tab order, selection, payment, API, labels. No shared hook, header or other page changed.

### 10.4 F1 correction (`catalogue.css`): layout instead of the factor

Below 48rem the hero is a grid with two rows (`grid-template-rows: 1fr auto`): the text, centred in the first, and the dots **in the flow** in the second (`justify-self: end`, margin `0 var(--space-4) var(--space-6)`). The text keeps `calc(var(--tap-size) + var(--space-2))` below it for the focused pause/play button; the dots row adds its own height and inset. With one row of dots that is `space-6 + tap + space-2 + tap` = the earlier `2 × space-8` (2 + 2.75 + 0.5 + 2.75 = 8rem), so nothing moves; with two rows the hero grows by one row. From 48rem the dots are absolute again exactly as before (`right: var(--space-8)`, `bottom: calc(var(--space-8) * 2)`), the second row is empty. The `clamp(… * 1000 …)` is gone; no new number. The dot list still wraps from the right, the focused label still wraps; names, `aria-current`, pause/play and autoplay unchanged.

Geometry from the probe (`f1-geometry-compare.txt`, document coordinates): in w360, w768, w1280, text200-w768, text200-w1280 and both zoom emulations the hero, the text block, the last text line, the five dots and the focused pause/play are **identical** to the original build; only the box of `.f1-hero-content` is shorter by the padding that moved into the grid row (by design). At text200-w360 the text does not move (last line ends at 2426 px), the dots take two rows inside the window (left 49–313 px), the hero grows from 2686 to 2774 px, the focused button (32–313 px) covers no text and no dot.

### 10.5 Checks before → after

| Check | Before | After (review-after `9caa51bd…`) |
| --- | --- | --- |
| New guard probe, 65 checks (same names in all three) | original **42/65**; handed-over build **51/65** | **65/65** |
| Targeted, unchanged script, 86 checks | 55/86 original; 86/86 handed-over | **86/86**, same names |
| Matrix, unchanged harness, 447 checks | 431/447 committed red; 437/447 handed-over | **437/447**: the same 10 F-D native date/time failures, needing a person |
| F9 acceptance unpaid / paid-link / final-link | 80/80, 38/38, 40/40 | **80/80, 38/38, 40/40**, same names |
| Chat 32 px (`text-size`) / request 32 px (`catalogue-32`) | 153/153 / 79/79 | **153/153 / 79/79**, same names |
| Nu on newly rendered HTML | — | 35 documents, 0 errors, 0 warnings |

The 14 failures of the handed-over build: 6 needless scrolls of stops in full view (4 by the handler with the hidden bar: Tab and Shift+Tab at 1280 × 600 and after the resize to 1280; 2 by Chrome under the 256 px top padding: Tab at 768 px with 32 px text, alone and after the resize), 2 header cases broken by the bar alignment at 1280, and 6 property checks that fail because `--cu-g-header-room` did not exist yet or `--cu-g-bar-room` was `0px` instead of unset (new checks for the new rule, not a defect of that build by its own rule). The 42/65 of the original build: no padding or handler at all (under bar and under header fail everywhere; F1 text200-w360 out of the window).

After the correction (guard-after): stops in full view do not move in any state or transition and the page makes no `scrollIntoView` call for them; a zoom button 8 px into the bar ends with its bottom at the bar's top (803 → 759 px at 768/16, 651 → 571 at 768/32), a check box under the header ends at the header's bottom (49 → 65, 89 → 129, 169 → 209); the mouse click does not scroll; `/chat` after F9 has neither property and keeps its own `scroll-padding-top`.

Other checks: Prettier and ESLint on the changed files and the new script; `git diff --check` on the UI diff clean; `npm run check` exit 0 after the last file; `client/dist/` 99 files and the 3669 earlier `checks/` files identical per-file SHA-256 to the start of the first turn; the 304 PNG of the first turn still match its `screenshots.sha256`. Not run, as the brief allows: the full server (no server change), PA#3/PA#4 contracts, strict (`gallery.md:443` still FAIL).

### 10.6 Still red or open

F-D (10 native date/time checks, needs a person), F-B binary `gallery.md:443`, Admin F2/F3/F4 (Yến), real zoom, other browsers, screen reader, touch: as in §5. Nothing new is red.

### 10.7 Commit groups (replace §8; author Truc Hang, no AI co-author; `npm run check` before each)

1. `client/src/components/customer/gallery/useBarSticks.js`, `client/src/components/customer/gallery/gallery.css`: *Keep keyboard focus on the photo choice page clear of the sticky bar and header*
2. `client/src/components/catalogue/catalogue.css`: *Keep the home hero dots and pause button inside the hero at large text*
3. `checks/pa4-r7-sync-customer-focus-20261211/` (both turns, see the subset below) and `checks/pa4-r7-sync-customer-focus-20261211.md`: *Report the R7 synchronization integration and the customer focus checks*
4. `docs/ai-log/entries/pa4/2026-12-11T13-40-hang-integrate-r7-sync-and-fix-customer-focus.md`: *Record the R7 synchronization integration and customer focus fixes in the AI log*

**Screenshots.** All PNG: 520 files, 209.3 MB (first turn 304, this turn 216); every other file of the folder 3.2 MB. A subset proposal is in `review-20261211-1343/png-subset-proposal.txt`: **160 PNG, 41.1 MB**, paths relative to `checks/pa4-r7-sync-customer-focus-20261211/`:

- F-C before (handed-over evidence): `targeted-before/shots/` 007–012 (w768), 029–034 (text200-w1280), 041–046 (zoom400), 047–052 (1280 × 600); after the first fix: `targeted-after/shots/` 003–004, 009–010, 013–016; after this correction: `review-20261211-1343/targeted-after/shots/` for the same configurations (end-of-grid, bar-grown);
- F-E: `targeted-before/shots/071-f1-text200-w360-play.png`, `072-…-nh-1.png`; `targeted-after/shots/035-…`, `036-…`; the same two in `review-20261211-1343/targeted-after/shots/`;
- guard: all 12 PNG of `review-20261211-1343/guard-original|guard-before|guard-after/shots/`;
- remaining red F-D: `review-20261211-1343/shell-matrix-after/stop-shots/` (all);
- acceptance and regressions: every PNG under `review-20261211-1343/f9-acceptance-*`, `customer-chat-text-size`, `customer-catalogue-32`.

The committed red baseline stop shots cited in §4 (`pa4-remaining-verification-20261211/shell-matrix/stop-shots/001…`, `016…`, `032…`) are already in git. If the subset is chosen, every PNG this report names by path is in it; the two `screenshots.sha256` keep the hashes of the others, which do not replace the images.

**Staged whitespace check of commit 3:** exclude exactly the 36 raw files of the first turn listed in §8 and these 36 of this turn:

- `checks/pa4-r7-sync-customer-focus-20261211/review-20261211-1343/customer-catalogue-32.txt`
- `checks/pa4-r7-sync-customer-focus-20261211/review-20261211-1343/customer-catalogue-32/html/cat32-blocked-text-32-1280.html.txt`
- `checks/pa4-r7-sync-customer-focus-20261211/review-20261211-1343/customer-catalogue-32/html/cat32-blocked-text-32-360.html.txt`
- `checks/pa4-r7-sync-customer-focus-20261211/review-20261211-1343/customer-catalogue-32/html/cat32-blocked-text-32-768.html.txt`
- `checks/pa4-r7-sync-customer-focus-20261211/review-20261211-1343/customer-catalogue-32/html/cat32-dropped-text-32-1280.html.txt`
- `checks/pa4-r7-sync-customer-focus-20261211/review-20261211-1343/customer-catalogue-32/html/cat32-dropped-text-32-360.html.txt`
- `checks/pa4-r7-sync-customer-focus-20261211/review-20261211-1343/customer-catalogue-32/html/cat32-dropped-text-32-768.html.txt`
- `checks/pa4-r7-sync-customer-focus-20261211/review-20261211-1343/customer-catalogue-32/html/cat32-restored-text-32-1280.html.txt`
- `checks/pa4-r7-sync-customer-focus-20261211/review-20261211-1343/customer-catalogue-32/html/cat32-restored-text-32-360.html.txt`
- `checks/pa4-r7-sync-customer-focus-20261211/review-20261211-1343/customer-catalogue-32/html/cat32-restored-text-32-768.html.txt`
- `checks/pa4-r7-sync-customer-focus-20261211/review-20261211-1343/customer-chat-text-size/html/accepted-1280.html.txt`
- `checks/pa4-r7-sync-customer-focus-20261211/review-20261211-1343/customer-chat-text-size/html/accepted-360.html.txt`
- `checks/pa4-r7-sync-customer-focus-20261211/review-20261211-1343/customer-chat-text-size/html/accepted-768.html.txt`
- `checks/pa4-r7-sync-customer-focus-20261211/review-20261211-1343/customer-chat-text-size/html/booked-1280.html.txt`
- `checks/pa4-r7-sync-customer-focus-20261211/review-20261211-1343/customer-chat-text-size/html/booked-360.html.txt`
- `checks/pa4-r7-sync-customer-focus-20261211/review-20261211-1343/customer-chat-text-size/html/booked-768.html.txt`
- `checks/pa4-r7-sync-customer-focus-20261211/review-20261211-1343/customer-chat-text-size/html/invalidated-1280.html.txt`
- `checks/pa4-r7-sync-customer-focus-20261211/review-20261211-1343/customer-chat-text-size/html/invalidated-360.html.txt`
- `checks/pa4-r7-sync-customer-focus-20261211/review-20261211-1343/customer-chat-text-size/html/invalidated-768.html.txt`
- `checks/pa4-r7-sync-customer-focus-20261211/review-20261211-1343/customer-chat-text-size/html/pending-1280.html.txt`
- `checks/pa4-r7-sync-customer-focus-20261211/review-20261211-1343/customer-chat-text-size/html/pending-360.html.txt`
- `checks/pa4-r7-sync-customer-focus-20261211/review-20261211-1343/customer-chat-text-size/html/pending-768.html.txt`
- `checks/pa4-r7-sync-customer-focus-20261211/review-20261211-1343/f9-acceptance-final-link/rendered/k12-done-1280.html.txt`
- `checks/pa4-r7-sync-customer-focus-20261211/review-20261211-1343/f9-acceptance-final-link/rendered/k12-link-1280.html.txt`
- `checks/pa4-r7-sync-customer-focus-20261211/review-20261211-1343/f9-acceptance-final-link/rendered/k12-link-360.html.txt`
- `checks/pa4-r7-sync-customer-focus-20261211/review-20261211-1343/f9-acceptance-paid-link/rendered/k12-done-1280.html.txt`
- `checks/pa4-r7-sync-customer-focus-20261211/review-20261211-1343/f9-acceptance-paid-link/rendered/k12-link-1280.html.txt`
- `checks/pa4-r7-sync-customer-focus-20261211/review-20261211-1343/f9-acceptance-paid-link/rendered/k12-link-360.html.txt`
- `checks/pa4-r7-sync-customer-focus-20261211/review-20261211-1343/f9-acceptance-unpaid/rendered/k11-dialog-1280.html.txt`
- `checks/pa4-r7-sync-customer-focus-20261211/review-20261211-1343/f9-acceptance-unpaid/rendered/k11-grid-1280.html.txt`
- `checks/pa4-r7-sync-customer-focus-20261211/review-20261211-1343/f9-acceptance-unpaid/rendered/k11-grid-360.html.txt`
- `checks/pa4-r7-sync-customer-focus-20261211/review-20261211-1343/f9-acceptance-unpaid/rendered/k11-stack-360.html.txt`
- `checks/pa4-r7-sync-customer-focus-20261211/review-20261211-1343/f9-acceptance-unpaid/rendered/k12-error-360.html.txt`
- `checks/pa4-r7-sync-customer-focus-20261211/review-20261211-1343/f9-acceptance-unpaid/rendered/k12-paid-no-link-1280.html.txt`
- `checks/pa4-r7-sync-customer-focus-20261211/review-20261211-1343/f9-acceptance-unpaid/rendered/k12-unpaid-1280.html.txt`
- `checks/pa4-r7-sync-customer-focus-20261211/review-20261211-1343/f9-acceptance-unpaid/rendered/k12-unpaid-360.html.txt`

Every other text file of both folders has no trailing blank.

### 10.8 Decisions for Hằng

1. Approve the corrected source (§10.3, §10.4) and the commit groups.
2. All screenshots, or the 160-file subset (then the other PNG stay local, with their hashes in the two manifests).
3. §9 items 3 and 4 (the #77 draft, push and CI) are unchanged; §9 item 2 (the clamp) is superseded by §10.4.
