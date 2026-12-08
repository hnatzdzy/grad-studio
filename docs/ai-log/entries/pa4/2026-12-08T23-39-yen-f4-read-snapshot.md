### 2026-12-08 23:39 — Yến — F4 concurrent read snapshot

Tool: OpenAI Codex (gpt-6.1-sol)

- **Who / Tool:** Trần Kim Yến, OpenAI Codex (gpt-6.1-sol).
- **Request:** See the concurrent-read brief committed in `9380ca1`. Read Vy’s complete [review of PR #78](https://github.com/NhatVy177/grad-studio/pull/78#pullrequestreview-6244669478) and the inline comment through the GitHub API.
- **Changed:** `c6f9c24` adds server/test/conversations-admin-concurrency.test.js. `521169e` changes only detail() in server/src/services/conversations-admin.js to set REPEATABLE READ READ ONLY immediately after the shared transaction begins. All detail SELECTs now use one snapshot. The response retains every historical proposal message. Updated PR #78’s description through gh pr edit to describe the implemented endpoints, green CI on the pushed head 2d1e058, and the locally verified follow-up awaiting round six.
- **Rejected:** None. Vy’s requested correction was implemented without changing the existing tests.
- **Went wrong:** The inconsistent READ COMMITTED detail assembly was caught by Vy's review of PR #78. Separate SELECTs allowed a committed proposal message to appear after the proposal map had already been read, producing a TypeError and HTTP 500. The new regression reproduced that failure, then passed with a repeatable-read snapshot.
- **Test design:** A dedicated pg.Pool in the new test runs every query against PostgreSQL. A one-shot checkpoint pauses delivery of the actual SELECT proposals result to the GET handler. The test then sends a real POST proposals request and waits for its 201 response before releasing the GET. The old code deterministically reads the newer messages against the older proposal map. No elapsed-time sleep determines the interleaving, no SQL rows are fabricated and no shared test helper is modified. A 15-second timeout bounds failures. The test first requires GET 200 and POST 201, then checks that the in-flight GET equals the full earlier snapshot and a subsequent GET equals the POST response with all earlier messages retained.
- **Checks:**

| Command or evidence | Actual result |
| --- | --- |
| Focused new test before implementation | One failure, GET 500 instead of 200, 5.557 seconds total. The earlier GET 200 and concurrent POST 201 assertions passed. |
| Root npm run check before test commit | Format and lint passed. |
| Focused new test after implementation | One passed, zero failures/skips/todo, 1.811 seconds total. |
| npm test on gradstudio_yen_f4_test with the fix | 242 passed, zero failures/skips/cancelled/todo, 133.552 seconds. |
| Fresh demo seed, npm start on port 3102, strict conversations-admin contract check | 8/8 examples passed, exit 0. |
| Detached replay of c6f9c24 after npm ci --ignore-scripts | Plain npm test produced 241 passed and only the new concurrency test failed with 500 instead of 200, 137.681 seconds. Removed the temporary worktree afterward. |
| Git scope | Existing conversations-admin.test.js remains identical to d9633a7. New regression remains unchanged after c6f9c24. No shared functions, repository shaping, helpers, contract, seed, migration, client or stream A file changed. |
| PR metadata | Description updated. PR remains Draft and CHANGES_REQUESTED, remote head remains 2d1e058. No push or new review request. |
| Cleanup | Closed the demo API started on 3102. Left Docker and its containers running. |

- **Related read risks, inspection only:** Stream B list() at services/conversations-admin.js:30 runs summaries and per-thread read() under default READ COMMITTED. A list or an individual summary can therefore combine versions when a proposal is accepted/replaced, a booking is linked, or resource names change between SELECTs. This path omits messages, so the exact missing-offer message destructuring failure is absent. Stream A at local checkout 33a52d8: services/bookings-admin.js list():121 and detail():126 call repositories/bookings-admin.js bookingRows():208. It first reads booking rows, then independently reads items, assignments, jobs, payments, previews, editing handoffs and resource names in Promise.all (:217). shape():60 joins those results, including a resource-name map. A reschedule, cancellation or payment/job update between queries could produce mixed status, schedule and progress. These are inspection findings, with no reproduced A failure or change to either listed path this turn.
- **Not checked yet:** Claude Code round-six review and remote CI for the unpushed commits. The remote green run described in the PR belongs to 2d1e058. The local correction remains ready for review.
