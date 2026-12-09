### 2026-12-09 13:56 — Yến — F4 round-eight review fixes

Tool: OpenAI Codex (gpt-6.1-sol)

- **Who / Tool:** Trần Kim Yến, OpenAI Codex (gpt-6.1-sol).
- **Request:** See the round-eight correction brief, commit `5345416`. The reviewed head was checked before writing and exactly matched `0d6e730`.
- **Changed:** `01e6639` archives the two original round-eight review entries with source bytes matching their staged blobs. `926b0cc` changes only the authorized PO36 transition row and adds its Changes line. `fd877cd` commits the expanded 22-test server file after its red run. `d881c9f` commits two new red HTTP mock tests. The Admin-only mock DTO has an uncommitted two-line correction adding null invalidationReason and invalidatedAt. It remains uncommitted because full root testing exposed a protected existing test conflict. Appended the requested dated Update to the 13:26 PO36 entry.
- **Rejected:** None. B-1, B-2 and B-3 are accepted. B-4 and B-5 are accepted notes with no implementation change. B-1 remains blocked by an existing committed test, under Yến’s explicit stop instruction.
- **Went wrong:**
  - caught by Claude Code review, vòng 8, ý B-1: the prior contract/test turn omitted the PA#3 mock contract gate. Reproduced 157/162 with five missing-metadata failures. Added the new mock tests, observed both red, then added null metadata only in the Admin-specific withResourceDetails projection. This restores 162/162 and makes the two new tests green. Full root npm test then found an existing customer mock test that compares customer and Admin summaries after removing only resourceDetails. Admin metadata makes its deepEqual fail. The old test and shared currentProposal function were left untouched, and the mock code was not committed.
  - caught by Claude Code review, vòng 8, ý B-2: the uncommitted server test file lacked ordinary Admin chat after invalidation, other material changes, fresh agreement after replacement and failed-replacement preservation. Added these with real HTTP, including a test-only HTTP adapter to answerProposal. Parameterized invalidation so individual package/extra changes retain the original preferred time. The old proposal is answered before replacement, ensuring the exact invalidation reason is checked.
  - caught by Claude Code review, vòng 8, ý B-3: the contract omitted shootType changes without a chosen package, the conservative no-previous-request case and declined-proposal preservation. Added precisely those cases in the approved transition row and Changes. Added tests after the contract commit.
  - An exploratory read initially looked for a nonexistent mock/test/conversations-admin.test.mjs. Listed the mock test directory and read its existing workflow/customer test files instead.
- **Checks and decisions:**

| Review item | Decision and evidence | Result |
| --- | --- | --- |
| B-1 baseline | Fresh mock, node checks/run-mock-contract.mjs --base http://127.0.0.1:3104 | 157/162, five failures only for the two metadata fields. |
| B-1 new mock tests | node --test mock/test/conversations-admin-po36.test.mjs before code | 0/2 passed, both failed with undefined instead of null, 1.613 seconds. |
| B-1 red commit replay | Detached checkout d881c9f, same targeted command | Both failed, 1.670 seconds. Removed the temporary worktree. |
| B-1 working mock correction | Same new test file, fresh child mocks | 2/2 passed, 2.110 seconds. |
| B-1 restored mock contract | Fresh mock, same full runner | 162/162, zero FAIL, exit 0. |
| B-1 root suite | npm test at root with the working correction | 226 tests: 225 passed, one failed, zero skipped/cancelled/todo, 58.928 seconds. The sole failure is the protected customer/Admin equality assertion in mock/test/conversations-customer.test.mjs:213. |
| B-2 and B-3 focused server | node --env-file=.env --test test/conversations-admin-po36.test.js on gradstudio_yen_f4_test | 22 tests: one S4 pass, 21 failures only at missing invalidationReason (expected reason or null), 13.864 seconds. Earlier state, HTTP success and history assertions passed. |
| B-2 full server | npm test on gradstudio_yen_f4_test | 289 tests: 268 passed, 21 failed, zero skipped/cancelled/todo, 153.223 seconds. All 267 old tests passed. All failures belong to the new file. |
| B-3 Express contract | npm run seed, npm start on 3102, strict conversations-admin checker | 3/8. Five failures solely for missing invalidationReason and invalidatedAt. All HTTP statuses matched. |
| B-4 | Shared helper on the real test DB, then vnIso(invalidated_at) | Exactly 2026-10-23T14:00:00+07:00 in both order probes. Contract requires +07:00; retain the existing assertion and formatter expectation. |
| B-5 | Two ordered helper-operation probes, with the first transaction held open and pg_stat_activity/pg_blocking_pids confirming the second waits | Proposal then request ends invalidated. Request then proposal ends pending. Both serialize on the conversation lock. No additional committed concurrency test required by this review. |
| Root gate | npm run check before each commit and after the working correction | Prettier and ESLint passed. |

- **Scope and remaining blocker:** The customer test at line 213 deep-compares summaries, with a projection at lines 208–211 that removes only resourceDetails. Its expected Admin object now includes invalidationReason:null and invalidatedAt:null while the customer object does not. Satisfying that assertion together with the new Admin contract requires a decision about the committed test or the customer/shared DTO scope. Both changes are outside this authorization. No test that was already committed was edited, no shared function/helper/seed/client was changed, and both newly committed test files remain unchanged in later work.
- **Cleanup:** Closed owned API 3102 and mock 3104 listeners. Child test mocks close in their after hooks. Docker remains running. No push or PR update.
- **Not checked yet:** A resolution of the protected customer mock test conflict, followed by a green root suite and the mock implementation commit. Express PO36 metadata remains in its authorized red test phase.
