# PO36 customer contract and Admin handoff — 9 December 2026

Branch `hang/pa4-staff-gallery-api`, from brief commit `a0db7d3`. Owner of this file: Hằng. It records what the customer contract [conversations-customer.md](../docs/api/conversations-customer.md) now decides for PO 36, what already exists in Vy's shared code, what Yến needs to align in her contracts and endpoints, and the regression plan for the next turns. It is a handoff, not a decision of Yến: nothing below says that Yến has changed or approved a DTO.

## What exists (read, not changed)

| Part | Where | Commit |
| --- | --- | --- |
| Status `invalidated`, `invalidated_at`, `invalidation_reason` with a CHECK on the exact reason | `server/db/migrations/009-proposal-invalidation.sql` | `8287e65` |
| `withConversationLock`, `invalidateProposalForRequest`, `withBookableProposal`, `PROPOSAL_INVALIDATION_REASON`; `answerProposal` refuses an invalidated proposal | `server/src/services/conversation-core.js` | `3ed2e97` |
| Internal helper contract and endpoint handoff | `docs/design/po36-conversation-core.md` | `3774796` |
| Helper adapter tests (22, real PostgreSQL, test-only HTTP adapters) | `server/test/R2-PO36-proposal-invalidation.test.js`, present in this branch | Results in `checks/po36-conversation-core-20261208.md` (Vy), not rerun here |

Not wired yet: the customer `sendMessage` (`server/src/services/conversations-customer.js`) appends a `bookingRequest` without calling `invalidateProposalForRequest`, and its `currentProposalOf` does not add `invalidationReason`. `answer()` already calls `answerProposal`, so the 409 for an invalidated proposal exists in the shared function but no production path creates one yet. The Admin endpoints are in Yến's PR #77 and #78 and not in this branch.

The 8 `bookingRequest` messages of `server/db/seed/data/conversations.json` all have the shape the helper compares (`packageId` string or null, a parseable `preferredStart`, an `extras` list, an integer or missing `headcount`, `shootType` when there is no package), so a stored seed request does not make the comparison refuse with 400. Read by a one-off `node -e` in this turn; their only extra is `Trang điểm`.

## Customer decisions now in the contract (Hằng, 09/12/2026)

1. After routing, a request to a thread without a booking whose current proposal is `pending` or `accepted` is compared with the latest stored `bookingRequest` of that thread, before the new one is appended. Never with Thảo's proposed times.
2. Change = another `preferredStart` instant, `packageId`, `headcount` (missing = null), `shootType` when there is no package, `Trang điểm` added or removed (also with a package that includes make-up), or any extra not on the costume list. Extras are sets. An equal request, another order and costume-only add/remove are not a change. No earlier request: change.
3. Costume list, owned by the server: `Thuê áo cử nhân`, `Thuê áo dài`. Not from the body, not from a name prefix or a description, not "everything except `Trang điểm`". It covers costumes removed from the earlier request. No catalogue field, endpoint or migration.
4. `currentProposal.status` adds `invalidated`; then and only then `invalidationReason` `Khách đã gửi yêu cầu đổi giờ`. Same `proposalId` and snapshot; no public timestamp; `proposal`/`proposalAnswer` messages and `answered_at` not rewritten.
5. On a change: proposal `invalidated`, thread `Đang tư vấn`, pointer kept until Thảo sends a new proposal. Answering it: `409 INVALID_STATUS` with the reason. Order of `proposal-answers` refusals unchanged otherwise: 401/403 role, 400, 404 thread, 403 owner, 409 booked or `Hoàn thành`, 404 proposal, 409 replaced, 409 invalidated, 409 already answered. Refused requests append nothing and invalidate nothing; `text` changes nothing.
6. Customer routing lock, then the receiving thread's lock; the helper joins the same transaction as the append. Booking first: the request is routed again as from a booked thread. Invalidation first: booking creation from the old proposal is refused.

## For Yến to align (not edited here)

| Item | Where | What the customer contract assumes |
| --- | --- | --- |
| A. Status value | `docs/api/conversations-admin.md` § shared data, `currentProposal.status` row (lists only `pending`, `declined`, `accepted`) | Add `invalidated`, same meaning as the customer contract. The Admin summary and detail are the same objects as the customer's, so Admin `currentProposal` should also carry `invalidationReason` only in that state, with the same snapshot. Yến chooses the Admin wording; if she wants another field name, the customer contract changes in its own commit so both stay one shape |
| B. Admin proposal after invalidation | `conversations-admin.md` § proposals (replacement of pending, declined or accepted) | Thảo may send a new proposal when the current one is `invalidated`; it becomes the pending current proposal. `proposeTime` already allows it (no status check besides booking and `Hoàn thành`) |
| C. **Tạo booking** reason | Admin screen and `conversations-admin.md` | Disabled while the current proposal is `invalidated`, with the reason `Khách đã gửi yêu cầu đổi giờ` (not the generic `Khách chưa đồng ý giờ đề xuất.`) |
| D. Booking refusal | `docs/api/bookings-admin.md` `POST /api/admin/bookings` errors (only `NOT_AGREED` for pending/declined) | `409 INVALID_STATUS` `Khách đã gửi yêu cầu đổi giờ` for an invalidated current proposal, before the `NOT_AGREED` fallback, as `withBookableProposal` already throws. Use that function, or show that the existing repository lock is equivalent (lock the conversation, read the booking after the lock, check the proposal under the same lock, insert in the same transaction) |
| E. Booking extras after a costume-only change | `bookings-admin.md` field table (`extras`: "the agreed names from the request") and the create service | Keep the accepted proposal's time, price, head count, `makeupRequired` and its non-costume extras. Take the costumes from the latest `bookingRequest` stored in the same thread, read under the same lock and transaction as the guard and the insert, using the same server-owned list. Do not copy the new request over the snapshot, and do not change the proposal to match it. Invalidation compares consecutive persisted customer requests, not the request's preferred time with the accepted proposal's milestones (09:00 may legitimately lead to an agreed 13:00/14:00). `withBookableProposal` checks the current proposal state; it does not itself compare request fields. Request-side invalidation must be wired atomically before this invariant can be relied on. For legacy rows whose compatibility cannot be established, agree an explicit policy with the owners rather than infer compatibility or reject solely because the preferred and proposed times differ |
| F. Shared costume list | Server constant | The list should be one server-owned value read by both the customer service and the booking service, not two copies. Where it lives (a shared module is Vy's area) is to agree with Vy; until then this file only fixes its content |
| G. Transition table | `conversations-admin.md` transitions | Add "customer sends a changed booking request before booking" → `Đang tư vấn`, current proposal `invalidated`. The row "later customer messages open a new thread" after `Hoàn thành` is the earlier, separate item already noted in the customer contract |

Message to Yến, ready to send (not sent by this turn):

> Yến ơi, contract khách PO36 đã chốt ở `docs/api/conversations-customer.md` (nhánh `hang/pa4-staff-gallery-api`). Phần cần Yến đồng bộ bên Admin nằm ở bảng A–G trong `checks/po36-customer-admin-handoff-20261209.md`: thêm status `invalidated` + `invalidationReason` vào DTO, nút Tạo booking báo `Khách đã gửi yêu cầu đổi giờ`, lỗi 409 INVALID_STATUS trước NOT_AGREED, và cách lấy trang phục cho booking khi khách chỉ đổi trang phục. Yến xem giúp Hằng có đồng ý tên field và quy tắc extras không nhé.

## Regression plan for the next turn (red first, then implementation)

Customer endpoint tests in `server/test/` (HTTP, fresh seed, each ID read from the answers). Under each: the thread, proposal, messages and the other threads are checked before and after.

1. **Pending:** on `conv-linh-pending`, each change (another day, another hour, another package, package removed, head count with a per-person package, shoot type without a package, `Trang điểm` added, `Trang điểm` removed, an extra not on the list) invalidates `prop-linh-pending`; `invalidationReason` is exact; snapshot, `proposal` message and `answered_at` unchanged.
2. **Accepted:** Thảo proposes, Linh accepts (`Đã chốt lịch`), then the same changes invalidate and set `Đang tư vấn`; the `proposalAnswer` message is kept.
3. **Not a change:** an equal request, extras in another order, `Thuê áo dài` added, `Thuê áo cử nhân` removed (the earlier request must have it first), against the 09:00 request while Thảo's times are 13:00/14:00; pending stays answerable, accepted stays `Đã chốt lịch`.
4. **Repeated request:** after invalidation, another changed or equal request keeps `invalidated` and the same timestamp (read in SQL).
5. **No earlier request:** a thread that has a proposal and no `bookingRequest` invalidates on the first request.
6. **Invalidated answer:** `accepted` and `declined` both 409 with the reason; nothing appended. Replaced-and-invalidated answers the replaced message. A new proposal can be accepted.
7. **Refusals:** 400 (bad body, `costumeExtras` in the body refused as unknown), 401, 403 another role, 403 another customer's thread, 404 unknown thread: nothing appended, nothing invalidated. A forced error after the helper (rollback) leaves no message and no invalidation.
8. **Plain text:** "em đồng ý", "đổi sang buổi sáng" change nothing in pending, accepted or invalidated.
9. **Routing:** a request from `conv-linh-1024` (booked) and from a `Hoàn thành` thread reaches `conv-linh-pending` and applies PO 36 there only; the source thread's proposal, status and messages are unchanged. Booked and completed threads cannot answer (409).
10. **Race, both orders,** with the lock held as in Vy's adapter tests: (a) the request commits first, then booking creation from the old proposal fails with the reason and inserts nothing; (b) booking creation commits first, then the request is routed as from a booked thread and the booked thread is unchanged.

Boundary of the evidence: Vy's 22 adapter tests cover the helper with test-only HTTP adapters. They do not show the customer endpoint or Yến's endpoint. Items 1–9 are customer-endpoint tests; item 10 against the real `POST /api/admin/bookings` can only be claimed once Yến's endpoint is merged into the same branch. Before that, item 10 may use the shared `withBookableProposal` in a test adapter and must say so.

## Static contract examples

The examples now show the pending case with the seed's `prop-linh-pending`; the table of changed expectations is in the contract under *PO 36 and the examples*. They are expected to fail on Express until the customer endpoint is wired (customer examples: the áo dài request keeps passing; the routed request, the services-page request, the text and both answers fail on the proposal status or the 409 message). The PA#3 snapshot `docs/api/mock/pa3/` and the mock are unchanged.
