### 2026-12-10 21:50 — Hằng — Review Yến's legacy extras and Admin focus changes on a combined tree

- **Who / Tool:** Nguyễn Thị Trúc Hằng; Claude Code, Claude Opus 5.5.
- **Request:** `docs/brief/entries/pa4/2026-12-10T21-12-hang-review-yen-legacy-extras-admin-focus.md`, committed in `70afdbc`.
- **Git state:**
  - HEAD `70afdbc`, with baseline `b3b279d` as its ancestor; index clean, no `MERGE_HEAD`.
  - `client/dist/` stayed untracked and unchanged: the hash of its 99 file hashes was the same at the start and the end.
  - Nothing was staged, committed, pushed or merged, and no PR was changed.
- **Targets:** #77 `7503ebf` and #86 `c0a1364`. Both still matched their remote refs and PR heads.
- **Combined tree:** built with `git merge-tree`, with no conflict:
  - HEAD + #77 → tree `ecef7c2`;
  - a synthetic commit `5338dfb` with no ref;
  - + #86 → tree `60906d6`.

  It was exported with `git archive` to a temp folder outside the repo, and every run below used it.
- **Added (untracked):**
  - `checks/yen-legacy-extras-admin-focus-review-20261210.md`: the report;
  - `checks/yen-legacy-focus-review/README.md`;
  - `checks/yen-legacy-focus-review/admin-focus-review.browser.mjs`: a new review harness, Node built-ins only;
  - `checks/yen-legacy-focus-review/baseline-harness/`: the existing `pr86-accessibility` harness, unchanged, with `--out`;
  - `checks/yen-legacy-focus-review/results/{main,text-200,extra}/`;
  - this entry.
- **Not changed:**
  - product source, contracts, mock, seed, tests and helpers of anyone;
  - `checks/pr86-accessibility/results/`;
  - root `AI-LOG.md`/`brief.md`.
- **Checks run by the assistant (Claude Code), on the combined tree:**
  - Server tests: the legacy-extras, `R2-PO36-bookings-admin` and `integration-po36-admin-customer` files passed **19/19** TAP tests.
  - Control: the new legacy test on HEAD's server without `f5c34b2` gave **0/2**, failing on the exact extras.
  - Strict contracts on Express with `--only`: bookings-admin **12/12**, conversations-admin **8/8**, conversations-customer **19/19**.
  - Existing Admin harness: **335/335**.
  - New harness: main **49/49**, text-200 (Chrome font size 32 px) **49/49**, extra **28/29**.
  - Nu 26.12.9 on 43 documents: 0 errors and 0 warnings.
  - `npm run check`: passed.
  - Setup for every run: fresh seed with Express stopped, random JWT secret, no gateway and no SMTP.
- **Not my checks:**
  - Vy's 11/11 in review #84 on `a8f6a80`;
  - GitHub CI 650/650 on `aeffe7c`;
  - Codex's check of the heads.
- **Findings:**
  - **F1, #86.** A focus target set before the request takes focus back after it. This is the one failing check of `extra`. A message for Yến is drafted in the report, not sent.
  - **F2, minor.** After a send the focus goes to the whole chat log, and wide screens show no status text.
  - **F3, pre-existing.** Focus is lost after a failed send or create.
  - **F4, nit.**
  - **#77:** no defect found.
- **Went wrong (assistant):**
  1. The first control run lacked `mock/data` in the copy. The seed failed with ENOENT, so it was not counted.
  2. The first `--run extra` sent Linh's request with both `packageId` and `shootType`. The API answered 400 and the proposal stayed accepted, so Tạo booking created a booking in that run. I caught it from the failing check. I fixed the body and added a guard before Tạo booking, then reran from a fresh seed; the output was replaced.
  3. ESLint `eqeqeq` in the harness. Fixed after the runs, together with Prettier formatting; no check changed meaning.
- **Environment at the end:**
  - Express, preview and Chrome are stopped; ports 3001, 5199 and 9333 are free.
  - Container `gradstudio-hang-pg17-test` is stopped again, as it was at the start; it had no other session.
  - The temp tree, builds and uploads are in the session scratchpad.
- **Not run:**
  - the full server suite, the full PA3/PA4 runners and CI on the combined tree;
  - a screen reader, a person reading the Accessibility pane, other browsers and touch;
  - the focus-steal case for `booked()`.
