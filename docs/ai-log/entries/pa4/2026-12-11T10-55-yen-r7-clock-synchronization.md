### 2026-12-11 10:55 — Yến — R7 clock synchronization

- **Who / Tool:** Yến; OpenAI Codex (GPT-6.1-sol, execution-session metadata). All checks below were performed by the assistant, not by a human reviewer.
- **Request:** See the verbatim prompt in [the brief](../../../brief/entries/pa4/2026-12-11T10-34-yen-r7-clock-synchronization.md). Only this execution prompt was captured; no orchestration history.
- **Starting state / SHA:** Clean existing worktree D:/Temp/gs-yen-bookings, yen/bookings-admin. Fetched and verified published #77 c0ce3490ec1b26f3d506f0e7f2b992bc49dfd894, source 8a4602e, original regression commit 60f7b7b. Brief committed separately at 1801e56 before changes. The probe used the test/source from this published tree (plus the brief), not Hằng's unavailable local integration 5a9d40d.
- **Changed:** Test-only synchronization at f3c80e8bd60cdcc873649425efb5d243d5f63a73 in server/test/R7-admin-payment-expiry.test.js. The user explicitly authorized this narrow exception to the committed-test immutability rule, if PostgreSQL could pass the deadline before Node did. No product source, contract, seed, shared helper, HTTP/payment expectation, skip or retry-to-green change. A dated Update is appended to the previous audit entry to clarify the earlier precision claim.
- **Rejected:** None from the user/review in this turn. Did not replace Hằng's failed integration result with isolated green runs, did not claim access to 5a9d40d, and did not broaden the synchronization change to shared fixtures.
- **Went wrong → caught by → correction:**
  - The previous test used a PostgreSQL-only wait followed by an assertion against new Date(deadline), truncating its microseconds. Caught by Hằng's comment 7608524281 (reported full-suite setup failure) and this assistant's precision-preserving probe (2/30 unsafe exits). Corrected only local test synchronization, with both-clock observations and a monotonic timeout.
  - The first private old-source copy contained server/ but lacked mock/data preview files required by seeding. All three filtered tests failed ENOENT before reaching HTTP/expiry. Inspecting failure messages caught the invalid comparison; those failures are excluded as regression evidence. Added mock/data from the same old commit, then reran after the main suite so database writers never overlapped. The corrected outcome is recorded below.
  - A shell log lookup initially used a path relative to server/ instead of the worktree root. Corrected the path; no test result was inferred from that failed lookup.

Evidence and limits

Hằng reported, on unpublished 5a9d40d, Node 22.20.0 / PostgreSQL 17.11 / Windows: full suite 679/680, with the cancel/deposit setup assertion `Node actual clock also passed before release` failing; 86/86 related tests and three separate 21/21 file runs. Those are Hằng's results, not independently reproduced here. No failed-run clock values were available from that report.

Local environment: Windows 10.0.26300, portable Node 22.24.0, PostgreSQL 17.11 (Debian 17.11-1.pgdg13+2) in existing gradstudio-pg. Explicit DATABASE_URL=postgres://postgres@localhost:5432/gradstudio_yen_bk_test for every database run. Docker Desktop was initially stopped; started it and the existing gradstudio-pg/gradstudio-mail containers, without recreating them. APP_NOW stays the October business clock; synchronization observes actual Node and PostgreSQL clocks.

Before correction: 30 predetermined independent runs of the real cancel/deposit lock-wait HTTP test, using an ignored instrumented copy of the original test with absolute imports. The diagnostic captures Node at the original assertion location before its extra comparison query, retains PostgreSQL's timestamp text and casts both values to timestamptz in PostgreSQL. All 30 original assertions passed, but **2/30** precise comparisons found PostgreSQL past while Node remained below the original deadline:

| Run | Request transaction start UTC | Deadline UTC, original precision | PostgreSQL observation UTC | Node observation UTC | Precise result |
| --- | --- | --- | --- | --- | --- |
| 3 | 03:43:33.513733 | 03:43:34.013733 | 03:43:34.015530 | 03:43:34.013000 | PG >= deadline, Node < deadline |
| 21 | 03:44:20.138150 | 03:44:20.638150 | 03:44:20.639937 | 03:44:20.638000 | PG >= deadline, Node < deadline |

Both samples are on 11 December 2026. The request was observed blocked via pg_stat_activity and pg_blocking_pids while a separate transaction held the booking lock. The setup's deadline remained after the blocked transaction started. The original Date conversion floors 03:43:34.013733 to 03:43:34.013000, hiding run 3's remaining 733 microseconds; similarly run 21 hides 150 microseconds. These observations establish the authorized condition and a precision gap. They do **not** reproduce Hằng's exact assertion failure, prove the physical source of clock skew/resolution, or establish a product bug. Three isolated greens cannot explain away her integration failure.

Correction: a file-local wait polls both clock observations, with a 2-second performance.now() timeout. PostgreSQL compares Node's captured ISO value and clock_timestamp() to the original deadline using timestamptz, preserving the stored microseconds. Return requires both >= deadline; timeout prints deadline and both final observations. Polling uses a conditional 5 ms interval, not a fixed assumed release delay. Before waiting, SQL confirms the request transaction started before deadline and both observed clocks were still before it. Logging occurs before the final assertions/release. The callback retains the booking lock; pending HTTP request cleanup remains in finally. HTTP assertions and persisted payment failure assertions are unchanged.

Checks

| Check / command | Actual result |
| --- | --- |
| Original cancel/deposit HTTP probe on published-tree source, 30 runs | 30 assertions pass, 0 test failures; 2 precise clock-condition mismatches as above |
| Corrected three lock-wait cases, --test-concurrency=1 --test-name-pattern='persists expiry after waiting' | 10 planned rounds per case, 30/30; 0 failed rounds, no retry/skip. Parsed all 30 logs: PG and Node flags both true |
| Corrected full R7-admin-payment-expiry.test.js, --test-concurrency=1 | 21/21, 14.355 s; 0 fail/cancel/skip/todo |
| Private copy from git archive 60f7b7b server/ plus mock/data, with only corrected test copied in | 0/3 pass, all three fail at persisted expiry (stored pending versus expected failed), 4.535 s; no setup assertion failure |
| npm ci --ignore-scripts; npm test -- --test-concurrency=1 in server | 673/673, 84 suites, 387.537 s, 0 fail/cancel/skip/todo; local elapsed time exceeds 5 minutes, as in the previous Windows run |
| npm run check | Passed before brief and test commits; repeated for final documentation |
| Root npm test | 224/224, 56.248 s |
| Client build with ignored outDir | Exit 0, existing chunk-size warning |
| Fresh mock, run-mock-contract.mjs on own port 3191 | 162/162 |
| PA4 strict runner with fresh seed/host per file | 174/175 examples, 13/14 files; only known binary gallery.md:443; bookings-admin 12/12; no source/checker change |
| Product source / shared helper / contract / seed diff from c0ce349 | Empty |

Private-copy evidence is counted only after fixtures were corrected. That copy lives inside ignored coverage/sync-old-tree and uses the same isolated _test database sequentially. Its source is before 8a4602e; the modified test is byte-for-byte the committed synchronization fix. No branch checkout or history rewrite was needed. Evidence logs and runners remain ignored under coverage/sync-*; the reviewable change is the single test diff at f3c80e8.

- **Not checked yet / remaining:** The unpublished 5a9d40d integration tree and its full-suite failure were not reproduced locally. Ask Hằng to fetch the exact new published head and rerun the integrated full suite. No actual timeout occurred in the planned 30 corrected cases, and no machine clock was changed. CI for the upcoming push will be read and reported separately on #77; it is not claimed green here. The known gallery.md:443 binary checker issue belongs to Vy/Hằng and is not changed.
- **Cleanup / handoff:** Close all HTTP/mock processes opened for these runs; leave Docker and shared containers running. Commit this log, normal push to the existing Draft #77, then comment tagging @TrucHang676 and @NhatVy177 with the fix SHA, actual head/CI and the explicit request to rerun Hằng's integrated full suite. No ready-for-review or merge action is authorized.
