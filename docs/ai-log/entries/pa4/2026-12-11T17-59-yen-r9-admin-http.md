### 2026-12-11 17:59 — Yến — R9 Admin HTTP integration

- **Who / Tool:** Yến; OpenAI Codex (GPT-6.1-sol, read from execution-session metadata). All checks are assistant-executed; no human acceptance is claimed.
- **Request:** See [the verbatim execution prompt](../../../brief/entries/pa4/2026-12-11T17-46-yen-r9-admin-http.md). No orchestration-session history was included.
- **Base / branch:** #84 was open, unmerged, with head 1a01e62873d93edc6ba41e574c43bf34fecf96f9 on hang/pa4-staff-gallery-api. Main was 1ace55b6a31abda883b072bff6515f0f76e6b971. Confirmed both using GitHub and ls-remote, fetched the integration head, and created D:/Temp/gs-yen-r9-admin-http on yen/r9-admin-http from that exact SHA. The original yen/bookings-admin worktree was clean and its tracked files were left unchanged. The task PR targets hang/pa4-staff-gallery-api, as explicitly requested, so its diff contains only R9 coverage and this turn's logs.
- **Changed:** Brief a6fc8e2 committed before editing tests. Integration coverage c614acbe4734c775db82c0b9b3f81ed4fdf34f6e appends two tests and their fixture setup to server/test/R9-reminder-mail.test.js (126 additions, zero deletions). Reuses that file's existing SMTP receiver, MIME decoder and real npm run reminders subprocess. Existing tests/expectations, product source, shared helpers, contract, seed and dependencies are unchanged.
- **Classification:** Both tests passed on their first run against the existing integration implementation. This is integration coverage for PA4 10b, not a red-test/product-fix sequence. No product defect was established and no source-fix SHA exists.
- **Rejected:** None. No user/reviewer proposal was rejected. No artificial failure, skipped assertion or contract/seed adjustment was introduced.
- **Went wrong → caught by → correction:**
  - Initial file lookup guessed R9-reminders.test.js, which does not exist. The failed read and rg file listing identified R9-reminder-mail.test.js; read the correct test before editing.
  - Fetching #84 downloaded a large pack (the current tree had over 100 MB of new screenshot blobs missing locally). Started a redundant fetch while diagnosing the delay, then terminated only its verified process tree; later restarted the original fetch with HTTP/1.1 and waited for completion. No Git history, shared files or refs were fabricated, and no worktree was created from the stale head. GitHub API and ls-remote independently confirmed the intended SHA before checkout.
  - The first createdb command ran while the existing PostgreSQL container was starting and was refused. Waited for readiness and reran createdb successfully; no database was deleted and no test ran before readiness.

Environment and isolation

Windows 10.0.26300, Node 22.24.0 for test/script execution, PostgreSQL 17.11 (Debian 17.11-1.pgdg13+2). Installed root tools with npm ci and server dependencies with npm ci --ignore-scripts in the new worktree. Created only gradstudio_yen_r9_http_test, and explicitly set DATABASE_URL=postgres://postgres@localhost:5432/gradstudio_yen_r9_http_test for every test. Local server/.env was generated from .env.example with a fresh random JWT secret and PORT=3111; it is not committed. HTTP test host uses an ephemeral port once per file. SMTP uses the pre-existing in-process TCP test receiver on an ephemeral port, not a mock mailer or an external email service. The CLI overrides SMTP_HOST/PORT per receiver. Docker Desktop was initially stopped; started it and the existing gradstudio-pg/gradstudio-mail containers without recreating them.

The existing beforeEach reseeds the private database, books GS-1024 for Linh, and schedules its original 24 October makeup reminder for 23 October 13:00. New-test-only setup adds independent booked GS-1023 for An, arranges its initial milestones on 25 October (makeup 13:00, shoot 14:00–16:00), and schedules its original reminder for 24 October 13:00. These appointments do not overlap. The application clock for the two new tests is fixed at 23 October 12:00 and restored after each test. SQL/shared calls only arrange fixtures; both operations under assertion are real authenticated HTTP requests as Thảo. Reminder sending always invokes the actual npm run reminders command with a controlled APP_NOW.

| Flow | HTTP and SMTP/database evidence |
| --- | --- |
| Cancel GS-1024 | POST /api/admin/bookings/GS-1024/cancel returns 200 and Đã hủy. The pending reminder is replaced and remains unsent. At 23 October 13:00 the receiver has zero accepted messages. At An's independent 24 October 13:00 deadline the receiver accepts exactly one message for An/GS-1023, proving the SMTP/CLI path still works. A repeat adds none; no GS-1024 message is accepted. |
| Reschedule GS-1023 | First cancel the independent Linh booking by HTTP, then PATCH /api/admin/bookings/GS-1023/schedule returns 200, Đã đặt lịch and exactly the requested schedule: makeup 26 October 10:00–11:00, shoot 11:00–13:00 in Phòng B. The old unsent reminder is replaced; exactly one current reminder targets makeup at 26 October 10:00, due 25 October 10:00 (24 hours earlier), not the later shoot. |
| Old/new send boundaries | Run CLI at 23 October 13:00, old An deadline 24 October 13:00 and 25 October 09:59: zero messages, new reminder Chưa gửi. At exactly 25 October 10:00: one accepted SMTP message to An's seeded email, with decoded new makeup/shoot times, date and room; no cancelled booking, old date or old start times. New reminder is Đã gửi with sent_at 25 October 10:00 +07:00. Run again at that time: still one message, identical stored reminder, old/cancelled reminders still unsent. |

Contract basis: bookings-admin.md schedule/cancel rules replace pending reminders, recalculate from the earliest new milestone and drop pending cancelled reminders; reminders.md defines the default 24-hour lead, earliest makeup milestone, sending window, account/email channels and command-based delivery. These test times are within the configured sending window. No contract clarification/change was required.

Checks on test commit c614acb (subsequent commits only add documentation)

| Command | Actual result |
| --- | --- |
| node --env-file-if-exists=.env --test --test-concurrency=1 --test-name-pattern='R9 Admin HTTP' test/R9-reminder-mail.test.js | First run 2/2, 18.311 s; two further planned runs 2/2 each, 11.806 s and 13.495 s. Six new-test executions total, zero failures; first run green. |
| node --env-file-if-exists=.env --test --test-concurrency=1 test/R9-reminder-mail.test.js test/reminder-schedule.test.js test/shared-reminder-regressions.test.js | 23/23, 70.202 s, zero fail/cancel/skip/todo |
| npm test -- --test-concurrency=1 in server | 682/682, 84 suites, 435.728 s; zero fail/cancel/skip/todo. Functional pass; local elapsed time exceeds the five-minute target and is not claimed as a timing pass. |
| npm run check at root | Passed before brief and test commits; repeated before log commit. New log also checked directly by Prettier. |
| npm test at root | 224/224, 56.430 s, zero fail/cancel/skip/todo |
| Diff from base | Only appended R9 integration tests plus this turn's brief/AI-LOG. No code/contract/helper/seed/dependency edit. |

New test names:

- R9 Admin HTTP cancellation sends zero mail at the cancelled deadline while another booking still delivers
- R9 Admin HTTP reschedule replaces the old reminder and sends the new makeup time exactly once

- **CI baseline actually read:** [#84 run 48737320667](https://github.com/NhatVy177/grad-studio/actions/runs/48737320667) at 1a01e62: gates success (runner 7/7, root 224/224), server 680/680; backend fails only PA4 strict binary gallery.md:443, 13/14 contract files. This is not a failure introduced by R9 coverage. Workflow pull_request targets only main; the stacked task PR into #84 is checked by its branch's push workflow. The new pushed head's actual CI will be reported separately in the task PR comment after publication.
- **Not checked yet / scope:** No live external email delivery, Mailpit browser acceptance, client/browser layout or real gateway payment was exercised. These are automated real HTTP/SMTP/CLI integration tests with fixture-created eligible bookings. The shared binary gallery checker issue remains with Vy/Hằng. No CI outcome for the new unpublished head is invented in this entry.
- **Cleanup / handoff:** Close all Node HTTP/SMTP/CLI processes opened by the checks, leave Docker and shared containers running, keep .env/node_modules/coverage/uploads untracked. Push only yen/r9-admin-http, open a task PR into the integration base, and comment tagging Vy for review and Hằng for integration. No merge or history rewrite.
