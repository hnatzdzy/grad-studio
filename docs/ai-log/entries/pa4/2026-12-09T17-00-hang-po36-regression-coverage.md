### 2026-12-09 17:00 — Hằng — Complete the customer PO36 regression coverage

- **Who / Tool:** Nguyễn Thị Trúc Hằng; Claude Code, Claude Opus 5.5.
- **Request:**
  - The brief is `docs/brief/entries/pa4/2026-12-09T16-32-hang-po36-regression-coverage.md`, committed in `020f730`.
  - Branch `hang/pa4-staff-gallery-api`, HEAD `020f730`.
- **Changed (not staged or committed):**
  - `server/test/R2-PO36-customer-endpoints.test.js` (still untracked, extended in place).
    - **Invalidates (`CHANGES`):** `the package removed (packageId null)`. It sends `shootType` `Tốt nghiệp cá nhân`, the Premium package's own shoot type, with the same time and extras, so only the package changes. This gives two tests, pending and accepted, with the assertions of the existing change cases.
    - **Keeps the proposal (`KEPT`):** `Thuê áo dài added on its own`, and `Thuê áo dài of the earlier request removed on its own`. The second has its own baseline, `Trang điểm` + `Thuê áo dài`, stored through the endpoint and proposed with `proposeTime`. Each is run for pending and accepted, so four tests; each checks 09:00 requested against 13:00 proposed.
    - The existing tests, their names and their assertions are unchanged.
  - This entry. The 16:27 entry is kept as it is.
- **Not changed:** source, seed, Vy's helpers and tests, old assertions, contract, workflow, mock, client, `client/dist/`. No F9 or Admin branch merged. No stage, commit or push.
- **Checks run by the assistant in this turn (sequential, DB `127.0.0.1:55437/gradstudio_test`, no gateway):**
  - **Targeted run:** `node --env-file-if-exists=.env --test --test-concurrency=1 test/R2-PO36-customer-endpoints.test.js` gives **47 tests, 20 pass, 27 fail**, 0 skipped or cancelled.
    - The 2 new package-null tests fail on the business assertion: the proposal stays `pending`, or the thread stays `Đã chốt lịch` for accepted.
    - The 4 new `Thuê áo dài` tests pass, as controls.
    - The other 41 tests give the same result as in the 16:27 entry, 25 fail and 16 pass. The failures are grouped as:
      - 13 where the proposal stays `pending`;
      - 8 where the thread stays `Đã chốt lịch`;
      - 2 where the proposal stays `accepted`;
      - 3 where `invalidationReason` is missing;
      - 1 race, request first: `Missing expected rejection`.
  - **Cleanup query after the run:** 0 `po36_test` triggers, 0 such functions, 0 `Thuê vest` extras.
  - `npm run check` passed; `git diff --check` gave no output.
  - **Not run:** the full server suite and the PA4 runner, because no source changed.
- **From Codex's review, not run by us:** before this turn, Codex ran the same file on the same DB and got 41 tests, 16 pass, 25 fail, with the same cleanup result (report outside the repo, path in the brief).

- **Update (2026-12-09 17:04, Asia/Saigon; Codex review):** The five failure groups above total 27 and describe the full 47-test run, not just the original 41 cases. The original 41 still have 25 failures: 12 pending, 7 conversation status still agreed, 2 accepted, 3 missing reason and 1 race. The added package-null cases contribute one pending and one agreed-conversation failure; the four áo dài controls pass. This corrects the grouping label, not the recorded results or test assertions. Codex reviewed the six added cases against the prior test review; the 47-test execution and cleanup above remain Claude's results.
