### 2026-12-10 15:01 — Hằng — Align gallery and staff expiry checks with the approved payment-clock policy

- **Who / Tool:** Nguyễn Thị Trúc Hằng; Claude Code, Claude Opus 5.5.
- **Request:** `docs/brief/entries/pa4/2026-12-10T14-30-hang-expiry-clock-source-fix.md`, committed in `b0f6aff`.
- **Git state:**
  - Branch `hang/pa4-staff-gallery-api`, HEAD `b0f6aff`, empty index, no `MERGE_HEAD`; only `client/dist/` untracked, untouched.
  - Red-test commit `2646462` verified an ancestor of HEAD before any source edit; its two test blobs (`9c85497b`, `1805572f`) are unchanged.
  - Nothing staged, committed or pushed.
- **Changed (working tree):**
  - `server/src/repositories/gallery.js`: `remainingPayments` takes the actual time as a fourth parameter and decides `expired` with Vy's `paymentExpired` (stored gateway deadline or trusted stored VNPay URL), adds `deadline` (`gatewayDeadline ?? expires_at`), drops the gateway columns from its rows; no `CURRENT_TIMESTAMP`.
  - `server/src/services/gallery-state.js`: `loadState` captures Node time right after `lockBooking` on locking paths, at the check on read-only paths, or takes an explicit `realNow`; `liveUntil` uses `deadline`.
  - `server/test/gallery-gateway-expiry-boundary.test.js`: setup gives an explicit `ACTUAL_NOW` instead of the transaction's `CURRENT_TIMESTAMP`; assertions unchanged.
  - `BACKEND.md`: *Clocks of the gallery and staff jobs* and the *Not done* row.
  - `checks/expiry-clock-regression-audit-20261210.md`: one dated update pointing to the new report.
- **Added (untracked):** `server/test/gallery-expiry-clock-controls.test.js` (3 controls), `checks/expiry-clock-source-fix-20261210.md`, this entry.
- **Not changed:** `gateway-deadline.js`, payment repositories/services, settlement receipt time, clock/db/app/test helpers, Vy's and Yến's source, schema, migrations, seed, `docs/api/`, mock, client, root `AI-LOG.md`/`brief.md`, F5/O1.
- **Checks run by the assistant** (sequential, DB `127.0.0.1:55437/gradstudio_test`, 0 other sessions and port 3001 free before runs, no gateway/SMTP):
  - Baseline on `b0f6aff`: regression file 6 tests, 4 pass, 2 fail (1a, 2a), exit 1.
  - After the fix: regression 6/6; new controls 3/3; boundary 4/4; the three again on final bytes 13/13; related gallery/staff/R5/R6/R8/clock files 102/102; full server suite 650/650.
  - New controls against the pre-fix source (two source files temporarily set to HEAD, then restored): 1 pass, 2 fail, so controls 2 and 3 cover the change.
  - PA#4 strict runner, CI-style random secrets, temp `UPLOAD_DIR`/output outside the repo: exit 1, 13/14 files, 175/176 examples; only the known binary `gallery.md:442` fails, not counted as a pass.
  - PA#3 preserved runner on one fresh mock: 162/162, mock stopped afterwards.
  - `npm run check`: pass after `prettier --write` on the two test files.
- **Went wrong:**
  - The first `npm run check` reported formatting in the two test files; fixed with Prettier and the tests rerun on the final bytes.
  - The first wording of the *Not done* row said Yến's `assertNoLivePayment` used `CURRENT_TIMESTAMP`; reading `services/bookings-admin.js` showed `isExpired` uses Node time and only `expirePayments` uses `CURRENT_TIMESTAMP`. Corrected before hand-over.
  - The audit's dated update was first headed 15:06, not the 15:01 read from the clock; corrected.
- **Not run:** browser checks, CI, a real database/Node clock difference, `Nhận ảnh` after a lock wait.
- **Open for Hằng:** for an unbackfilled legacy VNPay attempt the rule 7 hold now names the URL deadline (as PO 37 does) while the payment is served with its business `expiresAt`; `staff-jobs.md` says "latest live `expiresAt`". A contract wording change, if wanted, is its own commit.

- **Update (2026-12-10 16:01, Codex review):** Codex inspected the source, controls, call sites and boundary setup, matched the four after-blob hashes, and confirmed no change to the original regressions or Vy's gateway/payment source. AST comparison found all14boundary assertions unchanged; syntax and tracked whitespace checks passed. No DB/server/contract suite was rerun by Codex;650/650 remains Claude's result. The contract decision is the latest effective live deadline, with stored-URL fallback and unchanged payment DTO `expiresAt`. Codex drafted a separate contract clarification in gallery.md/staff-jobs.md, preserving all36/116executable blocks and adding Changes entries; it must be committed before source. The source and boundary compatibility setup are proposed as one atomic group, new controls separately, records separately. No commit/push occurred at review time.

- **Update (2026-12-10 16:04, Codex approved commits):** Hằng approved all four local commit groups. Codex ran `npm run check` before each of the contract, source/setup and extra-control commits; all passed, as did exact staged-path and whitespace checks. Commits: `41376d0898056d60455430577ad2418da7f094a7` (two contracts), `9940703ef89a94967e1114f9ba10172c680f0c3d` (two source modules plus boundary setup, reviewed hashes unchanged), `499480a10d1dd4d959c7c7a26d582b5e9a2fe049` (new controls). BACKEND.md now records the local hashes and unverified-CI status. This entry, both reports and BACKEND.md form the fourth approved records group. No further DB/server/browser/contract suite was run, no shared payment/settlement source was changed, and no push or GitHub merge was authorised or performed in this commit turn.
