### 2026-12-07 00:47 — Yến — F4 admin conversation tests

- **Who / Tool:** Trần Kim Yến · OpenAI Codex (GPT-6).
- **Request:** See the [F4 brief](../../../brief/entries/pa4/2026-12-07T00-39-yen-f4-conversation-tests.md), committed as `6409325`. Yến asked for the completed AI-LOG entry to be committed this turn and the new test file to stay uncommitted for review.
- **Changed:** Created the branch `yen/f4-conversations-admin` at fetched `origin/main` (`21f97be`) in `D:\Temp\gs-yen-f4`. Added the untracked `server/test/conversations-admin.test.js`. Its HTTP assertions cover the admin contract, including the proposal snapshot, replacement, opening hours, clashes, unchanged data after refusal, field errors, authentication and role checks. S4 includes both sets of conversation routes because the customer writes also return conversation details. A stale-decision test exercises Vy’s existing customer decision function after an HTTP replacement. The legacy catalogue case uses a connection-local PostgreSQL table to present old metadata. Reviewed PO 16–18 and 22–24, the contract including Changes, the seed, the shared core and its tests. This entry is the second documentation-only commit of the turn.
- **Rejected:** None. Yến has not yet reviewed the tests or rejected a proposal this turn.
- **Went wrong → caught by → told it:** The first read and Git commands targeted the supplied parent directory and failed. File discovery located `gradstudio-team`; all project writes went to the separate F4 worktree. Two read-only searches used Windows file globs that ripgrep could not open; searching the containing directories or reading the named files supplied the evidence. An early suite invocation included an unintended extra argument and discarded its output. The counts below are from the later captured runs. The first database fingerprint comparison started after the HTTP sign-in (which updates `users.last_login_at`) and differed after reseeding. Repeating the comparison directly across consecutive seeds produced identical fingerprints. The Windows contract-check process printed a libuv handle-closing assertion after its complete 0/8 summary.
- **Checks:** Installed the locked root dependencies with `npm ci`, and the server dependencies with `npm ci --ignore-scripts`. The root Prettier/ESLint gate passed before the brief commit. Targeted Prettier and ESLint completed for the test file. Ran the focused test file on `gradstudio_yen_f4_test` over real HTTP: 40 failed, 0 passed, skipped or cancelled. Every failure came from the generic route 404, including the unknown-package case that expected a resource-specific message. The full `npm test` run took 67.2 seconds: 179 tests, 139 passed, 40 failed, zero skipped, cancelled or todo. All 40 failures belong to this file. Only auth and availability are registered at the base commit.
- **Checks of the demo:** Reused the running PostgreSQL and Mailpit containers. Created the separate test and demo databases. Configured port 3102 and Mailpit in the ignored local environment. Compared all 25 demo tables across consecutive `npm run seed` runs, ignoring the salted password hashes. Both fingerprints were `87cda6f823ed268d2455876072892f2ab17ed5fa120baef221d67c9a14c5f9e2`. Ran `contract-check.mjs --base http://127.0.0.1:3102 --only conversations-admin.md` on the seeded demo: all eight requests reached Express and returned 404. Sent the A1 requests as Thảo through Vite on 5173 with a local proxy override to 3102. Login, resources and availability returned 200; the admin list, detail, reply and proposal returned 404. Closed both listeners. No human UI or code review took place.
- **Seed discrepancies:** Of the eight runnable admin examples, only the collection response assumes different seed data. It expects `conv-first-reply` at index zero. SQL over the fresh PA#4 seed returned ten threads and put `conv-customer2-question` first. All three example detail threads and all write fixtures exist in the required initial states. The setup prose also describes `conv-linh-1024` as initially unlinked in the mock. PostgreSQL already links it to `GS-1024`, matching the runnable detail example even with per-file reseeding. The incomplete catalogue in the historical PR #16 note is absent from the current seed. The customer contract's prose that Linh is the only demo customer likewise describes the mock.
- **Not checked yet:** The four handlers, their eventual call to `proposeTime`, and the race between replacement and F6 booking creation need implementation and integration review. S4 through the customer routes also depends on Hằng’s implementation. The test-commit checkout and green implementation run await Yến’s review and later implementation. No A1 browser interaction was performed. A2–A4 booking screens and R9 mail belong to other features.

- **Final repository check:** `npm run check` passed with the test file and this entry present. The tracked diff against `origin/main` for tests, contracts and seed files was empty. The new test file was listed separately by `git status --short` with `??`.

#### Focused run

Each of the following tests failed. The full server run had the same failures.

- F4 lists every seeded summary in ascending ID order
- F4 returns an empty list when there are no conversations
- F4 opens the selected thread with its booking, decision and ordered history
- F4 trims the first reply and preserves the proposal and booking on later replies
- F4 sends a first offer and replaces pending, declined and accepted offers without reserving the slot
- F4 only the replacement sent over HTTP can be accepted or declined
- F4 snapshots class prices at both headcount limits and keeps historical prices and photo limits
- F4 snapshots selected makeup for a package that does not include it
- F4 accepts same-day and past proposals within opening hours
- F4 protects the list endpoint and rejects business query fields
- F4 protects the detail endpoint and rejects business query fields
- F4 protects the reply endpoint and rejects business query fields
- F4 protects the proposal endpoint and rejects business query fields
- F4 rejects bodies on both GET endpoints
- F4 validates the conversation ID and returns 404 for an unknown thread on detail
- F4 validates the conversation ID and returns 404 for an unknown thread on reply
- F4 validates the conversation ID and returns 404 for an unknown thread on proposal
- F4 rejects malformed JSON and non-object bodies on both writes
- F4 rejects invalid reply text and unexpected reply fields
- F4 rejects invalid packageId without changing the offer
- F4 rejects invalid item count without changing the offer
- F4 rejects invalid milestone label without changing the offer
- F4 rejects invalid milestone resources without changing the offer
- F4 rejects invalid milestone start without changing the offer
- F4 rejects invalid milestone end without changing the offer
- F4 rejects invalid milestone order without changing the offer
- F4 rejects invalid class headcount without changing the offer
- F4 rejects invalid fixed-price headcount without changing the offer
- F4 rejects unexpected proposal and milestone fields including server-owned snapshots
- F4 returns 404 for an unknown catalogue package or schedule resource
- F4 validates makeup staffing before opening hours or clashes
- F4 refuses a booked proposal and both writes on a completed thread
- F4 preserves agreement when a proposal falls outside current weekday or weekend hours
- F4 reports the first schedule clash and preserves the accepted proposal
- F4 returns a safe 500 on a database failure for each endpoint
- F4 refuses incomplete catalogue snapshots and accepts known selected makeup on legacy data
- F4 resolves distinct resource names in first-use order and keeps unlabelled legacy resources
- S4 customer2 sees only their own summaries and can open their own conversation
- S4 customer2 cannot read Linh through the admin list, detail or either write response
- S4 customer2 cannot read Linh through customer detail, messages or proposal answers

- **Update (2026-12-07):** Before the test commit, Claude Code’s review removed the two customer-route S4 cases and the impossible legacy catalogue fixture. It narrowed the ID and package inputs, relaxed the body and milestone-order assertions to status and error code, and fixed the list expectation to the ten seeded IDs. The admin S4 case remains.
