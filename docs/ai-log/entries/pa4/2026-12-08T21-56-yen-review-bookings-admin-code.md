### 2026-12-08 21:56 — Yến — Review of bookings admin code (WG-43 lane A)

- **Who / Tool:** Trần Kim Yến · Claude Code, Claude Opus 5.5.
- **Request:** [Review prompt, round 2 of WG-43](../../../brief/entries/pa4/2026-12-08T21-56-yen-review-bookings-admin-code.md): check Codex's code on `yen/bookings-admin` at `12d2a4b` (pushed, draft PR #77). That covers the code commit `dfe85f3`, the regression test `e6b5d13`, the fix `eb543b3` and the AI-LOG `12d2a4b`.
- **Changed:** No code changed; findings in the review handed to Codex (`D:\Temp\gs-yen-review-out\vong-2\REVIEW-WG-43.md`, lane A: A-1 to A-6).
- **Rejected:** Nothing was proposed for the repository. The review rejects nothing in the code. It asks for the R7 row of `BACKEND.md` to be updated (A-2).
- **Went wrong → caught by → told it:** The contract commit `e141fe0`, which followed the reviewer's own round-one suggestion A-8, moved the `bookings-admin.md` examples to the PA#4 seed. That broke the CI step that runs every contract on one PA#3 mock sequence. It was caught by re-running `checks/run-mock-contract.mjs` locally (38 FAIL, the same list as the CI run of PR #77), and it is reported as blocker A-1. The fix needs a decision between Yến and Vy. In the review run itself, the first manual probe run left a stray server on port 3201; it was killed by port and the probes were re-run.
- **Checks:**
  - **History:** Only `5ddacdc` and `e6b5d13` touch `server/test`. `git diff 5ddacdc 12d2a4b` on the three older test files is empty. The code touches only the four `bookings-admin.js` files and two lines in `routes/index.js`.
  - **Red runs:** At `5ddacdc`, R2 and R7: 23 tests, 23 failed (22 with 404; 1 with 500 from the review database's newer schema). At `e6b5d13` with the old code, `R7-gateway-expiry`: 2 of 4 red, as the AI-LOG says.
  - **Full test run:** `npm ci --ignore-scripts`, then `npm test` on `gradstudio_yen_cr_test` at `12d2a4b`: 294 tests, 294 passed, in 142.6 s.
  - **Contract:** On a freshly seeded `gradstudio_yen_cr`, port 3201: `--only bookings-admin.md` gave 11/11, with and without `--strict-values`.
  - **CI step on the mock:** 38 FAIL at `12d2a4b`, 0 on `main` `6a0a1a1`. `gh pr checks 77`: job `gates` failed at Contract check, so Server tests were skipped.
  - **Manual requests:** `scripts/a.mjs` with real demo logins checked R2, R7, the final-file link, S1 strings in body, path and query, and S4 for linh, customer2, staff3 and superadmin: 76/76 OK. `GET /api/admin/bookings/%ZZ` still answers 500 (V-1, Vy's error handler).
  - **Code reading:** The code calls the shared functions and runs its writes in `inTransaction` with `FOR UPDATE`. Unknown body fields are rejected, and `process.env` is read only in `config.js`. The expire condition copies SQL from the payments repository (A-3).
  - **Interface:** API on 3001 behind a proxy that sends only `/api/catalogue` to the PA#3 mock, and Vite on 5173. `/admin/booking`, the detail page, reschedule (clash and success), cancel (keep, then confirm) and the final-file link all passed at 1280 and 360. Screenshots `A-01` to `A-08` are in `vong-2\anh\`.
  - **Trial merges (not committed):** A + B: 331/331 in 149.4 s. The only conflict is the import block of `routes/index.js`.
  - **Not done:** a green CI run of this code, timing on the grader's one-CPU image, and a fresh `npm run check` (CI showed Format and Lint green).
  - **Cleanup:** All servers stopped. The review worktree is clean, and Codex's worktrees are unchanged.
