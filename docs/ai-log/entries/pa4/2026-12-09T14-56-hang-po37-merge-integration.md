### 2026-12-09 14:56 — Hằng — Merge the PO37 payment branch into the API branch and check the integration

- **Who / Tool:** Nguyễn Thị Trúc Hằng; Claude Code, Claude Opus 5.5.
- **Request:**
  - The brief is `docs/brief/entries/pa4/2026-12-09T14-43-hang-po37-merge-handoff.md`, committed in `b392cb0`.
  - Branch `hang/pa4-staff-gallery-api`, HEAD `b392cb0`.
- **Done (merge staged, not committed):**
  - Before the merge: the tracked tree and index were clean, with only `client/dist/` untracked, there was no `MERGE_HEAD`, and no Node process was running.
  - Fetched `origin/vy/f7-po37-payment-guard`. It still points to `879c92f0a34cca44c2e7e0465e1eef3cd111ab46`, so the remote has not moved past the approved hash. The merge base is `66c0b02`. The source adds 13 commits, from `8a08d21` to `879c92f`.
  - Ran `git merge --no-ff --no-commit 879c92f0a34cca44c2e7e0465e1eef3cd111ab46`. There was **no conflict**. Only `server/package.json` was auto-merged: it adds Vy's `migrate` script beside the existing `seed`.
  - `MERGE_HEAD` is `879c92f…`, and HEAD is still `b392cb0`.
  - The index holds 28 files, 741 insertions and 124 deletions. All of them come from the source:
    - the PO37 contract;
    - the guard (`liveAttempt`);
    - `paymentExpired`/`gatewayDeadline`, which replace `restoreGatewayDeadlines`;
    - `db/migrate.js`;
    - migration `010-backfill-gateway-deadlines.sql`;
    - the R8 PO37 and clock-backfill tests, and the R8 gateway and zalopay fixtures;
    - the runner (`checks/contract-execution*.mjs`, `run-server-contract.mjs`) and CI;
    - the client payment files, including `usePaymentStart`;
    - Vy's brief and AI-LOG entries.
  - Every file the source changed has the same blob in the index as in `879c92f`, except `server/package.json`, which was merged as described above. The source's change to `S4-ownership.test.js` was already in HEAD.
  - The commits `c33193c`, `ad704ee`, `f2d791b` and `0ae7c45` are ancestors of HEAD. The merge changes nothing in the gallery or staff source, in the gallery or R6 PO37 tests, or in migrations 009 and 100.
  - Outside the index: `client/dist/` (untracked, kept as it was) and this entry. The working tree has no unstaged diff.
- **Checks (assistant, sequential, DB `127.0.0.1:55437/gradstudio_test` from `server/.env`, no real gateway):**
  - Before the migration, `schema_migrations` held 000–009 and 100. `npm run migrate` (Vy's script, the project's `migrate()`) then applied `010-backfill-gateway-deadlines.sql`, and afterwards the table holds 000–010 and 100.
  - Targeted tests (R6 PO37, R8 PO37 live checkout, R8 clock-backfill, gallery gateway boundary, gallery/staff payment expiry): **26 tests, 26 pass**. The four R6 PO37 cases pass, and their expected values were not changed.
  - Full server suite (`npm test` in `server/`): **397 tests, 397 pass, 0 fail**. That is the brief's baseline of 389 plus the 8 new R8 tests. The brief's baseline of 389 tests with 4 failures was not rerun in this turn.
  - `npm run check` passed (Prettier and ESLint). `git diff --cached --check` and `git diff --check` are clean.
  - `node --test checks/*.test.mjs`: **7 tests, 6 pass, 1 fail** on Windows Node.
    - The failing test is `checker crashes, signals, …`: `runs[1].signal` is `null` instead of `'SIGTERM'`.
    - Cause: on Windows, `process.kill(process.pid, 'SIGTERM')` ends the process with an exit code and no signal.
    - The test and runner files match Vy's source exactly. CI runs `ubuntu-latest`. Not run on Linux in this turn (no Node image available locally), so the Linux result is not verified.
  - PA4 contract with `node checks/run-server-contract.mjs --only payments.md`, configured like CI:
    - random `JWT_SECRET` and `VNP_HASH_SECRET`, `VNP_TMN_CODE=CONTRACTCHECK`, `APP_NOW=2026-10-23T14:00`;
    - report outside the repo; the runner resets and seeds the test DB.
    - Result: **8/8 examples PASS**, 1 of 1 file.
    - Only `payments.md` was run, so the full PA4 run is not claimed as passing. The known gaps are gallery binary and Admin endpoints.
- **Integration differences found (code reading, not reproduced by a test, not fixed):**
  1. The clock differs.
     - `gallery.remainingPayments` compares the gateway deadline with PostgreSQL `CURRENT_TIMESTAMP`, which is the start of the transaction.
     - After this merge, the payment code compares it with Node `new Date()` (`realNow`).
     - At the exact boundary, a gallery or staff read and a checkout in the same instant can disagree by the length of the transaction or the clock skew.
  2. The legacy VNPay fallback differs.
     - When `gateway_expires_at` is NULL, `paymentExpired` reads the deadline from `redirectUrl` (`vnpayDeadline`). The gallery SQL does not, and keeps the business deadline.
     - After migration 010 this matters only for a row that 010 skipped but `vnpayDeadline` accepts. Example: an origin that the URL parser normalizes, such as an uppercase host or `:443`, which the SQL regex does not match. It also matters for a row written later without a gateway deadline outside `create()`, which refuses that.
     - In that case, payments treats the attempt as expired, so the 409 guard is lifted and the retry is allowed, while gallery and staff still show it pending and hold. The seed has no VNPay rows.
  - Suggestion for a later turn: move the gallery condition onto the same `paymentExpired` (or the same clock). Not done in this merge.
- **Not done:**
  - No merge commit, push or PR.
  - F9 dialog/resume; `usePaymentStart` still navigates on a PO37 409, unchanged.
  - PO36 endpoint, `BACKEND.md`, browser acceptance.
  - Full PA4 contracts, and the `checks/*.test.mjs` run on Linux.
- **Proposed commits (for Codex review):**
  1. Merge commit with both parents: `Merge the PO37 payment guard into the API branch`.
  2. This entry, outside the merge index: `Record the PO37 payment integration checks`.
