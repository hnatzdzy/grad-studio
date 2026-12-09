### 2026-12-10 00:46 — Hằng — Review Admin PO36 PR #86 before integration

- **Who / Tool:** Nguyễn Thị Trúc Hằng; Claude Code, Claude Opus 5.5.
- **Request:** `docs/brief/entries/pa4/2026-12-10T00-35-hang-review-admin-po36-pr86.md`, committed in `afcc9ef`.
- **Git state:**
  - Branch `hang/pa4-staff-gallery-api`, HEAD `afcc9ef`, empty index, no `MERGE_HEAD`, only `client/dist/` untracked (untouched).
  - After `git fetch`: `refs/pull/86/head` and `yen/f4-conversations-admin` at `8e4314f`, as in the brief; `yen/bookings-admin` still `89a992c`.
  - Merge-base with HEAD: `4239197`.
  - `git merge-tree --write-tree HEAD 8e4314f` gave tree `f01b071` with no conflicts. No merge, stage, commit or push.
- **Created (unstaged):** `checks/pr86-admin-po36-review-20261210.md` and this entry. No source, test, contract, mock, workflow or checker changed.
- **Findings (details in the report):**
  1. Hằng's `server/test/integration-po36-admin-customer.test.js:285` asserts that a fresh Admin proposal has no `invalidationReason` key. #86's contract makes it present and `null`, so this test fails on the merged tree. Hằng's test must follow the contract, in its own commit; not a #86 defect.
  2. Yến's `conversations-admin-po36.test.js` uses a test-only adapter with the costume list `['Thuê áo dài']`. No test races the Admin proposal against the customer request. Not blocking; the lock reading shows no cycle, but that is not a test.
  3. Yến's browser evidence was taken without `/api/catalogue`: the new-proposal flow after an invalidation is not shown on Express. At 200 % text the chat log shows only the head of the card. Needs a browser pass after integration.
  4. Nits: `role="status"` in `Planner.jsx`, a max-width container query, superseded-declined history (already so before #86).
  - Recommendation: #86 can be integrated, with the test update of finding 1 as a separate commit.
- **Checks run by the assistant in this turn:**
  - Setup:
    - tree `f01b071` exported with `git archive` to a temp folder outside the repo;
    - junctions to the existing `node_modules`, since `package.json` and lockfiles are identical;
    - DB `127.0.0.1:55437/gradstudio_test`, no other session and port 3001 free before the runs;
    - all runs sequential, random secrets, SMTP and ZaloPay empty, no gateway, `UPLOAD_DIR` in a temp folder.
  - Seven server test files (the Admin PO36 file, Admin conversations and concurrency, both integration files, the customer PO36 regressions, S4): 124 tests, 123 pass, 1 fail (finding 1).
  - The integration PO36 file alone: 8/9. The Admin PO36 file alone: 22/22.
  - Partial PA4 runner, strict, fresh seed and Express each: `conversations-admin.md` 8/8, `conversations-customer.md` 19/19, `bookings-admin.md` 12/12.
  - PA3 runner on a fresh mock of that tree: 162/162, 45/45; the mock was stopped afterwards.
  - Prettier and ESLint on that tree: passed.
  - After the runs: no listener on 3001, no other DB session, no leftover test trigger.
  - The assistant viewed `invalidated-768.png` and `invalidated-1280-text-200.png` from `checks/f4-po36/`.
  - In the working copy: `npm run check` and `git diff --check` on the two new files (results in the hand-over).
- **Read, not rerun:**
  - Yến's own results in her entries (22/22 PO36, 289/289 and 301/301 server, 8/8 Admin contract, mock 157/162 on the old main runner) and her browser JSON.
  - GitHub runs `48359586354`/`48359586555` for the published #84 before #86, as given in the brief.
- **Not run:** the full server suite and the full PA4 runner on the merged tree, a client build, any browser or Nu, and any GitHub run of #86 or the merged tree.
- **Corrections during the turn:** the first draft of the report cited the adapter at lines 27–53 and the costume list at line 59. Reading the file showed 27–54 and line 61, fixed before hand-over.

- **Update (2026-12-10 00:50, Codex review):** Codex independently inspected the target server diff, adapter tests, current integration assertion, shared transaction/locking code, browser README/JSON and local Git history. The stale DTO assertion is confirmed by source inspection; no DB, browser or contract test was rerun by Codex. The report now clarifies that only two screenshots are recorded as viewed by Claude, although four image files exist. Also, the ordinary `git diff --check` above did not inspect these untracked records; explicit or staged whitespace checks are required before committing them. The proposed integration remains unperformed and needs separate approval.
