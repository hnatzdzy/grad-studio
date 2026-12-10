### 2026-12-08 19:21 — Hằng — Implement staff jobs, gallery and preview uploads

- **Who / Tool:** Nguyễn Thị Trúc Hằng; Claude Code, Claude Opus 5.5.
- **Request:** `docs/brief/entries/pa4/2026-12-08T19-07-hang-staff-gallery-api.md` (brief commit `857e03a`), on `hang/pa4-staff-gallery-api`.
- **Red tests committed before any code (checked with `git log`):**

  | Commit | What |
  | --- | --- |
  | `be4e51b` | Fixtures |
  | `2d23955` | `staff-jobs.test.js` |
  | `361be21` | `R5-photo-choice.test.js` |
  | `081cad3` | `R6-steps.test.js` |
  | `adf0702` | `S5-upload.test.js` |
  | `857e03a` | Red-test record and this brief |

  `git diff adf0702 -- server/test` is empty after this turn.
- **Changed, group 1: gallery (F9, R5, R6).** Commit pending.
  - `server/src/repositories/gallery.js` (new): the SQL of previews, the saved choice, the editing record, remaining payments and preview access. Every value is a parameter.
  - `server/src/services/gallery-state.js` (new): what gallery and staff jobs both read.
    - **Paid** is Vy's `bookingFacts().remainingPaid`, called with the transaction client and not copied.
    - **Live** is `Chờ thanh toán` and app now before `expiresAt`. A payment paid before its deadline stays paid whatever the time now. A late success, stored `Thất bại` (PO 35), is never paid.
    - The Preview photo, `selection` (with `notes` only when one is saved) and payment objects. A payment still `Chờ thanh toán` after its deadline is shown `Thất bại`, settled at `expiresAt`, without a write.
  - `server/src/services/gallery.js` (new):
    - `canPayRemaining` and `canReceive` come from Vy's `assertTransition` (`pay-remaining`, `receive`); the notices follow the contract's order.
    - `PUT …/selection` locks the booking row, then checks rows 4, 5, 6 and 7 in the contract's order. Notes are trimmed, blank ones dropped, and kept for retained IDs when omitted. A kept photo keeps its editing status, and a changed choice clears the editor's report.
    - `Nhận ảnh` runs in one transaction: lock the booking, `assertTransition(facts, 'receive')`, complete the booking, then Vy's `setConversationStatus({ db: client }, …, 'Hoàn thành')`.
    - Preview bytes: role first (Admin and superadmin 403), then the photo's owner or the shoot or edit assignee, otherwise 404. The file is read from `UPLOAD_DIR` as a Buffer under its server-made name.
  - `server/src/controllers/gallery.js`, `server/src/routes/gallery.js` (new).
    - `galleryRouter` is mounted on the shared `/api/bookings`. `requireAuth` and `requireRole('customer')` sit on each of its three routes, not on `router.use`, so other paths under the prefix pass through.
    - `previewsRouter` on `/api/previews` reads the token from the header only. Bytes are answered with `Content-Type`, `Content-Length`, `Cache-Control: private, no-store` and `X-Content-Type-Options: nosniff`. No static folder is exposed.
- **Changed, group 2: staff jobs (F8).** Commit pending.
  - `server/src/repositories/staff-jobs.js` (new): jobs and milestones.
  - `server/src/services/staff-jobs.js` (new):
    - `readOnly`, `notice` and `allowedStatuses` are worked out on every read from rules 5–9.
    - Rule 7 holds shoot and make-up at `Hoàn thành` while a payment is live. The sentence of each job type and `details.expiresAt` use the latest live deadline, so the hold ends by the app's clock alone.
    - The same status answers 200 after the whole-job locks. Rule 9 never holds a move back to `Chưa bắt đầu`.
    - A job's status never moves the booking.
    - The edit job detail adds `editing`. `PATCH …/editing` and `…/editing/report` follow the contract: one version on the choice record, no-op without a new version, every ID and the version checked before any write, and reopening on a photo change. The report records `reportedAt`/`reportedBy` and the hand-off, retries are answered unchanged, and `final_link` is never touched.
    - PO 26 moves of the edit job mark, reset or keep the photo states and record or clear the report.
  - `server/src/controllers/staff-jobs.js`, `server/src/routes/staff-jobs.js` (new): the router is on `/api/staff/jobs` only.
    - **Broken JSON:** `staffJobsBodyErrors` is mounted as an error handler on the same path, before the router. The shared JSON parser's `entity.parse.failed` comes to it. It runs `requireAuth` and the `staff` role first, then answers the contract's `400 Dữ liệu chưa hợp lệ.`; every other error goes on unchanged. The global parser and handler are not changed, and the F3 and auth tests still pass. The test *400 for a bad body … broken JSON* passes, so the parser error does reach this handler.
- **Changed, group 3: upload (S5).** Commit pending.
  - `server/src/middleware/upload.js` (new), using the approved Multer (`04fe39b`), with no new dependency.
    - Memory storage with limits `fileSize` 2 097 152, `files` 1, small field limits. `LIMIT_FILE_SIZE` gives `413` with `details`, `LIMIT_FILE_COUNT` the one-photo message, and a malformed multipart body or a non-multipart request the missing-photo message.
    - The type comes from the first bytes (JPEG `FF D8 FF`, PNG signature). The client's file name and type are never read. A `photo` part without `filename` arrives as a text part and counts as missing.
  - Rows 2–6 are checked before the body is read (`checkUpload`). On a refusal `afterBody` reads the rest of the request before answering, so a large upload gets its answer.
  - The service checks rows 5–6 again with the booking locked, takes the next number under that lock, writes `<uuid>.jpg|png` with `wx` into `UPLOAD_DIR`, and inserts the row. If anything fails after the write, it removes that one file only.
  - `server/src/routes/index.js`: three lines added for `/api/bookings`, `/api/previews` and `/api/staff/jobs`.
- **Lock order, for Vy's payments:** within one transaction this resource locks the **booking row** (`SELECT … FOR UPDATE`) first, then the job row, then the choice and editing rows. `Nhận ảnh` then takes the conversation row through `setConversationStatus`. A remaining-payment success that locks the booking row first is serialised with a save of the choice, as *Saving and paying at the same moment* requires. Not tested here: the payment result endpoint does not exist.
- **Not changed:** tests, fixtures, contracts, seed, migrations, shared helpers and shared services (`transitions.js`, `conversation-core.js`, `jobs-core.js`, `auth.js`, `error.js`, `app.js`), mock, client, `client/dist/`.
- **Went wrong → caught by → follow-up:**
  - **A defect in a red test, not fixed here.** `staff-jobs.test.js`, *PO34 the hold ends by itself at the latest expiresAt*, ends with `SELECT status FROM payments WHERE type = 'remaining'` and expects `[{ status: 'Chờ thanh toán' }]`. The query is not limited to GS-1020, so it also returns the seed's `pay-9002` (GS-1022, `Đã thanh toán`).
    - Every HTTP assertion of that test passes (detail at 14:12, both 200 moves); only this last check fails.
    - It cannot pass with any implementation on the shared seed. The test was written by the assistant in the red turn, and this review did not catch it.
    - Caught by the run of `staff-jobs.test.js` (33/34). Proposed fix, for Hằng to decide in its own commit: add `AND booking_code = 'GS-1020'` to that query. The test was not changed.
  - Prettier reformatted `server/src` once (`prettier --write`), before the final runs.
- **Limits that remain (reported, not hidden):**
  - A retry of a report at the version just before is accepted when the job is still reported with the same link. A due-date-only edit after the report also counts a version while keeping the report, so a stale retry after such an edit would also be answered unchanged. Telling them apart needs the report's version stored; there is no column, and none was added.
  - `progress.editing` of the booking (*Successful detailed mutations … synchronize*) is not written: the schema has no such column and no server Admin booking endpoint exists in this branch.
  - PO 35 reconciliation data (amount received, `nhận sau hạn`) has no storage. A late success is excluded only by being `Thất bại`.
  - How `remainingPayments` shows a payment past its deadline (`Thất bại`, `settledAt` = `expiresAt`) follows `payments.md`. Vy's endpoint may answer it its own way; the two should be compared when it exists.
- **Checks (run by the assistant):**
  - Each file on its own (`node --env-file-if-exists=.env --test --test-concurrency=1 test/<file>`, database `gradstudio_test`), after the last code change:

    | File | Result | Why the failures |
    | --- | --- | --- |
    | `staff-jobs.test.js` | 33/34 | The test defect above |
    | `R5-photo-choice.test.js` | 16/16 | |
    | `R6-steps.test.js` | 10/13 | The 10 gallery tests pass. The 3 `R6 with POST /api/payments` tests answer `404`: Vy's endpoint does not exist; not skipped, nothing mocked |
    | `S5-upload.test.js` | 13/13 | |

    Of the 73 tests of Hằng's part, 72 pass.
  - Full server suite, once (`test/*.test.js`), before two later edits (a doc comment in `repositories/gallery.js`, and the controller reading `EDIT_STATUSES` from the service): 270 tests, 266 pass, 4 fail, 0 skipped, 0 cancelled. The 4 are the three payment tests and the test defect. After those edits the four files above were run again with the results shown.
  - `npm run check` (Prettier, ESLint `--max-warnings 0`): passed. `git diff --check`: clean. `git diff adf0702 -- server/test`: empty.
- **Not checked:**
  - No browser smoke: no separate demo database was set up for it, and the only database used is the one the tests erase.
  - The client was not touched, and `client/dist/` was not rebuilt.
  - No contract-check run: the mock is unchanged.
  - No concurrency test of a save against a payment success, which needs Vy's endpoint.
- **Remaining:**
  - Hằng decides on the test defect (a separate test commit, before the endpoint commits or with a note).
  - Vy's `POST /api/payments` will turn the three integration tests green or show a mismatch.
  - The mock and the `http` examples of PO 34 still need their own turn.
- **Update (2026-12-08):** The report-version limit above is fixed in the 19:44 turn (`2026-12-08T19-44-hang-report-provenance-fix.md`) by migration `100-editing-report-version.sql`; the PO34 test defect was corrected by Hằng's approved test commit `3ade591`.
