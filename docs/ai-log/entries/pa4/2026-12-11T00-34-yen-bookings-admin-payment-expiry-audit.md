### 2026-12-11 00:34 — Yến — Bookings Admin payment expiry audit

- **Who / Tool:** Yến; OpenAI Codex (GPT-6.1-sol, confirmed from the execution session metadata). PostgreSQL query review also used the local supabase-postgres-best-practices skill, specifically short transactions and consistent lock ordering. These are assistant checks, not a human acceptance session.
- **Request:** See [the verbatim execution prompt](../../../brief/entries/pa4/2026-12-11T00-11-yen-bookings-admin-payment-expiry-audit.md). No orchestration-session conversation was copied.
- **Starting state:** Clean worktree on yen/bookings-admin, local and published #77 at 7503ebfa94cb0902bba904cffeb307304c8eef7e. Fetched #84 was 7d945ffed266e9f2ed2a0d7e9045bf84a65113a7, exactly Vy's review 6284419875; Git ancestry confirmed it includes 7503ebf and #86 4d2495d. No local files needed preservation. Docker Desktop was initially stopped; started it and the existing gradstudio-pg and gradstudio-mail containers, without recreating or stopping them.
- **Changed:** Brief 7063d17; integration merge 83b01c3; new regression file server/test/R7-admin-payment-expiry.test.js committed red at 60f7b7b; source fix 8a4602e6e7e41cb893aa945370bf972d7f36b15e. Source changes are confined to server/src/services/bookings-admin.js and server/src/repositories/bookings-admin.js. No contract, seed, existing test, shared helper, settlement, mock or checker edit. No test diff after 60f7b7b. Existing main is an ancestor of the integrated head.
- **SHA checked:** Existing behavior was tested on integration source 83b01c3, then reproduced by checking out the actual test commit 60f7b7b. Fixed source and all local gates were checked on 8a4602e6e7e41cb893aa945370bf972d7f36b15e. Returned to yen/bookings-admin after both temporary detached checkouts. This log is documentation added after those checks.
- **Rejected:** None. No reviewer/user proposal was rejected in this turn. No out-of-scope checker or gallery workaround was introduced.
- **Went wrong → caught by → correction:**
  - Existing Admin expiry used PostgreSQL CURRENT_TIMESTAMP in its UPDATE but a later new Date() in its decision/response. The HTTP lock-wait audit caught a 200 mutation with a persisted pending payment. Tests at 60f7b7b caught this before source changed; 8a4602e passes one post-lock actual time into the shared paymentExpired policy and persists those expired IDs in the same transaction.
  - Existing Admin expiry ignored a trusted legacy VNPay URL and its live-payment message used the old business deadline. HTTP audits caught false 409 refusals and misleading dates. The fix reuses paymentExpired/gatewayDeadline, including the read-only fallback, and leaves gateway metadata unchanged.
  - The first uncommitted test draft attempted to open a remaining payment without shoot completion. The success-control POST returned 409, so that run was rejected as bug evidence. Reading the current payment and shoot rules caught the invalid setup. Before committing the new file, cancellation's remaining setup was corrected to shootDone plus photosChosen; rescheduling payment-lock tests use deposit attempts because a completed shoot is refused before its payment guard. No committed test was edited.
  - An optional strict PA3 diagnostic was initially run against the already-mutated mock from a previous complete run, yielding 53 failures. That run is invalid as a fresh-seed comparison. Restarted the mock and reran: 160/162, only the two existing strict diagnostics below. Normal PA3 ran on a fresh mock and passed 162/162.
  - An initial related-test command guessed R7-gateway-deadline.test.js; Node silently omitted the nonexistent path and ran 37 tests. File discovery caught the omission. Corrected to R7-gateway-expiry.test.js and reran all three actual files: 41/41.
  - The first ignored AI-LOG draft lost Vietnamese characters when piped through PowerShell's default ASCII output encoding. Reading the draft caught this before it was committed. Rewrote those characters in UTF-8 and used file-based text for the published log and GitHub comment.
  - Reading the active session with exclusive file sharing failed while creating the brief. Retried with read sharing and recovered the exact user message before the brief commit. No substitute prompt was invented.

Audit trace and expected behavior

Authentication, role, query/path/body validation precede the service. Each endpoint opens a transaction and locks the booking with SELECT * FROM bookings WHERE code = $1 FOR UPDATE. Facts and payments are read on that same client after the lock. Reschedule checks milestone shape, status and shoot state before payment eligibility; cancellation checks its allowed booking transition. APP_NOW is read after the booking lock. Previously expirePayments used the transaction-start timestamp in PostgreSQL; the subsequent Node filter could see an expired real deadline and allow the write without persisting its failure. Both paths committed that inconsistent state. Legacy null gateway_expires_at was not checked against the URL at all.

The fix captures new Date() in assertNoLivePayment after the booking lock. The repository and service use that identical actual time with paymentExpired; the repository's parameterized UPDATE changes only expired pending IDs for the locked booking, setting settled_at to expires_at. No SQL implicit clock remains in this path. The live refusal displays gatewayDeadline or the business expires_at for an unlinked seed attempt. The read-only booking formatter also delegates to that policy. Existing booking-first lock order is retained, no external call is added to the transaction. Payment settlement is unchanged: verified receivedAt captured before its lock is still passed to paymentExpired.

Contract basis: bookings-admin.md, Payment lock for schedule and cancel (PO 20–21), requires checking at write time, releasing an expired unresolved attempt as Thất bại and naming the actual local deadline. payments.md, Payment object and deadlines, defines business versus actual gateway clocks, >= expiry and trusted read-only legacy URL fallback. Existing shoot rules forbid rescheduling after the shoot starts/completes. No contract change was needed.

| Scenario | Old HTTP and data | Fixed HTTP and data |
| --- | --- | --- |
| Live linked attempt | 409 INVALID_STATUS; all compared tables unchanged | Same, correct local gateway deadline; unchanged |
| Exactly equal business expires_at | 200; payment Thất bại, settled_at = expires_at | Same |
| Gateway deadline already past before transaction | 200; payment Thất bại | Same |
| Exactly equal captured gateway clock | 200 but DB payment Chờ thanh toán, settled_at null; response displayed Thất bại | 200; DB and response Thất bại, settled_at = expires_at |
| Request waits across actual gateway deadline | 200; schedule/cancellation committed but DB payment Chờ thanh toán, response Thất bại | 200; requested mutation and persisted payment failure commit together |
| Legacy URL expired, metadata null | 409 INVALID_STATUS; pending, unchanged; message incorrectly says 14:15 ngày 23/10/2026 | 200; Thất bại; metadata remains null |
| Legacy URL live, metadata null | 409 but message uses 14:15 ngày 23/10/2026 | 409 with URL deadline, unchanged; fixture deadline is 09:00 ngày 01/12/2099 |

Every row above was exercised for schedule/deposit, cancel/deposit and cancel/remaining. A successful schedule moves GS-1024 to 25/10/2026 13:00–14:00 (Mai), 14:00–16:00 (Tuấn, Phòng B), retaining Chờ cọc 30% for an unpaid deposit. A successful cancel changes its original waiting/booked status to Đã hủy. All refusals compare bookings, booking_items, payments, conversations, jobs and reminders before and after the actual HTTP request. The exact gateway equality test uses node:test's Date-only mock, leaving PostgreSQL's clock untouched; this is a controlled boundary and clock-disagreement test, not a claim of hitting an exact real wall-clock tick. The lock-wait cases do not mock time.

Observed real lock-wait evidence from the red run (separate holder transaction, pg_stat_activity Lock plus pg_blocking_pids, request already blocked before deadline; holder released only after PostgreSQL and Node passed the deadline):

- schedule: request PID 184, transaction started 2026-12-10 17:20:48.035827+00; deadline 2026-12-10 17:20:48.535827+00; actual PostgreSQL observation 2026-12-10 17:20:48.547714+00.
- cancel: request PID 181, transaction started 2026-12-10 17:20:51.349576+00; deadline 2026-12-10 17:20:51.849576+00; actual PostgreSQL observation 2026-12-10 17:20:51.853269+00.
- cancel: request PID 181, transaction started 2026-12-10 17:20:54.573155+00; deadline 2026-12-10 17:20:55.073155+00; actual PostgreSQL observation 2026-12-10 17:20:55.0752+00.

The same deterministic setup passes after the fix. Its transaction is always released and each pending request awaited, including on test setup failure.

Additional signed-URL audit: ran four supplementary HTTP cases on 60f7b7b and again on 8a4602e. Original live checkout URLs had valid HMAC; expired legacy fixtures were re-signed with the test merchant key after setting a valid create/expire order (1 December 08:45–09:00). Both independent signature checks passed. These are locally signed offline fixtures, not real sandbox transactions. Old source returned 409 for both expired cases with no data mutation. Fixed source returned 200: schedule stayed Chờ cọc 30%, cancel became Đã hủy; payment became Thất bại, settled_at 2026-10-23T07:15:00.000Z, gateway_expires_at stayed null. Both live controls returned 409 unchanged, now naming 00:46 ngày 11/12/2026 instead of the old October deadline. Evidence is in ignored coverage/expiry-signed-legacy-{baseline,fixed}.log; the committed HTTP regression file is the reproducible review artifact.

Checks and self-review

All PostgreSQL commands used DATABASE_URL=postgres://postgres@localhost:5432/gradstudio_yen_bk_test. Tests open one HTTP server per file and reseed before each mutation test. Executed test processes use the portable Node 22.24.0; npm's launcher is the host installation. No external sandbox settlement was sent.

| Command/check | Actual result | Assessment |
| --- | --- | --- |
| npm ci --ignore-scripts in server, baseline npm test | 652/652, 362.021 s, 0 skip/todo/cancel | Passed; local elapsed time exceeds the brief's 5-minute target before this patch too |
| node --test test/R7-admin-payment-expiry.test.js on old source | 21 tests, 9 pass, 12 fail, 11.322 s | Required red: gateway equality, post-lock persistence, expired legacy refusal and live legacy message, for each applicable operation/type |
| Checkout 60f7b7b and rerun that file | 9/21 pass, same 12 failures, 13.299 s | Red commit verified; returned to branch |
| Related files R7-admin-payment-expiry, R7-change-cancel, R7-gateway-expiry | 41/41, 24.307 s | Passed, no skip/todo/cancel |
| Final npm ci --ignore-scripts then npm test in server | 673/673, 364.548 s, 84 suites, 0 skip/todo/cancel | Passed functionally; same local runtime limitation |
| npm ci at root; npm run check | Passed; repeated before brief/test/source commits and before log handoff | Passed |
| npm test at root on fixed source | 224/224, 55.903 s | Passed |
| npm ci --prefix client; npm --prefix client run build -- --outDir ../node_modules/.cache/expiry-build | Exit 0; Vite build passed, existing chunk-size warning | Passed; no tracked dist edit |
| node --test checks/*.test.mjs on Windows | 6/7; SIGTERM assertion receives null | Existing platform limitation; baseline Ubuntu CI at 7d945ff is 7/7 |
| Fresh mock, node checks/run-mock-contract.mjs --base http://localhost:3191 | 162/162 | Passed |
| Optional fresh mock strict-values diagnostic | 160/162; availability.md:249, gallery.md:420 | Existing strict diagnostics, not the CI normal-mode gate |
| npm run seed twice | Same normalized full-table and sequence digest 0a57e871c0dbc26bc8f160e3e29a89bbad738f2b541423a771da40203b974d98 | Passed; bcrypt salts excluded only after verifying demo1234 for each user on each run |
| node checks/run-server-contract.mjs --only bookings-admin.md --output coverage/expiry-bookings-contract.json | 12/12, strict-values, reset/seed/new host before file | Passed |
| node checks/run-server-contract.mjs --output coverage/expiry-pa4-contract.json | 174/175 examples, 13/14 files, strict-values, reset/seed/new host before every file | Existing binary gallery.md:443 only, HTTP 200; no new failure versus reviewed #84 |
| git diff 60f7b7b..HEAD -- server/test | Empty | Passed; test unchanged after commit |
| skip/only/todo scan in server/test | No disabled/focused test definition | Passed |
| Shared settlement and helper diff | None in the source fix | Passed; pre-lock received-time policy retained |

Pre-commit self-review: expected 200/409 codes, INVALID_STATUS and Vietnamese message follow the contracts above; business and real gateway clocks are deliberately distinct; expiry metadata is not repaired by reads/writes; money and status policies are not reimplemented; each regression includes a real successful POST /api/payments (201); actual stored failure is asserted, preventing a false pass from response-only formatting; refusal compares whole relevant tables; completed-shoot remaining eligibility is respected. No speculative error-detail key or unsupported endpoint expectation was added. Existing R7 files and the entire old suite were read/run as compatibility checks.

New test names (all committed at 60f7b7b):

- R7 Admin schedule deposit refuses a live gateway attempt without changing data
- R7 Admin schedule deposit expires exactly at the business deadline
- R7 Admin schedule deposit expires a gateway attempt already past its actual deadline
- R7 Admin schedule deposit expires exactly at the captured gateway deadline
- R7 Admin schedule deposit persists expiry after waiting across the gateway deadline
- R7 Admin schedule deposit expires a legacy attempt using its trusted VNPay URL
- R7 Admin schedule deposit refuses a live legacy URL without changing data
- R7 Admin cancel deposit refuses a live gateway attempt without changing data
- R7 Admin cancel deposit expires exactly at the business deadline
- R7 Admin cancel deposit expires a gateway attempt already past its actual deadline
- R7 Admin cancel deposit expires exactly at the captured gateway deadline
- R7 Admin cancel deposit persists expiry after waiting across the gateway deadline
- R7 Admin cancel deposit expires a legacy attempt using its trusted VNPay URL
- R7 Admin cancel deposit refuses a live legacy URL without changing data
- R7 Admin cancel remaining refuses a live gateway attempt without changing data
- R7 Admin cancel remaining expires exactly at the business deadline
- R7 Admin cancel remaining expires a gateway attempt already past its actual deadline
- R7 Admin cancel remaining expires exactly at the captured gateway deadline
- R7 Admin cancel remaining persists expiry after waiting across the gateway deadline
- R7 Admin cancel remaining expires a legacy attempt using its trusted VNPay URL
- R7 Admin cancel remaining refuses a live legacy URL without changing data

- **CI baseline actually read:** #84 run [48585957060](https://github.com/NhatVy177/grad-studio/actions/runs/48585957060), head 7d945ffed266e9f2ed2a0d7e9045bf84a65113a7. Gates success (runner tests 7/7, root 224/224); backend server 652/652, failing step PA4 Express contracts with fresh seed and server per file, only gallery.md:443. Local fixed-source PA4 matches that failure set.
- **Not checked yet / remaining:** CI for the new published head is unavailable before this log commit; it will be checked after the authorized normal push and reported separately on PR #77 with the exact head/link. Draft remains required. The shared binary gallery/checker decision belongs to Vy/Hằng and is not changed. Local Windows runner signal assertion and the >5-minute Windows server runtime remain documented. No live gateway purchase, user browser acceptance, changed machine clocks or actual deployed pre-migration record was claimed. The actual lock-wait test and signed local legacy audit establish the two endpoint behaviors within this scope.
- **Cleanup:** HTTP test/audit hosts and mock child hosts opened for these checks were closed. Docker and shared containers are left running. No .env, uploads, coverage evidence, node_modules or dist is staged. The final log is committed, then normal push and GitHub handoff are explicitly authorized by this execution prompt.

- **Update (2026-12-11):** Self-review before push caught an overly broad SHA sentence above. PA3 normal/strict and Windows runner-unit diagnostics ran earlier on integration source 83b01c3 with the new test draft untracked, not literally at commit 8a4602e. Their mock/checker files are unchanged between those trees. The full fixed server suite, final root check/tests/build, seed comparison, signed-URL fixed audit and PA4 strict checks ran on 8a4602e. The earlier results and baseline comparisons remain valid; this line corrects their execution timing without rewriting the original entry.

- **Update (2026-12-11):** The pre-push fetch observed origin/main advancing from 4239197 to 1ace55b (#87, shared Admin notification UI). The main-ancestry statement above refers to 4239197 at the integration audit, not the newly published 1ace55b. The explicitly audited integration baseline remains #84 at 7d945ff; no additional shared client changes were merged during this server audit. Published #77 remained 7503ebf and #84 remained 7d945ff before push.

- **Update (2026-12-11):** Hằng reported a lock-wait setup assertion failure in comment 7608524281 on her unpublished integration 5a9d40d. This turn's 30 instrumented cancel/deposit runs on the published #77 source had no assertion failures, but original-precision SQL comparisons found 2 PostgreSQL-past/Node-before exits hidden by Date(deadline) truncation. Thus the earlier assertion did not guarantee both clocks passed the original microsecond deadline. Yến explicitly authorized correcting only this synchronization in the committed test; f3c80e8 waits for both clocks with a monotonic timeout. Ten rounds per wait case (30/30) and the full published-tree suite (673/673) pass; the corrected wait still produces three persisted-expiry failures against source 60f7b7b. These checks do not reproduce or replace Hằng's 679/680 result on her unavailable tree.
