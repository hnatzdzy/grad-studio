### 2026-12-08 18:46 — Hằng — Prepare the staff and gallery API

- **Who / Tool:** Nguyễn Thị Trúc Hằng; Claude Code, Claude Opus 5.5.
- **Request:** `docs/brief/entries/pa4/2026-12-08T18-36-hang-staff-gallery-prep.md` (brief commit `175c417`), on `hang/pa4-staff-gallery-api`, which starts from the committed customer API (`eefa2c2`, `f83eb20`).
- **Read first:** `AGENTS.md`, `docs/team/KE-HOACH.md` §10, PO 20, 26, 28, 29, 34 and 35, `docs/api/staff-jobs.md`, `gallery.md` and `payments.md`, migrations `004`–`006`, `server/src/services/transitions.js` and the test helpers. Nothing else in the project was surveyed again.
- **Changed, group 1: contract.** Commit pending.
  - `docs/api/staff-jobs.md`:
    - **New section *Remaining payments: live, expired and paid*.**
      - Deadlines are compared with the server's clock (`APP_NOW` when set).
      - A payment is live while it is `Chờ thanh toán` and before its `expiresAt`.
      - "Paid" means `Đã thanh toán` with the verified result received before `expiresAt`. A success received after the deadline (PO 35) does not count for any lock. Its storage is left to `payments.md`.
    - **Rule 7 (PO 34).** Now holds the make-up job as well as the shoot job, replacing the earlier shoot-only confirmation of 27/11/2026. The make-up refusal has its own sentence (`…cập nhật việc trang điểm sau <HH:MM> ngày <DD/MM/YYYY>.`), and both refusals carry `details.expiresAt`. A JSON illustration was added. The lock table is renamed *The shoot and make-up lock and remaining payments*, and its third row now covers expired payments and late results.
    - **Rules that now read "paid" from the new section:** rules 6 and 9, upload row 6, the editing `canUpdate`, and the editor's locked state.
    - **Endpoint table:** now lists `PATCH /api/staff/jobs/{jobId}/editing` and `POST /api/staff/jobs/{jobId}/editing/report`, which were approved on 02/12/2026 but missing from it.
    - **Also updated:** the sources line, the decisions table (PO 34, 35), the test plan (make-up lock, controlled clock, late result) and *Changes*.
  - `docs/api/gallery.md`:
    - New *Live, expired and paid* section, pointing to the same definitions.
    - `locked`, `canPayRemaining` condition 3, selection row 5, *Saving and paying at the same moment* and `Nhận ảnh` row 6 read "paid" from it. Condition 4 says the 70% locks again if the shoot job leaves `Hoàn thành`.
    - The pending-payment note names the make-up job, with the renamed anchor.
    - Test plan 8 added, plus a Vy dependency and *Changes*.
  - No endpoint, field name or `http` example changed, so the contract-check against the current mock is unaffected. `payments.md`, `FRONTEND.md`, helpers, seed, mock and tests were not edited.
- **Changed, group 2: dependency.** Commit pending.
  - Multer, approved by Vy as relayed by Hằng in the brief. `server/package.json` gets `"multer": "^2.5.0"`; `server/package-lock.json` is updated.
  - Version chosen: 2.5.0, the `latest` tag, published 22/10/2026. Its `scripts` have no `preinstall`, `install` or `postinstall`. It depends on `append-field`, `busboy` and `type-is`, and the lock adds `streamsearch` and older nested `type-is`/`mime-types`/`media-typer`/`mime-db` under `multer/node_modules`.
  - No package in the lock has `hasInstallScript`. No other package was added, and no upload code was written.
- **Changed, group 3: record.** This file.
- **Prepared for the red-test turn (not written):**

  | Endpoint | Owner | Server route today | Red because |
  | --- | --- | --- | --- |
  | `GET /api/staff/jobs`, `GET /api/staff/jobs/{jobId}`, `PATCH /api/staff/jobs/{jobId}` | Hằng | none | 404 catch-all |
  | `POST /api/staff/jobs/{jobId}/photos` (S5) | Hằng | none | 404 catch-all |
  | `PATCH /api/staff/jobs/{jobId}/editing`, `POST …/editing/report` | Hằng | none | 404 catch-all |
  | `GET /api/bookings/{code}/gallery`, `PUT …/selection`, `POST …/receive`, `GET /api/previews/{photoId}` | Hằng | none | 404 catch-all |
  | `POST /api/payments`, `POST /api/payments/{id}/result` | Vy | none | used only by the R6 "pay the 70% too early" case, which stays red until Vy's endpoint exists |

  - `R5-photo-choice.test.js`:
    - Limits 10/11 on GS-1020, and the limit read from the booking snapshot after a catalogue change.
    - `photoIds` field errors, an empty choice, a foreign or unknown ID.
    - `422 PHOTO_LIMIT_EXCEEDED` with `details`; a save after the remaining is paid gives `409`.
    - Every refusal changes nothing. Each refusal has a success control first.
  - `R6-steps.test.js`:
    - `Nhận ảnh` before the 70% is paid gives `409`, and without the final link `409`. Paid plus link (`setBookingState` with `remainingPaid` and `finalLink`) gives `200`, and the booking and `conv-linh-1020` are both `Hoàn thành`. A second press gives `409`.
    - Editing: the edit job cannot move to `Đang làm` before paid (rule 9). After paid, the shoot and make-up jobs are locked (rule 6).
    - Paying the 70% too early through Vy's `POST /api/payments` stays red.
  - `S5-upload.test.js`:
    - Real JPEG and PNG files accepted; exactly 2 097 152 bytes accepted; 2 097 153 bytes give `413` with `details`.
    - A text file declared as an image, an empty file, two files, another field, no `filename` and a non-multipart body each give `400`.
    - Mai gets `403` on the shoot job; the edit job gets `403`; a cancelled or paid booking gets `409`. Nothing is stored after a refusal.
    - Bytes are read back through `GET /api/previews/{photoId}` with the right `Content-Type`, `nosniff` and `private, no-store`.
    - Each test uses its own `UPLOAD_DIR` (`startTestServer({ env })`).
  - Staff and gallery resource cases:
    - 401 and 403 by role; another assignee's job gives 403; an unknown job 404.
    - The job list order and the editor's view before and after the lock.
    - **PO 34:** rule 7 for the shoot and make-up jobs with a live payment, including the same-status `200`.
    - **Clock:** the lock ends at `expiresAt` by moving the app's clock (`startTestServer({ now })` with a mutable time), never the machine clock.
- **Gaps for Vy (shared code; reported, not changed):**
  1. **Schema, PO 35.** `payments` has no place for a verified success received after the deadline: its amount and the `nhận sau hạn` label. Minimal change, Vy's choice: for example a `received_after_expiry boolean NOT NULL DEFAULT false` plus a `verified_amount integer`, with the status staying `Thất bại`. Until then the late-result cases cannot be written.
  2. **`bookingFacts().remainingPaid`** (`transitions.js`) counts any `Đã thanh toán` remaining payment. If a late success is ever stored as `Đã thanh toán`, it also needs "settled before `expiresAt`".
  3. **Test helper.** No helper puts a booking in "remaining payment live until T"; `setBookingState` only adds paid payments. Rule 7 tests need one, for example `addPayment(db, code, { type: 'remaining', status: 'Chờ thanh toán', expiresAt })`. Otherwise those cases go through Vy's `POST /api/payments` and stay red until it exists.
- **Rejected:**
  - Adding an `http` example of the make-up lock. CI sends every `http` example to the current mock, which still applies the shoot-only lock with no `details`, so the example would fail CI until the mock changes. A `json` illustration is used instead.
  - Editing `payments.md`, the schema or `transitions.js` for PO 35: these are Vy's.
- **Went wrong → caught by → follow-up:** none in this turn.
- **Checks (run by the assistant):**
  - `npm install multer@2.5.0 --save --ignore-scripts` in `server/`: found 0 vulnerabilities.
  - `npm ci --ignore-scripts` in `server/`: exit 0, "added 102 packages, and audited 103 packages", 0 vulnerabilities. `npm ls multer`: `multer@2.5.0`. `import('multer')` loads a function. `npm audit --omit=dev`: 0 vulnerabilities.
  - `npm test` in `server/` on `gradstudio_test` after the install: 194 tests, 194 pass, 0 fail.
  - `node docs/requires/contract-check.mjs` against a freshly started mock on port 3021: exit 0, 161/161 examples answered as written, 0 FAIL, README table 43/43.
  - `npm run check`: exit 0, Prettier clean, ESLint no warnings. `git diff --check`: clean.
- **Not checked:** no server test or endpoint exists for F8/F9 yet; no browser check (no UI change).
- **Remaining:**
  - Hằng commits the three groups separately.
  - The mock follows the new rule 7 (make-up lock, `details.expiresAt`) in its own commit.
  - `FRONTEND.md` §5 still says "shoot rollback" only, for its owner to align.
  - Next turn: the red HTTP tests above, before any endpoint code.
- **Update (2026-12-08 19:02):** Three statements of this entry were too strong and are corrected here; the text above is kept as written. (1) *Gaps for Vy* 3: the missing shared helper does not block the rule 7 tests. The red-test turn (`2026-12-08T19-02-hang-staff-gallery-red-tests.md`) prepares live, paid, failed and expired remaining payments with parameterised SQL in Hằng's own `server/test/fixtures/staff-gallery.js`; Vy's helpers and the seed are unchanged. (2) *Gaps for Vy* 1 and the sentence "Until then the late-result cases cannot be written": PO 35 says such a payment is already `Thất bại` when the result arrives, so stored that way it is not counted as paid by the current `bookingFacts()`, and the tests that it unlocks nothing can be written now. What still needs Vy is only the reconciliation data (amount received, `nhận sau hạn`), with no column imposed by Hằng. (3) *Gaps for Vy* 2: whether `remainingPaid` must change is not concluded; it would only matter if a late success were ever stored `Đã thanh toán`. The red tests do not set `settled_at` to the time a verified result is received, because its meaning is not agreed with Vy; a payment that ran out of time settles at its `expiresAt`, as `payments.md` says.
