### 2026-12-09 13:26 — Yến — F4 PO36 contract and tests

Tool: OpenAI Codex (gpt-6.1-sol)

- **Who / Tool:** Trần Kim Yến, OpenAI Codex (gpt-6.1-sol).
- **Request:** See the B3 PO36 brief committed in `2ec0761`.
- **Changed:** Merged origin/main at `6dcd8c4` with merge commit `6b95bf1`, bringing in PR #82's shared operations and migration 009 plus the later F5 note. No merge conflict. Contract commit `e8ebdfb` documents invalidated status, reason/timestamp metadata, request-side transitions, costume-only preservation, replacement at old or new times, retained history and the Admin booking lock. Added the untracked server/test/conversations-admin-po36.test.js for round-eight review.
- **DTO decision:** Chose the proposed names `invalidationReason` and `invalidatedAt`. Both are always present on currentProposal and historical proposal messages. They are null until invalidation, then carry the exact reason `Khách đã gửi yêu cầu đổi giờ` and a +07:00 ISO timestamp. The existing proposal message DTO omits status, so the contract adds these metadata fields there without adding a history status field. Tests compare the original message content and proposal snapshots while allowing the newly defined invalidation metadata to reflect the linked proposal.
- **Fixture decision:** The main branch still lacks Hằng’s customer conversation endpoint. A test-only HTTP adapter authenticates the customer, uses withConversationLock and invalidateProposalForRequest on the same client, then inserts the bookingRequest with bound SQL values in that transaction. Costume classification is a trusted array passed into the test adapter at mount time, never an HTTP field. Admin reads/writes use the production F4 endpoints. Hoa signs in through the real auth endpoint for conv-offer-accepted, while Linh owns conv-linh-pending.
- **Rejected:** None. No review of this new test file has occurred yet.
- **Went wrong:** None. The missing metadata assertions and contract failures are the expected result of the requested contract/test phase. No production DTO change was made to make them pass.
- **Checks:**

| Command or check | Actual result |
| --- | --- |
| npm ci --ignore-scripts after merge, then npm test on gradstudio_yen_f4_test before further changes | Install passed. 267/267 tests passed, zero failed/skipped/cancelled/todo, 140.420 seconds. |
| New PO36 file over real HTTP | 12 tests, one passed and 11 failed, zero skipped/cancelled/todo, 8.295 seconds. Every failure had undefined invalidationReason where the contract expects the reason or null. The S4 test passed. Invalidation status, replacement HTTP 201 at both old and different times, and costume-only add/remove preservation were reached before the missing-field assertions. |
| Full npm test with the new file | 279 tests, 268 passed, 11 failed, zero skipped/cancelled/todo, 145.804 seconds. All 267 existing tests remained green. All failures belong to the new file. |
| Fresh demo seed, npm start on 3102, contract-check --only conversations-admin.md --strict-values | 3/8 passed, five failed solely because currentProposal lacks invalidationReason and invalidatedAt. All HTTP statuses matched. The five response examples now require the two null fields. |
| Seed compatibility | No invalidated proposal fixture exists. SQL over the demo returned zero invalidated rows and zero rows with invalidation metadata populated. Examples retain fresh-seed IDs and add null metadata, with no seed edit. |
| Root npm run check | Prettier and ESLint passed before the brief, merge and contract commits, and with the new uncommitted test present. |
| History and scope | Existing F4 test files unchanged from d9633a7 and c6f9c24. The new test file remains untracked. Changes to shared code and migration 009 came only from the authorized main merge. No manual edits to production code, shared helpers, seed, migrations or client in this turn. |
| Cleanup and publication | Closed the demo API on 3102. Test HTTP servers close in after hooks. Docker containers remain running. No push or PR metadata update. |

- **Admin screen follow-up:** ConversationsPage.jsx decisions mapping (:20) and current-proposal badge (:201) need an invalidated label and visible invalidationReason. Proposal history should show its own metadata, including after a replacement. BookingPanel.jsx lockReason (:10) already disables creation for non-accepted proposals but returns the generic agreement message. It needs the exact invalidation reason before that fallback, preserving the existing aria-describedby association. Planner.jsx status mapping (:229) also lacks invalidated. Keep the existing proposal form available for unbooked unfinished threads, including re-proposal of the old time. No client file changed or browser interaction in this turn.
- **Unresolved handoff:** The public production source of Hằng’s server-owned costume classification remains pending in Vy’s handoff. Tests supply an explicit trusted list as requested. The shared document also leaves booking creation's inclusion/removal of the latest allowed costume selection to the booking owner. PO36 itself describes changed agreed times and costume additions; pending invalidation, headcount changes and costume removals are documented team implementation decisions. Those boundaries are stated in the contract and introduce no additional test expectation beyond the requested handoff.
- **Not checked yet:** Round-eight review, production DTO mapping of the new metadata, and UI integration. The new test has not been committed, so a committed-red checkout replay awaits review and the later implementation step. The remote PR remains on 97b54a5.

#### New test names and focused results

- FAIL — F4 PO36 detail exposes an invalidated accepted proposal and retains history
- FAIL — F4 PO36 replaces an invalidated accepted proposal at the different time
- FAIL — F4 PO36 replaces an invalidated accepted proposal at the same time
- FAIL — F4 PO36 list exposes the invalidated accepted proposal metadata
- FAIL — F4 PO36 costume-only additions and removals preserve the accepted proposal
- FAIL — F4 PO36 detail exposes an invalidated pending proposal and retains history
- FAIL — F4 PO36 replaces an invalidated pending proposal at the different time
- FAIL — F4 PO36 replaces an invalidated pending proposal at the same time
- FAIL — F4 PO36 list exposes the invalidated pending proposal metadata
- FAIL — F4 PO36 costume-only additions and removals preserve the pending proposal
- FAIL — F4 PO36 fresh-seed summaries and proposal history expose null invalidation metadata
- PASS — F4 PO36 S4 invalidated detail remains Admin-only and refusals preserve the thread
- **Update (2026-12-09):** caught by Claude Code review, vòng 8, ý B-1. This entry omitted the PA#3 mock contract step, which had not been run in that turn. Re-running it at the reviewed behavior produced 157/162 with five failures for the two missing metadata fields. New red mock tests were committed in d881c9f. The two-line Admin-only mock correction restores 162/162, but remains uncommitted because the root suite exposes a conflict with the protected customer-summary equality test (mock/test/conversations-customer.test.mjs:213). That test was not changed; Yến must resolve the scope before the mock implementation can be committed.
