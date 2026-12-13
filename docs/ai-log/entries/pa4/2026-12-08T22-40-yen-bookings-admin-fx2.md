### 2026-12-08 22:40 — Yến — Bookings admin fixes after the second code review

- **Who / Tool:** Trần Kim Yến · Claude Code, Claude Opus 5.5.
- **Request:** [Brief of this turn](../../../brief/entries/pa4/2026-12-08T22-24-yen-bookings-admin-fx2.md), commit `5411b2f`. It asks for the review records, the A-2 fix in `BACKEND.md`, the A-1 mock fix only if option (a) was chosen, the checks, this log, a push and a CI report. When asked about A-1, Yến replied in chat that Vy asked her to decide, and asked Claude Code to choose the best option and leave a comment for Vy on the pull request.
- **Changed:**
  - `f389c3b` copies the second code review records `2026-12-08T21-56-yen-review-bookings-admin-code.md` into `docs/brief/entries/pa4/` and `docs/ai-log/entries/pa4/`. `cmp` shows both identical to the files in `D:\Temp\gs-yen-review-out\vong-2\A\`.
  - `83b8ed9` (A-2) extends the R7 row of `BACKEND.md`: a `Chờ thanh toán` attempt with a real gateway deadline locks only while `gateway_expires_at` is ahead on the actual clock, and `isExpired`/`expirePayments` let the change through after it. The row now also lists the four test names of `server/test/R7-gateway-expiry.test.js`. A script checked that each name matches the test file.
  - No code, test, contract, seed, migration, `mock/`, `checks/` or `ci.yml` file changed.
- **Rejected:** Option (a) of A-1, fixing the PA#3 mock data so that its first state matches the PA#4 seed. Two findings rule it out:
  1. Eleven files in `mock/test/` create GS-1024 from `conv-linh-1024` (49 references). If GS-1024 already existed, the Mock tests step would fail, and fixing it would mean editing other members' tests.
  2. `conversations-admin.md:238` runs after `bookings-admin.md` in the same mock sequence, and it needs `conv-offer-accepted` without a booking. The new creation example books that conversation, so no starting data can satisfy both files.

  Option (c), restoring the PA#3 examples, would break the contract on Express, where the grader runs it.
- **Chosen:** Option (b), proposed to Vy as a comment on PR #77 because she owns `checks/`. It reuses the substitution the runner already makes for `payments.md`: keep the PA#3 version of `bookings-admin.md` (as on `main`) at `docs/api/mock/bookings-admin.md`, and let `checks/run-mock-contract.mjs` copy it over `bookings-admin.md` in the mock view, as it does for `mock/payments.md`. This was tried in a scratch copy outside the repository (`git archive HEAD` plus those two changes), against a fresh mock on port 3201: 162/162 examples, 0 FAIL, exit 0. None of that is committed.
- **Went wrong → caught by → corrected:** The first scratch run stopped with `ENOENT` because the copy lacked `FRONTEND.md`, `BACKEND.md` and `mock/data`. Adding them fixed it. The first full `npm test` run filtered for TAP lines and printed no counts, so the suite ran a second time to record the summary below. The brief file is named 22:24, but its commit time is 22:23.
- **Checks:** On `83b8ed9`:

| Check | Real result |
| --- | --- |
| `server/`: `npm ci --ignore-scripts` | Installed, 0 vulnerabilities |
| `npm test` on `gradstudio_yen_bk_test` | 294 tests, 294 pass, 0 fail, cancelled, skipped or todo, 141.5 s (143 s wall). No `.only`, `.skip` or `todo` in `server/test/` |
| Fresh seed, `npm start` on 3101, `contract-check --only bookings-admin.md` | 11/11, 0 FAIL |
| Reseed, the same with `--strict-values` | 11/11, 0 FAIL |
| `node checks/run-mock-contract.mjs` on a fresh mock (port 3201) | 124/162, **38 FAIL**, exit 1. The first failure is `bookings-admin.md:206`, the same list as CI |
| Root `npm run check` | Prettier and ESLint passed, exit 0 |

  The servers on 3101 and 3201 were stopped; ports 3001, 3101, 3201 and 5173 are free.
- **Not checked yet:**
  - CI on the pushed commit: the Contract check step stays red with 38 FAIL until Vy applies option (b) or another fix to `checks/`, so Mock tests, Client build and Server tests are still skipped. The pull request stays a draft.
  - A-3 and A-4 are left for later, as the brief says.
