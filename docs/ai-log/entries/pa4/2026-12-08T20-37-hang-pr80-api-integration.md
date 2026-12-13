### 2026-12-08 20:37 — Hằng — Integrate the PR 80 API handoff

- **Who / Tool:** Nguyễn Thị Trúc Hằng; Claude Code, Claude Opus 5.5.
- **Request:** `docs/brief/entries/pa4/2026-12-08T20-09-hang-pr80-api-integration.md` (brief commit `f262f7e`), on `hang/pa4-staff-gallery-api`, plus Hằng's message: the local merge was approved and started by Hằng with `--no-ff --no-commit`. Resolve `server/src/routes/index.js` with every router of both sides. The S4/R6 test scope and the test gateway configuration are approved. Keep the test edits out of the staged merge. No commit, no further merge step, no push.
- **Merge state (not committed):**
  - HEAD `f262f7e` (parent 1). MERGE_HEAD `66c0b0244767893ac03b296aeb45e063087b117f` (parent 2). Merge base `7b9564a`.
  - `git ls-remote origin` showed both `refs/heads/vy/shared-helper-regressions` and `refs/pull/80/head` at `66c0b02` before the conflict was resolved, so the head had not moved.
  - Only `server/src/routes/index.js` was changed on both sides since the base, and it was the only conflict.
  - No merge commit exists yet.
- **Changed, part 1: the conflict.** `server/src/routes/index.js` is resolved in the working tree and **not staged**: `git status` still shows `UU` until it is added.
  - The resolution is not ours or theirs as a whole. It has every import and mount of both sides: admin, auth, availability, catalogue, `conversationsCustomer`, `gallery`/`previews`/`staffJobs` (Hằng), and `bookingsCustomer`/`payments`/`reminders` (Vy).
  - Vy's `bookingsCustomerRouter` applies `requireAuth, requireRole('customer')` with `router.use` to every path that reaches it. So `galleryRouter`, which checks auth on each of its three routes only, is mounted first on `/api/bookings`, and other paths go on to Vy's router. A comment says why.
  - `staffJobsBodyErrors` stays scoped to `/api/staff/jobs`.
  - `git diff MERGE_HEAD` shows only files from Hằng's side; none of Vy's files differ. Vy's fixes, CI, runners, F7 API and migration `008` are kept unchanged, and Hằng's migration `100` and report-version code are kept.
- **Baseline after the merge, before any test edit** (database `gradstudio_test`, `127.0.0.1:55437`, read from `server/.env` without printing secrets):
  - `S4-ownership.test.js`: 3/4. The owner's `POST …/proposal-answers` answered `201`, the test expected `200`. `docs/api/conversations-customer.md` (the example at line 478) shows `201 Created`.
  - `R6-steps.test.js`: 10/13.
    - The two refusals answered `409` as expected, but `remainingRows()` returned `[{ id: 'pay-9002' }]` (the seed's GS-1022) instead of `[]`.
    - The control answered `201` and then got `length` 2 instead of 1, for the same reason.
    - The control's `201` came from the placeholder `VNP_*` values in the local `server/.env`. With those four variables set empty, the control answered `503 INTERNAL "Chưa cấu hình cổng thanh toán…"`. So without the gateway wiring the test depends on a local file.
    - These are test defects (no booking scope, no gateway configuration), not API defects.
- **Changed, part 2: tests.** Kept out of the merge, unstaged (`AM`/` M`), for their own commit after the merge commit.
  - `server/test/S4-ownership.test.js`: only the owner's expected status `200` → `201`, per the contract and Hằng's posted review (PR #80 `discussion_r4840767814`). Every ownership, DB and control assertion is kept.
  - `server/test/R6-steps.test.js`:
    - `remainingRows()` now reads `WHERE type = 'remaining' AND booking_code = $1 ORDER BY id`, `['GS-1020']`. The three assertions and the seed are unchanged.
    - It imports `gatewayEnv` from Vy's `server/test/helpers/f7.js` and passes it as `env` to `startTestServer`, as the F7 tests do. The helper is only called, not changed or copied. Importing it registers no hooks: only `useF7()` does. No real sandbox is called; the create step only builds a checkout URL.
    - The file's older comment "Red until it exists" was left as it was.
- **Checks (run by the assistant, one at a time, on the same test database):**
  - Targeted, after the test edits:

    | File | Result |
    | --- | --- |
    | `S4-ownership.test.js` | 4/4 |
    | `R6-steps.test.js` | 13/13. Also 13/13 with the four `VNP_*` variables set empty, so the result no longer depends on the local `.env` |
    | `staff-jobs.test.js` | 35/35; the report retry regression ran to its end |
    | `R5-photo-choice.test.js` | 16/16 |
    | `S5-upload.test.js` | 13/13 |

  - `schema_migrations` lists `000`–`007`, `008-zalopay-payments.sql` and `100-editing-report-version.sql`, applied by the existing mechanism.
  - Full server suite (`test/*.test.js`): 341 tests, 341 pass, 0 fail, 0 skipped, 0 cancelled.
  - `npm run check`: passed. `git diff --check`: clean. Root `npm test`: 224/224. `node --test checks/contract-targets.test.mjs`: 4/4.
  - **PA#4 contract runner** (`checks/run-server-contract.mjs`), set up as in CI:
    - Configuration: a random `VNP_HASH_SECRET` and `VNP_TMN_CODE=CONTRACTCHECK`, the other variables from `server/.env`. It is not a real credential and makes no live charge.
    - JSON written outside the repo, in `%TEMP%\pa4-contract\`, so no artifact was added. The checker wrote its JSON in every run, so the "no JSON → FAIL and continue" case did not arise.
    - Partial diagnostics (`--only`, not a full pass): `payments.md` PASS 7/7. `catalogue.md` FAIL 2/6. `conversations-customer.md` FAIL 3/18. `gallery.md` FAIL 2/18. `staff-jobs.md` FAIL 26/35.
    - **Full runner: 6/14 files passed, exit 1. PA#4 is not complete.** Passed: README, admin, auth, bookings-customer, payments, reminders.
  - **PA#3 mock contract:**
    - One new mock (`PORT=3091`, `MOCK_MODE=normal`, port checked free first), then `node checks/run-mock-contract.mjs --base http://127.0.0.1:3091`: 162/162 examples, 0 FAIL, exit 0.
    - The preserved `docs/api/mock/pa3/` checksums are checked by `contract-view.mjs` when it loads the files, and the run did not stop on them.
    - One `GET /api/catalogue` readiness probe was sent to the mock before the runner.
    - The mock was then stopped. No other process was stopped.
- **Failures of the full PA#4 runner, kept and classified (nothing fixed):**

  | File | Owner | Fails | What the answers show |
  | --- | --- | --- | --- |
  | `availability.md` | Vy | 1 | `POST /api/availability/check` example at line 154: `suggestion.note` wording differs ("Giờ trống cho cả ba…" vs "Giờ trống: Mai 13:00–14:00…"). |
  | `bookings-admin.md` | Yến | 11 | All 404: no Express endpoint in this branch. |
  | `conversations-admin.md` | Yến | 8 | All 404: no Express endpoint in this branch. |
  | `notifications-admin.md` | Yến | 3 | All 404: no Express endpoint in this branch. |
  | `catalogue.md` | Hằng | 2 | The two `?mode=empty` examples: Express does not implement mock modes. |
  | `conversations-customer.md` | Hằng | 3 | Line 511 calls Yến's `POST /api/admin/conversations/…/proposals` (404). The examples at 528 and 545 then fail because of it. |
  | `gallery.md` | Hằng | 2 | Line 432: preview bytes are returned while the example shows no body. Line 533 uses the literal `Bearer token-u-linh` instead of `{{token:linh}}`, so Express answers 401. |
  | `staff-jobs.md` | Hằng | 26 | Mostly the GS-1024 job examples answering 404 `Không tìm thấy việc này.`: the Express seed has GS-1024 in `Chờ cọc 30%` with no jobs, while the mock data has it booked. Other causes are listed below the table. |

  Other `staff-jobs.md` failures:
  - The GS-1022 edit job example expects the final-link lock, but the seed's GS-1022 is still waiting for its link (answer 200).
  - The PO 34 example uses the mock-only `POST /api/payments/pay-3/result`, which is not in the endpoint table.
  - It reads Yến's `GET /api/admin/bookings/GS-1020` (404).
  - The editing and report examples that follow fail (409) because the earlier choice examples did not apply.
- **Not done:**
  - No `git add`, commit, further merge step, push, PR, comment or branch deletion.
  - The runner and CI follow-ups from PR #80 (FAIL when the checker writes no JSON, ignoring the output path) were not changed. Neither were Vy's payment service, the seed, the helpers, the contracts or the preserved snapshot.
- **Remaining:**
  - Hằng's contract examples must work against Express:
    - `staff-jobs.md`: GS-1024 job state, the PO 34 mock result endpoint, the GS-1022 final link.
    - `gallery.md:533` token.
    - `catalogue.md` mock-mode examples.
    - This overlaps the pending "mock/HTTP examples PO 34" item.
  - Yến's admin endpoints and Vy's availability wording, to their owners.
  - PO 36. `BACKEND.md` for R5/R6/S5/uploads. A browser smoke. The selection and payment race (now testable with Vy's endpoint). `progress.editing` compared with the Admin side.
- **Update (2026-12-09):** The local merge (`--no-ff --no-commit`) was started by Codex with Hằng's approval, not by Claude Code. Codex then made the merge commit `6d8e3d5` and the S4/R6 correction commit `d76c23f` after Hằng approved them (brief `2026-12-09T09-07-hang-contract-example-corrections.md`). Claude Code performed no Git step in that turn.
