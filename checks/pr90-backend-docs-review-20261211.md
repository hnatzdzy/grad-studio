# PR #90 backend documentation review — 11 December 2026

- **Brief:** `docs/brief/entries/pa4/2026-12-11T00-06-hang-review-backend-docs-pr90.md`, committed in `75cce91`.
- **PR:** [NhatVy177/grad-studio#90](https://github.com/NhatVy177/grad-studio/pull/90), *Refresh backend documentation with verified integration and sandbox scope*, by NhatVy177. OPEN, not Draft.
- **Who:** reviewed by the assistant (Claude Code, Claude Opus 5.5) on Hằng's machine, and posted from Hằng's GitHub account (`TrucHang676`) at 00:31 on 11 December, on the retry she asked for.
- **Review:** posted as a COMMENT, <https://github.com/NhatVy177/grad-studio/pull/90#pullrequestreview-6284912483>. See [Retry](#retry-11-december-2026-0031). The first attempts, between 00:13 and 00:16, failed; see [Publication](#publication) and [Correction](#correction-11-december-2026-0024).

## Target

- **Head:** `8bfd59cd6dbe5cc9d8ecb7390a428346689feaa3` (`vy/backend-docs-refresh`). Checked at the start and again just before posting.
- **Base:** `hang/pa4-staff-gallery-api` at `7d945ffed266e9f2ed2a0d7e9045bf84a65113a7`.
- **Commits:** `f2d6be2`, `a6bdb34`, `8bfd59c`, as the brief lists.
- **Files:** exactly the 13 that the brief lists; no extra file. 4243 lines added and 17 removed.
- **How the target was read:**
  - The PR objects were fetched with `git fetch origin pull/N/head` (FETCH_HEAD and `refs/remotes/review/pr87–89` only).
  - The head tree was exported with `git archive` to a temp folder outside the repo.
  - The working tree was not changed: no checkout, merge, reset or stash.

## Files read

- **`BACKEND.md`:** the whole diff, plus the sections it points into (How to run, F7, Not done).
- **`checks/backend-docs-20261210/`:**
  - `README.md` and `smoke.mjs`, in full;
  - `smoke.json`: 18 checks, startup 410 ms, Node v22.23.5;
  - `contract-results.json`: 14 runs, 174/175, the only failure at `gallery.md:443`;
  - `focused-tests.tap` (89/89), `clock-tests.tap` (8/8), `pr84-review-tests.tap` (46/46);
  - `root-tests.tap`: 224/224, written by the spec reporter, not TAP.
- **Vy's two briefs and two AI-LOG entries.**
- **Code at the head, to check what the document says:**
  - `server/src/config.js`, `services/auth.js` (`TOKEN_LIFETIME = '12h'`), `gateway-deadline.js` and `clock.js`;
  - `services/gallery-state.js`, `repositories/gallery.js`, `services/gallery.js`;
  - `services/bookings-admin.js:42` (`isExpired`, with `new Date()`) and `repositories/bookings-admin.js:189` (`CURRENT_TIMESTAMP`, no legacy URL);
  - `services/costume-extras.js` import, and the admin-notifications repository and service;
  - `server/src/db.js` (`schema_migrations`), the migrations folder, `server/.env.example` (variable names only), the three `package.json` and `client/vite.config.js`.
- **Pinned reports of other PRs:**
  - #88 `e476d06` `checks/pa4-benchmark-20261210/README.md`: `7503ebf`, 643/643 in 265.770 s, 224/224 in 257.321 s;
  - #89 `e878b4e` `checks/s4-audit-20261210/README.md`: `aeffe7c`, 308/308, 46 endpoints (42 protected, 4 public).

## Ancestry checked (`git merge-base --is-ancestor`)

- **`origin/main`:** `4239197898bc8e597bc9faee8e18beb17b60e6e7`, as BACKEND.md says.
- **In integration `7d945ff`, not in main:** `e2af9da`, `c544f2f`, `0d5e3c1`, `bf8da48`, `6eb01ff`, `f5c34b2`, `f9dbc33`, `41376d0`, `9940703`, `499480a`, `61d14b1`, `dfeabd6`, `7503ebf`, `4d2495d`, `aeffe7c`.
- **In both:** `6a0a1a1`, `4427cc8`, `8a1b0b6`.
- **In neither:**
  - `e38834f`, the #87 head;
  - `e476d06`, in #88, whose head is `9556f33`;
  - `e878b4e`, the #89 head.
- **Not in `7503ebf`:** `41376d0`, `9940703` and `499480a`. So "the benchmark predates the gallery/staff expiry fix" is correct.
- **Migrations:** main has 11 files (000–009 and 011); the head has 13 (also 010 and 100). This matches BACKEND.md.

## CI (read, not run)

- **Run `48599046029`**, push event on head `8bfd59c`:
  - `gates` (job `149339781892`): SUCCESS.
  - `backend` (job `149339782820`): FAILURE, only in the step *PA4 Express contracts with fresh seed and server per file*.
  - The server tests report `# tests 652` / `# pass 652` / `# fail 0`.
  - The log shows `FAIL gallery.md:443 GET /api/previews/ph-GS-1020-001 → 200 (4 ms)`, then `PA#4 ALL FILES: 13/14 files passed; 1 failing example(s)` and exit code 1.
- **Run `48585957060`**, on `7d945ff` (cited in BACKEND.md), job `149292333847`: the same 652/652, the same `FAIL gallery.md:443`, and 13/14.
- **The binary preview check is still red.** No checker or runner change and no marking exception is proposed.
- **`docs/api/gallery.md` at the head:** the `http` fence opens at line 443 and the request is at line 444.

## Findings

1. **Low (accuracy), `BACKEND.md:20` and `:611`.**
   - Both new lines say the failing example is `gallery.md:442`.
   - Run `48585957060`, which line 20 cites, and the run on this head both report `gallery.md:443`.
   - The PR's README calls 443 the "scoped checker view", but the full CI runner reports 443 too.
   - Suggestion: write 443 in the two new lines and note the older name. The historical rows (38, 629) can stay.
2. **Low (evidence description), `checks/backend-docs-20261210/smoke.mjs:55` and README line 34.**
   - The script copies `.env.example` into `temporary/.env`, but the npm scripts run in `server/` with `--env-file-if-exists=.env`, so they read `server/.env`, never that copy.
   - The copy only shows that the file exists.
   - The README's "does not read … anyone's real private environment file" holds only when the source copy has no `server/.env`.
   - Suggestion: state that requirement, or pass an explicit env file.
3. **Nit, `smoke.mjs:17`.** The guard is only the `_test` suffix of the database name; it does not check the host. The README says "disposable"; suggestion: pin the host to localhost, or document the limit.
4. **Nit, `root-tests.tap`.** It is spec-reporter output (`ℹ tests 224`), not TAP.

**No blocking issue in the documentation scope.** Also checked and found correct:
- the sandbox wording, against the quotes in the 23:51 brief (ZaloPay QR and VNPay card entry; no VNPay QR, no G1–G11 claim; the missing SHA, IDs and final statuses kept as limits);
- the two clocks and migrations 009/010;
- Hằng's gallery/staff expiry (actual time after the lock; read time for reads; trusted VNPay URL fallback);
- the Admin reschedule/cancel note for Yến;
- the attribution of #77/#86 and of Hằng's evidence;
- Vy's review 6284419875 on #84 (COMMENTED, `7d945ff`).

## What the assistant ran

| Command | Result |
| --- | --- |
| `git diff --check 7d945ff 8bfd59c` | clean |
| Prettier `--check` on the 9 changed non-TAP files (export, repo's Prettier) | all pass |
| `git show 8bfd59c:…/smoke.mjs \| npx eslint --max-warnings 0 --stdin --stdin-filename …` (from the repo, nothing written) | pass |
| `node --check` on the exported `smoke.mjs` | pass |

Not run:
- `smoke.mjs`: it reseeds, and its process-group shutdown is Linux-only;
- server tests, contract runner, client build or browser, gateway, SMTP;
- no database was used.

All counts in the TAP, JSON and reports above are Vy's/Codex's runs or CI. They are read, not repeated.

## Publication

**First attempts, 00:13–00:16: not posted.** GitHub refused to create the review, and no URL existed then. The retry at 00:31 succeeded; see [Retry](#retry-11-december-2026-0031).

- **Prepared:** a COMMENT review with one Vietnamese summary that tags @NhatVy177 and thanks her, plus 3 inline comments (`BACKEND.md:20`, `smoke.mjs:55`, `smoke.mjs:17`), with `commit_id` `8bfd59c`.
  - Kept as `checks/pr90-backend-docs-review-20261211/review.json`, the exact payload, and `review-body.md`.
  - No agent attribution line.
- **Attempts:** 9 tool calls, all on 11 December between 00:13 and 00:16 (+07:00), with head `8bfd59c` confirmed just before. The list was recounted from the session transcript; see [Correction](#correction-11-december-2026-0024).
  1. 00:13:47, Git Bash: `POST /repos/NhatVy177/grad-studio/pulls/90/reviews` with the full payload, `--input` given as an absolute path. gh printed `unexpected end of JSON input` and exited 1. No HTTP status was shown.
  2. 00:13:59, Git Bash: the same request, with `--input review.json` as a relative path. The same message; no status shown.
  3. 00:14:05, Git Bash: the same request, with the output redirected to files. Exit 1, an empty response file, the same message; no status shown.
  4. 00:14:17, PowerShell: the same request. The same message; no status shown.
  5. 00:14:33, Git Bash with `--verbose`: the same request. One request was logged, answered `HTTP/2.0 500` with `Content-Length: 0`.
  6. 00:14:48, `--verbose`: the same payload without `event` (a pending review): 500.
  7. 00:14:56, `--verbose`: a minimal pending review with the body `probe` and no comments: 500.
  8. 00:15:18: GraphQL `addPullRequestReview` with `event: COMMENT` and `threads`: `Something went wrong while executing your query` (request `F523:1410C2:9B9E62:FD96D4:6B1ADE2A`).
  9. 00:16:03, after the head and the review list were checked again, `--verbose`: the full payload: 500.
- **Totals:** 6 calls with the full REST payload (1–5 and 9), 1 pending review, 1 probe and 1 GraphQL call.
- **Limits of the count:**
  - The HTTP status was seen only for calls 5, 6, 7 and 9 (500 each) and the GraphQL error of call 8. Calls 1–4 show only gh's message; a 500 there fits the later calls but was not observed.
  - The number of HTTP requests is not known for calls 1–4. Call 5 logged exactly one request; calls 6, 7 and 9 were filtered to their `< HTTP` lines and showed one each. Whether gh retried on its own in calls 1–4 is not shown, so the total of HTTP requests is not stated.
- **Checks after each attempt:** PR #90 has 0 reviews, 0 review comments and 0 issue comments. No pending review exists either (GraphQL `reviews` is empty). Nothing was created.
- **GitHub status:** githubstatus.com reported *All Systems Operational*.
- **Why it stopped:** the requests were not repeated further, to avoid spamming the PR. Posting needs a retry later, by Hằng or the assistant with her go-ahead, with the saved payload and after checking the head again.

## Correction (11 December 2026, 00:24)

- **Brief:** `docs/brief/entries/pa4/2026-12-11T00-20-hang-correct-pr90-review-record.md`, committed in `81e6426`.
- **What was wrong:**
  - The **Who** line said the review was "posted from Hằng's GitHub account", while Publication said it was not posted. It was never posted.
  - The attempts list said the full request "was sent four times" and then listed a last attempt at 00:16, which with the other items made 8. The handover and the AI-LOG entry said "six attempts". Both counts were wrong: the third call (output redirected to files) was missed, and "six" matched neither list.
- **How it was recounted:** from the `tool_use` and `tool_result` records of the Claude Code session transcript for this conversation, keeping each call that tried to create a review and its printed result. The recount script itself is not counted.
- **Unchanged:** the findings, `review.json` and `review-body.md`. Nothing was posted again, and no probe was sent.

## Retry (11 December 2026, 00:31)

- **Request:** Hằng's message in the session, continuing the brief `docs/brief/entries/pa4/2026-12-11T00-06-hang-review-backend-docs-pr90.md` (committed in `75cce91`), after this record was committed in `545509a` and `0afecf3`.
- **Checked before posting (00:31):** PR #90 OPEN, not Draft, head `8bfd59cd6dbe5cc9d8ecb7390a428346689feaa3`, the same as reviewed. 0 reviews, 0 review comments and 0 issue comments, so there was nothing to duplicate.
- **One attempt:** `gh api --verbose --method POST repos/NhatVy177/grad-studio/pulls/90/reviews --input checks/pr90-backend-docs-review-20261211/review.json`, at 00:31:54. One request was logged and answered `HTTP/2.0 200 OK` (request id `D57C:1BE50F:A01151:106F6B5:6B1AE20A`). The payload was unchanged (SHA-256 `02a57362…335a7e`).
- **Read back from the API:**
  - 1 review: id `6284912483`, state `COMMENTED`, by `TrucHang676`, commit `8bfd59c`, submitted `2026-12-10T17:31:54Z`. Its body equals the payload's `body`, and it has no agent attribution words.
  - URL: <https://github.com/NhatVy177/grad-studio/pull/90#pullrequestreview-6284912483>
  - 3 inline comments of that review, each equal to the payload, on the RIGHT side at commit `8bfd59c`:
    - `BACKEND.md:20`: <https://github.com/NhatVy177/grad-studio/pull/90#discussion_r4876413834>
    - `checks/backend-docs-20261210/smoke.mjs:55`: <https://github.com/NhatVy177/grad-studio/pull/90#discussion_r4876413860>
    - `checks/backend-docs-20261210/smoke.mjs:17`: <https://github.com/NhatVy177/grad-studio/pull/90#discussion_r4876413877>
  - 0 issue comments. The PR is still OPEN with head `8bfd59c`; `reviewDecision` is empty.
- **Not done:** no probe, no second post, no Approve, Request changes or merge, no push.

## Local state

- HEAD `75cce91`; tracked files and the index were clean at the start, with no `MERGE_HEAD`.
- `client/dist/`: the same 99 hashes at the start and the end (`437f8c4e…`).
- Temp files (export, CI logs, review payload) are in the session scratchpad outside the repo.
