### 2026-12-08 14:20 — Yến — F4 review fixes

- **Who / Tool:** Trần Kim Yến, OpenAI Codex (GPT-6). Claude Code performed the preceding review.
- **Request:** See the [FX round-one brief](../../../brief/entries/pa4/2026-12-07T01-22-yen-f4-review-fixes.md), `08eb052`.
- **Changed:** Copied both review entries byte for byte (`5ed4367`, verified Git blobs against source bytes). Corrected the first admin list example and fresh-seed setup in `docs/api/conversations-admin.md` (`8c00a08`). Committed the reviewed `server/test/conversations-admin.test.js` (`d9633a7`). Appended the dated correction to the 00:47 F4 entry.
- **Rejected:** B-1 removed two S4 customer API tests owned by Hằng. B-2 removed field and message requirements for missing and array bodies because the shared validator returns different messages and empty field maps. B-3 removed the undocumented GET-body field key. B-4 removed the whitespace ID allowed by the literal contract and the malformed percent escape handled by Express before F4 (V-1, Vy). B-5 removed a catalogue fixture that bypassed schema constraints through a temporary table. B-6 removed the whitespace-only package ID because the contract requires only a nonempty ID, and removed the undocumented field key for reversed milestones.
- **Went wrong → caught by → told it:** Claude Code caught the ownership, validation, fixture and field-path mistakes above, the collation-dependent order (B-7) and the stale seed example (B-8). Applied the six removals or relaxations, asserted ten literal IDs and corrected the contract before committing the tests. A PowerShell quoting error stopped the initial contract edit before any write. Retried with a UTF-8 script.
- **Checks:** The targeted file ran in 20.539 s (37 failed, 0 passed). The full server suite ran in 71.757 s (139 passed, 37 failed, 0 skipped) against `gradstudio_yen_f4_test`. All 37 failures came from missing admin routes. In 36 cases the actual status was 404. One expected the contract’s unknown-package response and received the generic route-not-found message. The root format and lint gate passed before the test commit. Retained the shared proposal-answer check and the safe-500 test (B-9). Through Vite on 5173 and the demo API on 3102, Thảo received 200 for her identity and 404 NOT_FOUND for the admin list and GS-1024 conversation detail. Closed both servers.
- **Replay:** Ran plain `npm test` in a detached checkout of `d9633a7` with the test database. It reproduced 139 passing and the same 37 failing tests, 0 skipped, in 72.580 s. Removed the temporary checkout.
- **Not checked yet:** Browser interaction and a green F4 run await the implementation. No implementation commit or push in this round.

#### Red test names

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
- F4 resolves distinct resource names in first-use order and keeps unlabelled legacy resources
- S4 customer2 cannot read Linh through the admin list, detail or either write response
