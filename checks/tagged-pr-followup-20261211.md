# Follow-up of tagged PR comments and review requests (11 December 2026)

Brief: `docs/brief/entries/pa4/2026-12-11T09-08-hang-follow-up-tagged-pr-comments.md`, committed in `2660b7649e5831869ceeff5b96bb11700a5c890b`. Work by Claude Code (Claude Opus 5.5) for Hằng, sequential, in the main workspace. Nothing was staged, committed, pushed, approved or merged. No source of Vy or Yến was changed.

## Starting state

| | Value |
| --- | --- |
| Branch / HEAD | `hang/pa4-staff-gallery-api` at `2660b76`; 12 local commits after published `7d945ff`, not pushed |
| Working copy | two files modified from the earlier #90 turn (`checks/pr90-backend-docs-review-20261211.md`, `docs/ai-log/entries/pa4/2026-12-11T00-09-hang-review-backend-docs-pr90.md`), not touched in this turn; `client/dist/` untracked |
| `client/dist/` | 99 files; `sha256sum` of every file, sorted by path, taken at the start and the end of the turn and compared line by line |
| Target objects | fetched by SHA with `git fetch origin <sha>`; no checkout, worktree, reset, stash or local merge. Trial merges with `git merge-tree --write-tree` (and two dangling `commit-tree` objects to chain them; no ref was created) |
| GitHub, read at the start | #77 OPEN Draft `c0ce349`; #84 OPEN Draft `7d945ff`; #86 OPEN Draft `4d2495d`; #89 OPEN `8788605`; #90 OPEN `e63351b`. Same as the brief's snapshot. Remote `main` is now `1ace55b` (#87), not an ancestor of any of these heads |

Intake: issue comments, review summaries and inline threads of #77, #84, #86, #89 and #90 were read in full, with pagination. Every comment or review that tags `@TrucHang676` or asks Hằng for a review or integration was listed. The requests not listed below were already answered earlier (for example Vy's 9 December #84 comments, answered by `7560706120`), or concern work this brief does not assign.

## Requests

| # | Request (URL) | From | SHA reviewed | New or done before | Evidence | Conclusion | Reply |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | [#89 7594891052](https://github.com/NhatVy177/grad-studio/pull/89#issuecomment-7594891052): re-review S4 assertions and report | Vy | `8788605` (base `7d945ff`) | New | Delta `e878b4e..8788605`; merge-tree; TAP; CI `48606815527` | All four inline comments and review points 2–3 resolved; nothing open in test/report scope | [review 6291826058](https://github.com/NhatVy177/grad-studio/pull/89#pullrequestreview-6291826058), 09:18:55 |
| 2 | [#90 7607294090](https://github.com/NhatVy177/grad-studio/pull/90#issuecomment-7607294090): re-review documentation corrections | Vy | `e63351b` (base `7d945ff`) | New | Delta `8bfd59c..e63351b` (4 files); unchanged artifacts; CI `48695719227` | All four earlier points resolved in prose; nothing open | [review 6291827351](https://github.com/NhatVy177/grad-studio/pull/90#pullrequestreview-6291827351), 09:19:03 |
| 3 | [#77 7595012319](https://github.com/NhatVy177/grad-studio/pull/77#issuecomment-7595012319): review the Admin reschedule/cancel expiry fix and integrate into #84 | Yến | `c0ce349` (new part `7063d17..c0ce349`) | New (old part to `7503ebf` already integrated by `4c67cfd`) | Source/test diff, helper, lock order, contract; Yến's AI-LOG; Vy's review `6291724417`; CI `48606320229`; trial merge | No blocking finding. Not integrated; waits for Hằng | [review 6291827711](https://github.com/NhatVy177/grad-studio/pull/77#pullrequestreview-6291827711), 09:19:05 |
| 4 | [#84 7607280799](https://github.com/NhatVy177/grad-studio/pull/84#issuecomment-7607280799): review/merge `c0ce349` into #84 by merge commit, then check the final tree | Vy | as row 3 | New | as row 3; ancestry of gallery/staff expiry and #86 in `7d945ff` | Review done; merge and final checks wait for Hằng | [comment 7607490632](https://github.com/NhatVy177/grad-studio/pull/84#issuecomment-7607490632), 09:19:14 |
| 5 | [#86 7590311612](https://github.com/NhatVy177/grad-studio/pull/86#issuecomment-7590311612): merge `4d2495d` into #84 and check on Express | Yến | `4d2495d` | **Done before** (merge `47d75bc`, 10 December); only the reply was missing | Ancestry of `47d75bc` in `7d945ff`; reports readable on GitHub at `7d945ff` (contents API) | Answered with the existing results; nothing rerun | [comment 7607491095](https://github.com/NhatVy177/grad-studio/pull/86#issuecomment-7607491095), 09:19:15 |

Before posting, no comment or review by `TrucHang676` existed on these PRs after the earlier ones (#89 `6283400182`/`7592179654`, #90 `6284912483`, #84 `7592220155`). Each head was checked again immediately before its post. After posting, each reply was read back through the API: author `TrucHang676`, body equal to the prepared file, reviews in state `COMMENTED` on the reviewed SHA, and exactly one new item per PR. No inline comment was added, no thread resolved, no PR edited.

## PR #89 (Vy, S4 audit)

- `223c52f` has parents `e878b4e` and `7d945ff`. `git merge-tree --write-tree 7d945ff e878b4e` gives `36a0516…`, the merge commit's own tree: a clean merge, nothing edited by hand. No rebase.
- Relative to `7d945ff`, 8 files: `server/test/S4-rubric-gaps.test.js`, README, two TAP files, two briefs, two AI-LOG entries. No source, contract, seed, checker, workflow or dependency change. `server/src/routes` has no diff from `aeffe7c` to `7d945ff`.
- `60f0ef2` adds, without removing any assertion: Tuấn 200 + `image/png` + identical PNG bytes and Thảo 403 `FORBIDDEN` on the GS-1024 preview, with an unchanged snapshot; `UNAUTHENTICATED` on each 401 and `FORBIDDEN` on the providers, ZaloPay and editing-report 403 loops (staff3 included); exact provider IDs `['vnpay', 'zalopay']` and snapshots before/after the GETs. `Array.isArray` is kept.
- `selected-tests-20261211.tap`: `# tests 308`, pass 308, fail/cancelled/skipped/todo 0; the Reproduce list names 20 files. Case count unchanged because assertions went into the seven existing cases; the README does not claim a red-first cycle. Old `selected-tests.tap` blob is `22148e1` at both `e878b4e` and `8788605`.
- Brief/AI-LOG: dated Update lines record Vy's later request to open #89; originals kept.
- CI `48606815527` on `8788605` (read): gates success; Server tests step success, log `# tests 659 / # pass 659 / # fail 0`; PA4 step failure, only `FAIL gallery.md:443`, `PA#4 ALL FILES: 13/14 files passed`.

## PR #90 (Vy, backend documentation)

- One commit `e63351b` after `8bfd59c`, 4 files: `BACKEND.md` (lines 20, 611), `checks/backend-docs-20261210/README.md`, brief, AI-LOG.
- Point 1: lines 20 and 611 now say `gallery.md:443` with a note on older `:442`; historical lines 38 and 629 keep `:442`, as the earlier review allowed. `contract-results.json` contains only `gallery.md:443`; `docs/api/gallery.md` line 443 is the fence and 444 the request.
- Point 2: README now says the `.env.example` copy proves only that the file is readable, npm resolves `server/.env`, and reproduction needs a copy without it. The statement that the recorded run used such a copy is Vy's; the evidence does not let us verify it (noted in the reply, not requested as a change).
- Point 3: README documents the suffix-only guard and the host risk. Accepted as resolved without code.
- Point 4: the evidence table says `root-tests.tap` holds spec-reporter text; filename and bytes kept.
- `smoke.mjs`, `root-tests.tap`, `contract-results.json`, `server/`, `docs/api/` and `checks/run-server-contract.mjs` have no diff from `8bfd59c`. `git diff --check 7d945ff e63351b` is clean.
- CI `48695719227` on `e63351b` (read): gates success; Server tests step success; PA4 step failure, only `gallery.md:443`, 13/14 files.

## PR #77 (Yến, Admin reschedule/cancel expiry)

Scope. `83b01c3` has parents `7063d17` (Yến's brief on `7503ebf`) and `7d945ff`; merge-tree gives its own tree `95f48b6…`. Relative to `7d945ff`, head `c0ce349` adds exactly 5 files: `server/src/services/bookings-admin.js`, `server/src/repositories/bookings-admin.js`, `server/test/R7-admin-payment-expiry.test.js`, the brief and the AI-LOG. `server/src/gateway-deadline.js` has no diff. `git diff 60f7b7b c0ce349 -- server/test` is empty.

Source `8a4602e`, against `bookings-admin.md` "Payment lock for schedule and cancel (PO 20–21)" and `payments.md`:

- `reschedule` and `cancel` call `lockedFacts` (`SELECT * FROM bookings WHERE code = $1 FOR UPDATE`) first. `assertNoLivePayment` then takes one `realNow = new Date()`, passed to both `repo.expirePayments` and the live filter. The UPDATE now filters by the computed IDs (`id = ANY($2::text[])`) instead of `CURRENT_TIMESTAMP`, so stored status and response agree.
- Decision uses the shared `paymentExpired`/`gatewayDeadline` unchanged, including the read-only legacy VNPay URL fallback. No metadata backfill.
- The 409 message uses `gatewayDeadline(p) ?? p.expires_at`, matching the contract's "actual local deadline".
- `canSettle` unchanged. Payments also lock the booking first (`repositories/payments.js:16`), so lock order is consistent; settlement's pre-lock receipt time is untouched.

Test `60f7b7b`: 21 cases (schedule × deposit; cancel × deposit, remaining), each starting with a real `POST /api/payments` 201. Covers business equality, gateway past, gateway equality (node:test Date-only mock, PostgreSQL clock untouched), lock crossing (real clock; `pg_stat_activity` + `pg_blocking_pids` observed before release), legacy expired and legacy live. Refusals compare six tables. The signed-URL cases in Yến's AI-LOG are offline fixtures signed with the test key, as the log itself says, not sandbox transactions.

CI `48606320229` (pull_request) on `c0ce349`, read from the log: runner 7/7, root 224/224, PA3 162/162, gates success; server `# tests 673 / # pass 673 / # fail 0`, 21 `R7 Admin …` cases ok; PA4 step failure, only `FAIL gallery.md:443`, 13/14 files. The push run `48606316389` on the same head also concluded failure (not read in detail). The Windows runner 6/7 is Yến's local environment note; CI shows 7/7.

Findings: none blocking. Observation only: the 409 deadline is the gateway deadline when one exists, even if the story `expires_at` would release the lock earlier on the business clock; this follows the contract and is not reported as a defect.

Results not run in this turn: Yến's red 9/21 and fixed 41/41, 673/673, 224/224, contracts; Vy's replay 9/21 and 57/57. They were read, not rerun.

## Trial integration (not performed)

All with `git merge-tree --write-tree`, no conflicts:

| Merge into local HEAD `2660b76` | Result |
| --- | --- |
| #77 `c0ce349` | tree `e7de0df…`; adds the 5 files above (402 insertions, 16 deletions) |
| then #89 `8788605` | clean |
| then #90 `e63351b` | clean, tree `934908e…` |
| remote `main` `1ace55b` (#87) | clean (separate decision; not in #84, #77, #89 or #90) |

No test was run on any trial tree: Docker Desktop was not running, so the test database `127.0.0.1:55437/gradstudio_test` (container `gradstudio-hang-pg17-test`) was unavailable, and no finding needed a test to settle it.

## Proposals for Hằng (none carried out)

Approve candidates, content only:

- **#89** at `8788605`: all review points resolved; content is approvable. CI backend red only at the inherited binary `gallery.md:443`.
- **#90** at `e63351b`: all review points resolved; content is approvable. Same CI state.
- **#77** at `c0ce349`: content has no blocking finding. It is Draft and its PR carries the whole integration tree to `main`; an approval there means more than this fix.

No PR is CI-green: each backend job fails at the PA4 binary example. Whether that blocks approval or merge is a team/course decision, not settled here.

Local integration, suggested order (each a `--no-ff` merge commit, on approval):

1. **#77 `c0ce349` first.** It changes server source. After the merge: `npm run check`; server tests `R7-admin-payment-expiry`, `R7-change-cancel`, `R7-gateway-expiry`, `R8-clock-backfill`, `R8-provider-policy` and the gallery/staff expiry files on the test DB; then the full server suite once and PA4 strict (expect only `gallery.md:443`).
2. **#89 `8788605`** next: test/report only; run `S4-rubric-gaps.test.js` on the merged tree, since it has not run together with `8a4602e`.
3. **#90 `e63351b`** last: documentation only; `npm run check`. Its `BACKEND.md` notes on Admin expiry ("`isExpired` uses `new Date()`, repository uses `CURRENT_TIMESTAMP`") describe the tree before `8a4602e`; after merging #77 Vy or Yến may want to update them.
4. Then push to #84 (separate approval) to get CI on the integrated head.

Alternatively #89 and #90 can be merged on GitHub into `hang/pa4-staff-gallery-api` by their reviewers' process; they target that branch.

## Open items

- Binary `gallery.md:443`: FAIL in every CI run read; no exception or checker change.
- #77 fix not integrated; #84 published still `7d945ff`; 12 local commits not pushed.
- Remote `main` moved to `1ace55b` (#87).
- #86 minor F2/F3/F4 remain open; not changed.
- Manual accessibility and payment acceptance items from earlier records are unchanged.

## Checks run in this turn

| Check | Result |
| --- | --- |
| `npm run check` (Prettier + ESLint, whole repo, at handover) | exit 0 |
| Whitespace of the two new files (`git diff --no-index --check`, trailing-blank grep, final newline) | clean |
| Prettier `--check` on the two new files | pass |
| `client/dist/` per-file SHA-256 list, start vs end (same command) | identical, 99 files |
| SHA-256 of the two files modified by the #90 turn, start vs end | identical |
| HEAD / index | still `2660b76`; nothing staged |
