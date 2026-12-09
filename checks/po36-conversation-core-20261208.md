# PO36 shared core verification — 8 December 2026

Branch: `vy/po36-proposal-invalidation`, from `origin/main` at `6a0a1a1`. PR #80 and its branch are unchanged. This task opens no PR and performs no merge.

## History

| Part | Commit |
| --- | --- |
| Brief before work | `00384dd` |
| Internal helper contract and team-plan handoff before tests/code | `177a0dd` |
| Failing regression tests before implementation | `2d7e831` |
| Migration | `8287e65` |
| Shared transaction, invalidation and booking guards | `3ed2e97` |

Before implementation, the Node 22 run of `R2-PO36-proposal-invalidation.test.js` failed **22/22**, with no skips or cancellations. Helpers/metadata were absent. The HTTP tests contain successful controls and do not accept a missing production route as proof of ownership or business-rule enforcement. That test file is unchanged after its first commit.

## Completed checks

Environment: cached Node `v22.23.5` in Docker on an internal network beside PostgreSQL 17. Separate disposable databases `gradstudio_po36_test` (server tests) and `gradstudio_po36_upgrade_test` (upgrade verification) were used. The test adapters are registered only by the test's `mount` callback; no production endpoint was added.

| Check | Result |
| --- | --- |
| New PO36 regression file | **22/22** |
| Complete server `npm test` | **226/226**, no skipped/cancelled/todo tests |
| Root mock/log `npm test` | **224/224**, no skipped/cancelled/todo tests |
| Approved PA3 mock contract runner / original checker | **162/162**, endpoint coverage **45/45** |
| Upgrade of populated pre-PO36 database | **PASS** |
| Formatting and lint | Passed before each existing commit; required again for this report's commit |

The new tests cover pending and accepted proposals; changes to date, time, package, headcount, makeup and an unclassified extra; costume-only add/remove/reorder against the latest customer request rather than the proposed schedule; exact reason and timestamp; preserved snapshots, answers and old messages; repeated invalidation; unknown/foreign threads; malformed comparison input; booked threads; a later proposal; rollback of request/state writes; and rollback of booking creation.

Two deterministic concurrency tests hold the conversation row lock and observe the competing real database session waiting for that lock, rather than assuming ordering from a fixed sleep:

- Invalidation commits first: the booking callback never runs, HTTP returns 409 with the invalidation reason, no booking is inserted, and the proposal stays invalidated.
- Booking commits first: invalidation acquires the lock afterward, sees the newly committed booking, leaves the accepted proposal/conversation/messages intact, and does not append into the booked source thread.

The shared lock now reads the booking in a separate statement after acquiring `FOR UPDATE` on the conversation. This avoids retaining the earlier snapshot of a booking from a `LEFT JOIN` that began before a lock wait. The generic status setter is not relaxed to allow arbitrary reopening of an agreed conversation.

## Upgrade verification

A separate temporary fixture used the actual `server/` and `mock/data/` from main commit `6a0a1a1`, with the existing locked dependencies. Its seed populated the database before migration 009 was applied. All original rows/fields in conversations, proposals, messages and bookings were equal afterward; only the new proposal metadata columns were added as null. The first migration run applied only `009-proposal-invalidation.sql`; a second run applied nothing. A valid invalidated row was accepted. Missing reason, missing timestamp, metadata retained on an accepted row and an unknown status were each refused with PostgreSQL `23514`.

The first temporary upgrade fixture omitted the baseline preview assets, so the original seed failed on a missing JPEG. Adding the original assets to that temporary fixture fixed verification; the repository's seed was never changed. Explicit non-null metadata checks were included because a PostgreSQL CHECK alone permits an unknown/null boolean result.

## Integration still required

Vy confirmed that Hằng has not yet sent the PO36 technical contract. The newest pushed customer/admin contracts and PR #77/#78/#80 comments were inspected. No public reason field, costume metadata flag or endpoint payload was invented here.

- Hằng must supply **server-owned** costume classification and call invalidation **before** appending a new request in the same transaction. The helper defaults to no known costume classification and never infers it from an extra's name. Changes to makeup always invalidate. Actual catalogue classification remains to be wired by Hằng.
- Yến must hold the same conversation row lock until booking insertion and check the current accepted proposal after acquiring it. The shared `withBookableProposal` callback provides that guard and invalidation-specific 409 reason. Public DTO/error mapping remains the endpoint owner's work.
- Both real API integrations, their public contracts and their client behavior remain unverified. The SQL/HTTP test adapters validate the common operations; they are not replacements for teammate APIs. The existing request-routing behavior for already booked threads remains with Hằng.

Exact signatures, return facts, transaction usage and errors are in [the internal helper contract](../docs/design/po36-conversation-core.md), linked from team plan §10.2. No existing test, seed, mock, dependency, client, API contract or teammate feature implementation was modified. No browser or live sandbox check is claimed.
