# PO36 shared conversation operations

Owner: Vy. Internal helper contract, approved task scope on 8 December 2026. This does not add an HTTP endpoint or change Hằng's/Yến's public DTOs. Those owners have not yet supplied the PO36 technical contract; endpoint integration is explicitly pending.

PO36 requires a changed booking request to revoke an agreed time before booking creation. Invalidating pending proposals, changes to headcount/makeup and the costume-only exception are the team's subsequent implementation decisions, confirmed by Vy in chat, not additional PO quotations.

## Storage

Migration `009-proposal-invalidation.sql` extends `proposals.status` with `invalidated` and adds nullable `invalidated_at` and `invalidation_reason`. Only invalidated proposals have both fields populated. The reason is exactly `Khách đã gửi yêu cầu đổi giờ`. Preserve `answered_at`, snapshots, proposal messages and proposal-answer messages. Keep `conversations.current_proposal_id` pointing at the invalidated proposal until Admin sends another one. Never delete or rewrite an earlier message.

## Shared lock

All operations lock `conversations.id` using `SELECT ... FOR UPDATE` inside their transaction. Only after acquiring that lock, read the linked booking in a separate query. Do not use one `LEFT JOIN` query for both: a reader that waited for another transaction can otherwise retain the join's earlier booking snapshot.

`withConversationLock(ctx, conversationId, work)` opens or joins a transaction, locks the conversation, reads the booking after locking, then calls `work(lockedCtx, conversation)`. `lockedCtx.db` is the same PoolClient throughout. The lock is held until the outermost transaction commits or rolls back. Unknown conversation: 404 NOT_FOUND. The callback and its result belong to the caller; the helper defines no public response fields.

## Request-side invalidation

`invalidateProposalForRequest(ctx, conversationId, nextRequest, { costumeExtras = [] } = {})`

- Customer owner only; another owner or role: 403 FORBIDDEN. Unknown conversation: 404 NOT_FOUND. Invalid comparison input: 400 VALIDATION_FAILED.
- `nextRequest` is the already validated canonical booking-request payload, not an entire message. The helper loads the **latest persisted bookingRequest** from that conversation while holding its lock. Call it **before** appending the new request.
- Compare preferred date/time as an instant, package ID, headcount, shootType when there is no chosen package, and extras as sets. Package display names are derived and do not define identity. Missing/null optional headcount is normalized to the same value.
- Different preferred instant, package, headcount or unclassified/non-costume extra selection invalidates the current pending or accepted proposal. Changes to `Trang điểm` always invalidate; it cannot be classified as costume. With no previous request, a new request cannot establish that an existing proposal remains valid, so invalidate conservatively.
- A change involving **only** extras explicitly classified as costumes preserves the proposal and agreed schedule. Order-only differences and the exact same request preserve it. Compare the customer's previous 09:00 request to the new request, never to Admin's proposed 13:00/14:00 milestones.
- `costumeExtras` is trusted server-owned classification supplied by Hằng's service, never a field from an HTTP body. No name-prefix heuristic or catalogue flag is assumed. Default `[]` means no extra is known to be costume. The actual classification source remains an integration requirement for Hằng; this helper does not change catalogue payloads.
- Return internal facts `{ conversationId, proposalId, invalidated, changed, reason, bookingCode }`. `changed` means this call performed the invalidation. An already invalidated proposal stays invalidated, with unchanged timestamp/history, and returns `changed: false`. A declined or absent proposal is not changed. A linked booking returns its code without invalidating anything; Hằng applies the existing request-routing rule for booked threads. A finished unbooked thread is rejected with 409 INVALID_STATUS.
- When invalidating, set proposal status/metadata and conversation status `Đang tư vấn` atomically, keeping the current proposal pointer. `answerProposal` rejects an invalidated proposal with 409 INVALID_STATUS and the reason above. The generic `setConversationStatus` is not widened to reopen arbitrary agreed threads.

Hằng must include request persistence in the **same** transaction. The helper accepts an existing transaction client, matching the existing core convention. Do not call it with a pool, allow it to commit, then append a request in another transaction. For example (pseudo-code: the repository function belongs to Hằng):

```js
return withConversationLock(ctx, conversationId, async (lockedCtx) => {
  const result = await invalidateProposalForRequest(lockedCtx, conversationId, request, {
    costumeExtras: serverOwnedCostumeNames,
  });
  if (result.bookingCode) return routeRequestToOpenThread(result);
  await customerRepo.appendBookingRequest(lockedCtx.db, conversationId, request);
  return customerRepo.detail(lockedCtx.db, conversationId);
});
```

Routing to another thread above is schematic: the owner must apply the existing routing/lock order and must not append to the booked source thread. Do not copy these illustrative function names as new HTTP operations.

## Booking-side guard

`withBookableProposal(ctx, conversationId, work)` uses the same transaction and conversation lock. Admin only: 403 FORBIDDEN otherwise. It calls `work(lockedCtx, { conversation, proposal })` only for an unbooked `Đã chốt lịch` conversation whose current proposal is still `accepted` and belongs to that conversation.

- Existing booking: 409 INVALID_STATUS.
- Invalidated proposal: 409 INVALID_STATUS, `Khách đã gửi yêu cầu đổi giờ`.
- Missing agreement/pending/declined/missing proposal: 409 NOT_AGREED, `Khách chưa đồng ý giờ đề xuất.`.
- Unknown conversation: 404 NOT_FOUND.

The callback must create the booking using that locked proposal snapshot and the supplied transaction client; remaining assignment, clash and pricing checks still belong to Yến's service. Do not read an accepted proposal before locking, retain it across a wait, or insert after the callback's transaction has ended. The helper returns the callback's result. Any error during assignment, conflict checks or insertion rolls back the write.

If invalidation commits first, booking creation sees invalidated and fails without a booking. If creation commits first, invalidation reads the newly linked booking **after** acquiring the lock and leaves its proposal/schedule intact. Both operations join an existing transaction; later errors roll back all state and message/booking writes together.

## Endpoint handoff reviewed on 9 December 2026

Import all three helpers from `server/src/services/conversation-core.js`. Pass the service context `{ db, user, now }`, using the authenticated actor and the existing application clock. In a callback use `lockedCtx.db` for every related read and write.

| Owner and reviewed source | Where to connect | Integration still required |
| --- | --- | --- |
| Hằng, customer chat `fd50a0a`, customer contract branches `b8d2773` and `4ac53b8` | For a validated `bookingRequest`, resolve the receiving thread under the existing routing rules. Before appending in that thread, call `invalidateProposalForRequest` inside the transaction that persists the request. A non-null `bookingCode` means the source thread is booked; apply the existing rerouting rule without modifying that thread's agreement. Ordinary text follows its existing path. Connect proposal answers to `answerProposal`. | The published refs still lack the PA4 customer chat endpoint and an agreed public PO36 response. Confirm the server-owned source for `costumeExtras` and the public proposal status/reason mapping. |
| Yến, [booking Admin PR #77](https://github.com/NhatVy177/grad-studio/pull/77) at `715b96c` | The repository already locks the conversation before reading the linked booking. Use `withBookableProposal` around the booking write, or prove the existing guard is equivalent. Resolve assignments, recheck conflicts, create and link the booking with the callback's client and accepted proposal. | The existing guard returns generic `NOT_AGREED` for a non-accepted proposal. Handle `invalidated` before that fallback and expose the agreed PO36 reason. |
| Yến, [conversation Admin PR #78](https://github.com/NhatVy177/grad-studio/pull/78) at `97b54a5` | Proposal writes already lock the thread. Preserve the old proposal and messages, allow a fresh proposal, and require customer agreement again. The pushed repeatable-read detail fix keeps the proposal map and messages in one snapshot. | The contract's status list still lacks the PO36 value. Decide how the DTO carries the reason and how the Admin screen blocks **Tạo booking** while allowing a replacement proposal. The snapshot fix alone does not connect PO36. |

For `nextRequest`, use the owner's validated request fields `packageId` (string or null), `preferredStart` (timestamp string), `extras` (array of canonical names), optional `headcount` (integer or null), and `shootType` (required without a package). Pass costume names from server-owned classification using the same values as `extras`. The classification must cover a costume removed from the old request as well as one added in the new request. If the source is not agreed yet, report it as pending. Keep the default conservative behavior for unknown extras.

The costume-only exception preserves the appointment and the accepted proposal snapshot. Yến must confirm how booking creation includes the latest allowed costume selection, including a removal, without replacing the agreed time or repricing the package. The public field names and the catalogue classification are decisions for the owners.

Once wired, run the owner contracts and an endpoint integration test in both orders: a request change wins and old booking creation returns 409 with the PO36 reason, or booking creation wins and the new request leaves the booked thread and its history intact. Also check plain chat, a pending or accepted proposal invalidated by a material change, an attempted answer after invalidation, a costume-only add/remove, and the happy path after a replacement proposal is accepted.

## Verification boundary

Tests use real PostgreSQL and isolated HTTP test adapters invoking these helpers; the adapters are not production endpoints. They cover both serialization orders, state/history preservation, retries, rollback, ownership, pending/accepted states and explicit costume classification. They do not establish that Hằng's/Yến's endpoints or DTOs are integrated. Do not mark those checks complete until the owners wire the helpers and run their real API tests.
