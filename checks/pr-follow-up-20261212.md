# Follow-up of PRs #77, #91, #93 and #84, and the binary checker decision (12 December 2026)

Brief: `docs/brief/entries/pa4/2026-12-12T10-19-hang-follow-up-pr77-pr91-pr93-pr84.md`, committed in `8c1c1c972e4f8a579144f946d4546c1afed2556b`. Work by Claude Code (Claude Opus 5.5) for Hằng, from 10:26 to 10:48 +07. Evidence: [`pr-follow-up-20261212/`](pr-follow-up-20261212/). Everything posted is quoted byte for byte in `pr-follow-up-20261212/posted/`.

## 1. State

| | Start (10:26) | End |
| --- | --- | --- |
| Branch, HEAD | `hang/pa4-staff-gallery-api`, `8c1c1c9`, ahead of `origin` by 5 (published #84 is `1a01e62`) | unchanged |
| Tracked tree, index | clean | unchanged; new untracked files: this report, `pr-follow-up-20261212/` and the AI-LOG entry |
| Untracked | 459: `client/dist/` (99) and 360 PNG under `checks/pa4-r7-sync-customer-focus-20261211/` | the same 459 files have the same SHA-256 (§7) |

Nothing was staged, committed or pushed. No source, test, contract, seed, checker, runner or workflow file was changed. No PR was approved, marked "request changes", merged, retargeted, edited, made Ready or had a thread resolved. Nothing was posted to #92.

## 2. Summary per PR

| PR | Actual request to Hằng | Head / base (checked before posting) | Findings | Ran here vs read | Posted |
| --- | --- | --- | --- | --- | --- |
| #77 (Yến, Draft) | Yến's comment 7609312726 asked Hằng to merge `b325a1f` into her integration tree and rerun the full suite. Vy's 7626378208 confirmed `b325a1f` is in `1a01e62`; it reports, asks nothing of Hằng. No review request. | `b325a1f` / `main` `4239197` | none | Ancestry checked here. 680/680 is the earlier local run (Claude, 11/12, report `pa4-r7-sync-customer-focus-20261211.md` §2), and CI 48737320667 was read. Nothing rerun. | Reply to Yến and Vy: [issuecomment-7643612112](https://github.com/NhatVy177/grad-studio/pull/77#issuecomment-7643612112). Reason: Yến's request had no answer on #77. The earlier draft (R7 report, line 102) had never been posted and was out of date. |
| #91 (Vy) | Review requested (Hằng in `reviewRequests`); 7626766461 and 7626930648 ask for a re-review of the head. | `66302b9` / `1a01e62` | none new; all four earlier points fixed | Diff, evidence and CI log read here. Vy's local 699/699, 41/41, 224/224 not rerun. | Review COMMENT: [pullrequestreview-6310332416](https://github.com/NhatVy177/grad-studio/pull/91#pullrequestreview-6310332416) |
| #93 (Vy) | Review requested; the description asks Hằng to review the header and the API permissions/persistence. | `953a3c2` / `1a01e62` | 1 medium, 1 low (§4) | Diff and CI log read here. Both findings reproduced here on a build with the PA#3 mock and headless Chrome, with a base control. Vy's 685/685, 5/5, 48/48 and Nu not rerun. | Review COMMENT with 2 inline comments: [pullrequestreview-6310333105](https://github.com/NhatVy177/grad-studio/pull/93#pullrequestreview-6310333105), [r4896657312](https://github.com/NhatVy177/grad-studio/pull/93#discussion_r4896657312), [r4896657316](https://github.com/NhatVy177/grad-studio/pull/93#discussion_r4896657316) |
| #84 (Hằng, Draft) | Vy's 7626378887: a COMMENT on `1a01e62`, no new blocker, keeps Draft. Vy's 7628079191: notice of the `.ics` export scope (no review, no approval). | `1a01e62` / `main` `1ace55b` | n/a (own PR, not reviewed) | Binary sources searched (§5) | Reply confirming Draft, the manual checks still open and the binary search result: [issuecomment-7643618097](https://github.com/NhatVy177/grad-studio/pull/84#issuecomment-7643618097). The `.ics` notice was not answered; a question for Hằng is drafted in §6. |

Every post was read back through the API afterwards: author `TrucHang676`; reviews `COMMENTED` on the stated commit; body identical to the file in `posted/`. The two inline comments are on `953a3c2` RIGHT side, lines 31–36 and 96–100. After posting, all four PRs still have the same head and Draft state, and no review decision.

## 3. #91: re-review

- Delta `ff3bdf2..66302b9`: Vy's commits are `367464bb` (contract), `bd0f48d2` (merge), `802fbdac` (red browser test), `82eaf46b` (source), `f27dcff6` and `66302b99` (evidence). The other changes come from the base `1a01e62`.
- Merge `bd0f48d2`: parents `367464bb` and `1a01e62`. `git merge-tree --write-tree 367464bb 1a01e628` gives `e3f87e7`, the same tree as the commit. `1a01e62` and `ff3bdf2` are both ancestors of the head. So push CI on `66302b9` ran the tree combined with #84, which settles the earlier finding 1.
- Contract `367464bb`: lines 5 and 18 of `docs/api/reviews.md` corrected and one `## Changes` line added, before the source. Examples are unchanged.
- Cancelled booking: the red result at `802fbdac` fails the 360 check, and its HTML still contains "Bạn có thể đánh giá sau khi booking Hoàn thành.". At `66302b99` the green result is 41/41 with no failures, and the HTML has no `booking-review-*` element. The assertion is `!document.querySelector('.booking-review-card')`, also after reload. The red and green `cancelled-360.png` look identical because they capture only the top of the page; the DOM assertion and the `html.txt` are the evidence. The review says so.
- Scope: `git diff 1a01e62 66302b99 -- client/src/pages/customer/BookingDetailPage.jsx` is exactly 2 added lines (the import and `{b.status !== 'Đã hủy' && <BookingReview …/>}`). This is the scope Hằng accepted. The review says the acceptance covers only this card, not any other customer-screen change (such as the `.ics` export).
- No change from `ff3bdf2` to the head in `server/src`, `server/db`, `server/test` (apart from `S4-rubric-gaps.test.js`, which comes from the base via #89), the review client files, or the public pages. The earlier review's API conclusions therefore stand. `docs/requires/contract-check.mjs` has blob `803f58a` on `main`, `1a01e62`, `66302b9` and `953a3c2`. The workflow blob `6ed8384` is the same on `1a01e62`, `66302b9` and `953a3c2`. `checks/binary-contract-ci-20261211/` is still in the tree but is labelled an archived experiment at `29d84483`; the adapter script is gone.
- CI 48822202596 (push, `66302b9`), log read: gates success (Prettier, runner 7/7, PA3 162/162, mock 224/224, build); server `# tests 699 # pass 699 # fail 0`; PA#4 `14/15 files passed`, one `FAIL gallery.md:443`. The per-file lines add up to 195/196 examples, reviews 21/21.

## 4. #93: new review

Read: the whole diff of source, contract and tests (`docs/api/notifications-customer.md`, README rows, migration 013, route/controller/service/repository, `customer-notifications.test.js`, API client, context, `CustomerNotifications.jsx`, `CustomerAccountMenu.jsx`, CSS, `PublicHeader.jsx`, `PublicLayout.jsx`); the evidence README and the counts in each `results.json`; the CI logs.

Passed on reading:

- `requireAuth` + `requireRole('customer')` run before validation. The tests cover 401/403 for null, Thảo, Mai and superadmin on all three endpoints.
- `lockVisible` filters on owner, non-cancelled booking and non-replaced reminder, `FOR UPDATE OF b, r` in a fixed order. Any missing ID gives 404 before the insert, so there is no partial write. `ON CONFLICT DO NOTHING` keeps the first read time. SQL is parameterised. The listing does not write.
- `^rem-\d+$` matches server-generated IDs (`'rem-' || nextval('reminder_number_seq')`, `reminder-schedule.js:106`).
- Migration 012 (#91) and 013 create independent tables. `applyMigrations` (`server/src/db.js:46–69`) applies every file not yet in `schema_migrations`, in name order, so either merge order works. This was read in the code; the two PRs were not run together.
- Commit order: contract `339bee9d`, red test `6daa6a80`, fixture `4b95fadb` (with the corrected red replay), API `e4d80bb4`, red focus test `29b90182`, contract example `74d0a326`, UI `0104dddd`. `git diff e4d80bb4 953a3c25 -- server` is empty.
- Browser evidence counts: red 0/1, focus-red 5/6, intermediate runs kept, first-green 36/36, green-46 46/46, green 48/48.
- `useBarSticks.js` reads `document.querySelector('header').offsetHeight` and observes it with ResizeObserver. The new panels are `position: fixed` (narrow) or `absolute` (≥ 48rem), so they do not add to the header height. `/chon-anh` mounts only after RequireRole leaves `checking`, so it never holds a header that the remount (finding 1) replaces. The F9 focus regression was **not** rerun on this head (it needs the DB).

Findings (inline on the PR):

1. **Medium:** `CustomerNotificationsBoundary` (`CustomerNotificationsContext.jsx:30–36`) returns `children` while auth is `checking` and `<Provider key={user.id}>` once signed in. The element type at that position changes, so React remounts the whole `.pub` subtree: header, `main`, page and footer. The same happens on sign-in, sign-out and account change. Reproduced with `remount-probe.mjs`: build of each commit, PA#3 mock on 3001, `vite preview` on 5193, headless Chrome 1280×900, token `token-u-linh`, page opened directly.

   | Commit | Page | Session | `<header>`/`<main>` inserted | `GET /api/catalogue/packages/pkg-ky-yeu` |
   | --- | --- | --- | --- | --- |
   | `1a01e628` | `/goi/pkg-ky-yeu` | none | 1 / 1 | 1 |
   | `1a01e628` | `/goi/pkg-ky-yeu` | Linh | 1 / 1 | 1 |
   | `953a3c25` | `/goi/pkg-ky-yeu` | none | 1 / 1 | 1 |
   | `953a3c25` | `/goi/pkg-ky-yeu` | Linh | **2 / 2** | **2** |
   | `953a3c25` | `/` | Linh | **2 / 2** | n/a |

   The mock's own request log (`mock-requests-953a3c25.txt`) agrees: three package requests in total, one signed out and two signed in. This breaks AGENTS.md §5 ("One request per thing loaded"), and K1–K3 are rebuilt for every signed-in customer on load.
2. **Low:** the Escape branch of `close` (`PublicHeader.jsx:96–100`) always focuses the trigger, and the popover stays open after focus leaves it. Reproduced with `escape-probe.mjs` at 1280 px, as Linh: focus the account trigger, Enter, then Tab ×3 reaches "Xem gói chụp" in `main` with the menu still open; Escape closes it and moves focus to "Tài khoản Nguyễn Thùy Linh" in the header. The narrow overlay (`position: fixed`) is described from the CSS only.

CI 48831083026 (push, `953a3c2`), log read: gates success (Prettier, runner 7/7, PA3 162/162, mock 224/224, build); server `# tests 685 # pass 685 # fail 0`; PA#4 `14/15 files passed`, one `FAIL gallery.md:443`. The per-file lines add up to 179/180 examples: 175 from the base plus 5 in the new file. There is no merge-result CI (`pull_request` targets `main` only).

Limits of the probes: the PA#3 mock has no customer-notification endpoint (it answers 404), so the bell list itself was not exercised. The probes show the remount and the focus move, not the bell's behaviour against Express.

## 5. Binary `gallery.md:443`: decision status

**No decision found.** Searched: every issue comment, review and inline comment of #77, #84, #91 and #93 (including #80, which #84 replaces); the repository's issues; commit messages on all remote branches since 11 December; `docs/requires/contract-check.mjs` and the CI workflow on `main` and the three heads.

| When | Who | What | Kind |
| --- | --- | --- | --- |
| 2026-12-09 17:43Z | Vy | [#84 comment 7560368240](https://github.com/NhatVy177/grad-studio/pull/84#issuecomment-7560368240): proposes a merge exception for this one binary case, if the related HTTP tests and all other checks pass; "not the course's confirmation or a decision to drop the gate" | internal proposal, never confirmed |
| 2026-12-11 08:34Z | Vy | [#91 comment 7614769539](https://github.com/NhatVy177/grad-studio/pull/91#issuecomment-7614769539): Vy owns resolving the checker case; Hằng is not asked to fix it or decide an exception | ownership statement |
| 2026-12-11 08:54–09:00Z | Vy | adapter `641fe93d`/`29d84483` makes PA#4 196/196, CI 48748967463 green | team adapter, not a course release |
| 2026-12-11 09:27Z | Vy | [#91 comment 7616022841](https://github.com/NhatVy177/grad-studio/pull/91#issuecomment-7616022841): withdraws 196/196 as merge evidence; `e90ef2b8` restores the original checker | withdrawn |
| 2026-12-11 16:18Z | Vy | [#91 comment 7626930648](https://github.com/NhatVy177/grad-studio/pull/91#issuecomment-7626930648): "không có thay đổi checker hoặc ngoại lệ mới" | status: still open |

The course checker is unchanged (blob `803f58a` everywhere). There is no approved exception and no course clarification on record. The draft question to the course in `pa4-binary-checker-decision-20261211.md` §"Draft to the course" is marked not sent, and no thread says it was sent. Every required backend CI stays FAILURE on that one example: `1a01e62`, `66302b9` and `953a3c2`.

## 6. Hằng's part: what is done and what it depends on

Implemented on `1a01e62` (Vy's 7626378887 found no new blocker): the customer and staff APIs, the gallery/staff expiry, F9, O1 and the catalogue refresh, the customer F1–F5 fixes, the CSS form and hero at large text, and the F9/F1 focus fixes (`d6aca81`, `87bc361`). CI on that head: server 680/680, gates green, but the required backend job is FAILURE at the PA#4 binary example. This is not full CI acceptance.

What the binary case blocks:

- Full strict PA#4 and the required backend CI are red on the checked heads `1a01e62`, `66302b9` and `953a3c2`. Vy owns investigating this case (7614769539). Resolution or an explicitly authorised handling decision is still needed; ownership does not prevent Hằng from participating in the team's decision, and a proposal alone does not satisfy the green-CI rule.
- Merging #84, and with it the PRs stacked on it (#91, #93), under AGENTS.md §7 ("CI must be green").

What does not depend on the binary case (still open, can be done now):

1. **F-D, 10 native date/time focus checks** (matrix 437/447): 7 are Hằng's (`/yeu-cau` Ngày, Giờ bắt đầu, several configurations) and 3 are Yến's (`/admin/hoi-thoai` w768, `/admin/booking` w768/w1280). They need a person in headed Chrome, Edge and Firefox (checklist E of `pa4-remaining-verification-20261211.md` §8). Fix only if a person confirms the problem.
2. **Manual accessibility**: screen reader, Accessibility pane, contrast/focus ring, real zoom, other browsers, touch. Headless and AX results do not replace these.
3. **Sandbox payments on the final tree**, with SHA, `pay-N`, and the statuses on return, after refresh and after restart (packet §6). Vy's report that ZaloPay QR and VNPay card work has no IDs. VNPay QR is not reported. The offline walk-through is not sandbox evidence.
4. Reviews for Vy: #93 finding 1 (Vy to fix), then a re-review. #91 has no open point apart from the binary case.
5. The `.ics` ownership question below.

Draft question for Hằng (not posted; Hằng decides whether and what to send):

> @NhatVy177 Cảm ơn Vy đã báo trước phạm vi `.ics` nha. Nhánh `vy/booking-calendar-export` thêm `BookingCalendarExport` ngay dưới `Milestones` trong khung "Lịch đã thống nhất" của `BookingDetailPage.jsx` (màn K8 của Hằng). Hằng muốn chốt trước: [Hằng đồng ý phạm vi này với điều kiện … / Hằng muốn tự gắn thẻ vào K8 sau khi API `calendar.md` của Vy được review]. Khi Vy mở PR, Vy ghi giúp file này vào phạm vi và gửi Hằng review phần K8 nhé. Cảm ơn Vy!

Facts behind it: the branch is at `af941c69` from `1a01e62`. It adds `docs/api/calendar.md`, the server resource, a test, the client API and component, and 2 lines in `BookingDetailPage.jsx` (import, and the card after `<Milestones>`). No PR is open. This was read only; no review was done.

## 7. Checks run in this turn (by Claude)

- `git merge-base --is-ancestor`: `b325a1f`, `f3c80e8` and `365673b` are in `1a01e62`; `1a01e62` and `ff3bdf2` are in `66302b9`; `1a01e62` is in `953a3c2`.
- `git merge-tree --write-tree 367464bb 1a01e628` equals the tree of `bd0f48d2`.
- `git show 1a01e62:…/server-full.tap`: `# tests 680 # pass 680 # fail 0`.
- CI logs downloaded with `gh api …/actions/jobs/<id>/logs`, ANSI stripped, summary lines grepped and per-file counts added up by hand: jobs 150113801681/150113800985 (#91), 150145402964/150145403547 (#93), and 149820816963 (backend of 48737320667, #84).
- Two builds (`git archive` of `client` and `mock` at `953a3c25` and `1a01e628` into the scratchpad, `vite build`, `vite preview`), the PA#3 mock, headless Chrome through CDP: `remount-probe.mjs` (both commits) and `escape-probe.mjs` (`953a3c25`). After the ESLint fixes the committed scripts were run again: the output JSON was identical to the first run.
- Prettier `--check` and ESLint on the new `.mjs`/`.json` files: clean. `npm run check`: exit 0 (after the last file). `git diff --no-index --check` on the 15 new files: no output. Markdown is in `.prettierignore`, so `npm run check` does not cover it; a one-off `prettier --ignore-path= --check` flags only the table padding of this report and a blank line after a list in three `posted/` texts, which stay byte-identical to what was posted.
- SHA-256 of the 459 untracked files at the end, compared with the start: identical.

Not run: the server suite, the contract runner, the F9 focus regression and the bell against Express. Docker Desktop was not running (`127.0.0.1:55437` closed), and it was not started, as the brief says. No SMTP, gateway or author database was used.

## 8. Went wrong and was corrected

- `jq` is not installed. Node scripts were used to read the API JSON.
- `gh api …/logs` refused output with escape sequences, and the first saves were empty. They were downloaded again with `--allow-escape-sequences` and ANSI stripped.
- The first start-of-turn hash split used the pattern `' client/dist/'`. Windows `sha256sum` writes `*client/dist`, so the subtotal was the empty hash. Caught by the `e3b0c442…` value and recomputed.
- `cmd //c mklink /J` from Git Bash failed ("Invalid switch"). The scratchpad junctions to `client/node_modules` were made with PowerShell `New-Item -ItemType Junction`. They were removed with `rmdir` at the end; `client/node_modules` still lists 25 entries.
- The first remount probe read the package id from a field the catalogue does not have, so it requested `/packages/undefined`. Corrected to `packages[0].packageId` and run again. Only the corrected run is evidence. The faulty run showed the same 2-versus-1 pattern.
- `git rev-parse origin/main:.github/…` was mangled by Git Bash path conversion. Rerun with `MSYS_NO_PATHCONV=1`.
- The copied probe scripts failed ESLint (Node globals, an empty `catch`, `console.log`). Fixed with the repository's `/* global … */` header, a comment in the `catch` and `console.info`, then run again (§7).
