### 2026-12-09 14:23 — Yến — PO36 booking creation

- **Who / Tool:** Trần Kim Yến, OpenAI Codex (gpt-6.1-sol).
- **Request:** [Brief](../../../brief/entries/pa4/2026-12-09T13-58-yen-bookings-admin-po36.md), commit `aad3d76`. Yến explicitly authorized test self-review and commitment without a separate test review this turn.
- **Changed:** `24d657f` merges origin/main (6dcd8c4) without conflicts. `adad5f4` defines the PO36 refusal, serialization and latest-costume-extras rules. `04bf24c` adds eight HTTP integration tests in R2-PO36-bookings-admin.test.js. `e01651c` creates bookings inside withBookableProposal, using lockedCtx.db for proposal-dependent checks, reads, inserts and assignments, and copies the latest persisted request extras with a proposal fallback for legacy threads without a request. The accepted schedule and price remain the source for the booking. BookingPanel already catches and displays err.message, so it needed no change.
- **Rejected:** None. No reviewer feedback was requested before committing this test file, as authorized.
- **Went wrong → caught by → corrected:** The first prompt-capture attempt looked for an event_msg user payload and found none; response_item user text provided the prompt. The first test draft assumed Admin conversation endpoints were registered here. Its HTTP setup returned 404. Inspection of routes/index.js confirmed PR #78 is absent. The uncommitted test was corrected to use a documented HTTP adapter calling proposeTime, as well as the shared request and answer adapters. A second fixture error assumed Premium could be shoot-only; its includesMakeup is true. The test caught that before commitment. The makeup-add case now starts with the CV package, whose includesMakeup is false and whose shoot lasts 60 minutes. No committed test was changed.
- **Test self-review before commitment (step 4):**

| Review item | Evidence and conclusion before 04bf24c |
| --- | --- |
| New file fails for intended behavior | Final red run had five failures: three expected INVALID_STATUS but received NOT_AGREED; costume add/remove received stale proposal extras. Replacement, booking-first concurrency and S4 passed. No route/setup failure remained. |
| HTTP status, error code and Vietnamese text | 409 INVALID_STATUS with exactly “Khách đã gửi yêu cầu đổi giờ” comes from the booking-side guard and new contract. Pending replacement expects 409 NOT_AGREED and “Khách chưa đồng ý giờ đề xuất.”. Creation expects 201; role refusals expect 403 FORBIDDEN. |
| Fields, money and status | created() verifies the existing Premium contract values 1,800,000 / 540,000 / 1,260,000 VND and Chờ cọc 30%. items and price compare to the accepted snapshot. extras compare to the latest allowed request, including removal. The CV fixture only prepares an invalidated agreement; its successful control booking uses Premium. |
| Shared helper semantics | Read origin/main's PO36 design, guard, lock and invalidation functions, shared PO36 tests and PO decision 36. Request adapters call the helper before persisting the request on the same locked client. Trusted costumeExtras is fixed to Thuê áo dài like Vy's adapter, never supplied by the HTTP body. |
| Serialization and success requirements | Both competing operations use HTTP. The first locked SELECT is paused on a real client; pg_stat_activity confirms the other operation waits before release. Each test includes successful HTTP assertions. Invalidation-first preserves zero bookings; booking-first preserves proposal/history and links one booking. |
| No invented public DTO expectations | Snapshot HTTP adapter exposes raw rows only for unchanged-state assertions, following Vy's test approach. Production creation responses and errors are checked against bookings-admin.md. Adapter response fields follow the shared helper contract. |
| Existing POST tests | Read R2-agreement.test.js and bookings-admin.test.js, including the historical 5ddacdc source. Their request validation, accepted snapshots, duplicate/concurrent creation, current-proposal and assignment checks stay compatible. Full red run: all 328 existing tests passed. |
| Remaining doubt | None about booking-side expectations. Admin/customer conversation endpoint integration is explicitly absent from this branch and uses test adapters. The unresolved production costume-classification source belongs to Hằng, as stated in the handoff; booking creation consumes the accepted request under the shared guard. |

- **Checks:** Codex ran these locally.

| Command or check | Actual result |
| --- | --- |
| Fetch, merge and baseline server npm test on gradstudio_yen_bk_test | Merge 24d657f without conflicts; 328/328 pass, 162.3 s |
| Full red server npm test before test commit | 336 total, 331 pass, 5 fail, 176.3 s; all 328 old tests green |
| New file after code | 8/8 pass, 5.85 s |
| Checkout 04bf24c in the existing worktree and run new file | 3 pass / 5 fail for the same codes/extras, 5.27 s; returned to yen/bookings-admin |
| Full final server npm test on restored branch | 336/336 pass, 166.0 s; zero failed/cancelled/skipped/todo |
| Fresh demo seed and contract-check --only bookings-admin.md --strict-values on 3101 | 12/12 pass |
| npm run check at root | Passed before brief, contract, test and code commits; final verification passed before this log; its formatting checked separately before commit |
| Client production build, npm --prefix client run build -- --outDir ../node_modules/.cache/po36-dist | Passed, 0.694 s; existing chunk-size warning |
| Two demo seeds with all-table snapshot comparison | Same data across 24 tables, excluding salted password hashes and the migration ledger |
| Browser A1 on Vite with production booking API on 3001 | Signed in as Thảo. The real demo DB proposal was invalidated using the shared helper with request persistence under its lock. Clicking Tạo booking on a stale accepted view displayed exactly “Khách đã gửi yêu cầu đổi giờ”; production list confirmed no booking for that conversation. |
| Browser verification limitation | GET Admin conversations is 404 on this branch. An ephemeral harness forwarded only conversation reads to a PA3 mock on 3002 to supply a stale accepted view. Login, resources, booking POST and booking list used production. Another unavailable page request showed a separate 404 alert. This validates existing API-error rendering, not the complete production conversation flow. |
| Test immutability and scope | git diff 04bf24c -- server/test is empty. No local changes to shared functions, helpers or seed. The shared changes from main enter only through the merge commit. |
| Cleanup | API/Vite/mock/browser child processes stopped; Docker left running. No push. |

- **Not checked yet:** Full A1 with real Admin conversation reads requires PR #78. Full customer request routing and trusted catalogue costume classification require Hằng's endpoint integration. No additional PO36 booking-side decision was needed. Remote CI and the PA3 runner remain pending. W3C and offline preview were not repeated for this server change.

- **Update (2026-12-09):** Claude Code review round 9 found omissions in the self-review. A-1 caught the PO36 block inserted four times by the unrestricted replacement; it belongs only under creation. A-2 caught the changed error precedence after withBookableProposal moved agreement checks ahead of assignee eligibility. A-3 identified that copying all latest request extras depends on the customer endpoint invoking invalidation; that integration is absent in the reviewed #84. FX9 corrects the approved contract and adds error-order and no-request-fallback regressions. Defensive costume-only merging remains pending Hằng's costume-extras.js hash, as Yến instructed. The earlier claim of no remaining doubt did not cover these gaps.
