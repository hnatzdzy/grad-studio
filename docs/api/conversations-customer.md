# Customer conversations — Chat, booking requests and the answer to a proposed time (F3, F6)

Owner: Hằng. Conventions (base path, the `Authorization` header, the one error shape, the mock modes) are in [README.md](README.md). Demo accounts are in [`FRONTEND.md` §3](../../FRONTEND.md#3-demo-accounts).

The customer reads her own conversations, sends a chat message or a booking request, and accepts or declines the current proposed time. The records are the ones Admin reads in [conversations-admin.md](conversations-admin.md): the same `conversationId`, summary, `currentProposal`, `messages[]`, `kind` values and conversation statuses. Nothing here is a second copy or a customer-only shape.

| Method and path | What it does |
| --- | --- |
| `GET /api/conversations` | The customer's own conversations, as summaries |
| `GET /api/conversations/{conversationId}` | One of her conversations with its messages |
| `POST /api/conversations/messages` | A chat message or a booking request. `conversationId` in the body is optional; the server picks the thread and answers with it |
| `POST /api/conversations/{conversationId}/proposal-answers` | Accept or decline the current pending proposal of that thread |

There is no polling. The chat screen has a **Tải tin mới** button that sends `GET /api/conversations/{conversationId}` again.

Sources: PO 15, 17, 18, 22, 23, 24, 16 and 36 in [`docs/team/PO-DECISIONS.md`](../team/PO-DECISIONS.md); [catalogue.md](catalogue.md) for packages, extras and headcount limits; the transition table and the proposal rules of [conversations-admin.md](conversations-admin.md). Two routing rules come from Vy as passed on by Hằng on 27/11/2026 and are not yet in the local `PO-DECISIONS.md`: her explanation of PO 24 for a booking request from a booked thread, and her later confirmation for a message sent from a `Hoàn thành` thread. See *Which thread a message goes to*. The `editedPhotos` snapshot of a proposal is Yến's confirmed design, passed on by Hằng on 27/11/2026. Design choices that no PO decision or teammate makes were decided by Hằng for this contract on 27/11/2026 and are marked *(Hằng's decision)*; they are not PO decisions.

## Shared records

The summary and the detail are exactly the objects of [conversations-admin.md § Shared conversation and chat data](conversations-admin.md#shared-conversation-and-chat-data): `conversationId`, `customerId`, `customerName`, `status`, `currentProposal` (`null`, or `proposalId`, `status`, `packageId`, `package`, `price`, `editedPhotos`, `extras`, `items` and, for a per-person package, `headcount`), `bookingCode`; the detail adds `messages[]` with `messageId`, `senderId`, `sentAt`, `kind`, `text` and the payload of each kind. A `proposal` message carries the same snapshot as `currentProposal`.

`currentProposal.price` is the **total** of the booking that the server computed when Thảo sent the proposal (for a per-person package: catalogue `price` × `headcount`). `currentProposal.editedPhotos` is the package's catalogue `editedPhotos` at that moment, the number of photos the customer will choose *(confirmed by Yến)*. A booking copies the package, this total and `editedPhotos` from the proposal the customer accepted ([bookings-admin.md](bookings-admin.md), [gallery.md](gallery.md)). Nothing the customer sends sets a package name, a price, a photo count, a customer or a status.

The Admin contract and mock now provide the editedPhotos snapshot. Proposal messages and currentProposal also include boolean makeupRequired under PO 32, resolved and saved by Admin from included makeup or selected extras. Customers may not send or change this snapshot; later request/catalogue changes do not rewrite an existing proposal.

How an agreement ended by PO 36 appears in `currentProposal` is not decided yet (see *A booking request after an agreed time*, open point 1). Until it is, `currentProposal.status` keeps the three values of [conversations-admin.md](conversations-admin.md): `pending`, `declined` and `accepted`.

### The booking request payload

A `bookingRequest` message carries `request`. The customer sends the fields marked *sent*; the server adds the others.

| Field | Type | Sent by the customer | Meaning |
| --- | --- | --- | --- |
| `packageId` | string or `null` | yes, required | A `packageId` of the catalogue, or `null` when she has not chosen a package |
| `package` | string or `null` | no, added by the server | The catalogue `name` of `packageId` at the time of the request, `null` when `packageId` is `null`. The existing Admin field for the package name |
| `shootType` | string | only when `packageId` is `null` | With a package, the server copies the package's `shootType`. Without one, what she wants to shoot, in her words |
| `preferredStart` | string | yes, required | The time she would like, ISO 8601 with `+07:00` |
| `extras` | list of strings | yes, required, may be `[]` | Names from the catalogue's shared `extras` list, each at most once |
| `headcount` | integer | see below | Number of people |

`headcount` depends on the package:

| `packageId` | `headcount` |
| --- | --- |
| a `perPerson` package (`pkg-ky-yeu`) | Required, a whole number within the package's `headcountLimits` (1 to 100) |
| a `fixed` package | Refused |
| `null` (no package chosen yet) | Optional, a whole number from 1 to 100 when given, kept so that Thảo knows the size of the group. Thảo still confirms the count with the customer before proposing a per-person package (PO 16) |

The preferred time is a wish for the consultation, not a schedule: it is not checked against opening hours, other bookings or today's date (PO 22). A past date or today is accepted.

## Which thread a message goes to

A customer has at most one thread that has no booking and is not `Hoàn thành` (PO 17), here called **the open thread**. The seed has two such threads for Linh (`conv-linh-1024` and `conv-linh-pending`, PO 17's seed exception); then the open thread is the one with the latest message. Her third thread, `conv-linh-1020`, is linked to the historical booking GS-1020 and is never the open thread.

| Sent | `conversationId` | Goes to |
| --- | --- | --- |
| `text` | omitted (services page) | The open thread. If there is none, the not-`Hoàn thành` thread with the latest message. If there is none either, a new thread (PO 24) |
| `text` | a thread of hers that is not `Hoàn thành` | That thread, also when it has a booking: asking to change or cancel goes there (PO 3, 15, 24) |
| `bookingRequest` | omitted (services page) | The open thread; a new thread if there is none (PO 24) |
| `bookingRequest` | a thread of hers with no booking, not `Hoàn thành` | That thread |
| `bookingRequest` | a thread of hers that has a booking, not `Hoàn thành` | The open thread, and the answer carries its `conversationId` so the client moves there. A new thread only if there is no open thread. Vy's explanation of PO 24 given to Hằng, confirmed again by Vy on 27/11/2026; the local PO 24 text and [conversations-admin.md](conversations-admin.md) still say "opens a new thread" |
| `text` or `bookingRequest` | a thread of hers that is `Hoàn thành` | The open thread; a new thread if there is none. See *Messages sent from a `Hoàn thành` thread* |

### Messages sent from a `Hoàn thành` thread

Source: Vy's confirmation of 27/11/2026, passed on by Hằng. It replaces the earlier explanation that a text sent there stays in the old thread.

- The `Hoàn thành` thread stays `Hoàn thành` and is read-only: no message is added to it and its status, proposal and booking do not change.
- A `text` or a `bookingRequest` sent with its `conversationId` goes to the customer's open thread (no booking, not `Hoàn thành`) when she has one, otherwise to a new thread.
- This is a routing branch of its own. With no open thread it does **not** fall back to another thread that has a booking (for example the not-`Hoàn thành` thread with the latest message): it opens a new thread. The rule for a `text` sent from the services page (row 1 of the table) is not changed by it.
- The answer carries the `conversationId` of the thread that actually received the message, never the `Hoàn thành` one.

PO 15 says a message after `Hoàn thành` always opens a new thread, and PO 24 says a booking request from a booked thread opens a new thread. Vy needs to bring both PO rows in line with these confirmations; this contract does not edit `PO-DECISIONS.md`. On the Admin side, [conversations-admin.md](conversations-admin.md) already answers an Admin reply to a completed thread with `409 INVALID_STATUS`, and its transition table still says that later customer messages open a new thread; Yến owns that file and confirms or updates it.

A new thread has a new `conversationId`, the customer from the token, `status` `Chưa trả lời`, `currentProposal` `null` and `bookingCode` `null`.

A `text` message never changes the thread's status, its current proposal or its booking (PO 36). A text such as "em đồng ý" or "em muốn đổi sang buổi sáng" is a chat message: it does not accept a proposal (only `POST …/proposal-answers` does) and it does not end an agreement. A booking request added to a thread whose current proposal is `declined`, or that has no proposal, leaves the thread as it is; Thảo decides whether to send a proposal. A booking request added to a thread whose current proposal is `pending` or `accepted` is the subject of the next section.

### A booking request after an agreed time (PO 36)

**What PO 36 requires.** When the thread that receives a `bookingRequest`, after the routing above, has no booking, is `Đã chốt lịch` and its current proposal is `accepted`:

- A request for another day, another time or another package ends the agreed time at once. The thread goes back to `Đang tư vấn`, and **Tạo booking** is blocked with the reason `Khách đã gửi yêu cầu đổi giờ`. A booking can no longer be created from the old time. Thảo checks the schedule and sends a proposal, which may repeat the old time; only the customer's acceptance of that proposal brings the thread back to `Đã chốt lịch` and allows a booking.
- A request that only adds a costume rental (Thuê trang phục) keeps the time and `Đã chốt lịch`. Thảo records the extra when she creates the booking; the price does not change (PO 6) and costumes are not checked for clashes (PO 10).
- A request that adds an extra needing more people or more time, such as `Trang điểm`, needs Thảo to check the schedule and send a new proposal that the customer accepts again.
- A chat message (`text`) changes nothing (above).

What the server must also guarantee, from [AGENTS.md](../../AGENTS.md) §1 and §6: ending an agreement and creating a booking from it cannot both succeed (they run under the same lock on the thread, and whichever comes second sees the result of the first); the earlier proposal, the customer's acceptance and every message stay in the thread's history; a refused request (400, 403, 404) ends nothing.

**Not decided yet.** The points below are open, to be agreed with Vy (shared conversation functions and schema) and Yến ([conversations-admin.md](conversations-admin.md), [bookings-admin.md](bookings-admin.md)). Neither the server nor the mock implements PO 36 until a later line in *Changes* records the choice:

1. **How an ended agreement appears.** One option: a fourth value of `currentProposal.status`, for example `invalidated`, with the proposal kept as the current one so that Thảo still sees what had been agreed. It would need a schema value and a shared function that ends the agreement atomically (Vy), and the value and the booking refusal in Yến's contracts.
2. **What "another time" is compared with.** `request.preferredStart` is the customer's wish, while the agreed times are the ones Thảo proposed: for GS-1024 Linh asked for 09:00 and agreed to make-up at 13:00 and the shoot at 14:00. A request that only adds a costume but still carries her first wish (09:00) would look like another time. Options include comparing with the start of the proposal's earliest item, comparing with the request the agreement came from, or a request that says it only changes the extras.
3. **How a costume-only request is recognised.** The catalogue's extras have no flag for "costume" or "needs people or time"; today they are `Trang điểm`, `Thuê áo cử nhân` and `Thuê áo dài`. Also open: whether removing an extra, or adding `Trang điểm` to a package that already includes make-up, keeps the agreement.
4. **A changed request while a proposal is `pending`.** PO 36 names only an agreed time. Whether a `pending` proposal stays answerable after a request for another day, time or package, or ends too. The examples below send two booking requests while `prop-linh-pending` is pending and expect it unchanged; if it ends, those examples change too.
5. **The head count** of a per-person package: PO 36 does not name it, but a different count changes the total price of the proposal.
6. **Answering an ended proposal.** Which `409` message `POST …/proposal-answers` gives.

## Common rules

- Who may call: `customer` only. No token or a bad token: `401 UNAUTHENTICATED` `Bạn cần đăng nhập.`. Another role: `403 FORBIDDEN` `Bạn không có quyền thực hiện thao tác này.`.
- A `conversationId`, in the path or in the body of `POST /api/conversations/messages`, is a string that is not empty after trimming and has at most 100 characters (the length of the string as sent). When the body has the field, it must be such a string: `null` does not mean "omitted" and is refused like any other non-string; only leaving the field out means the services page.
- An invalid ID answers `400 VALIDATION_FAILED` with `details.fields.conversationId` `Mã hội thoại không hợp lệ.`: a path ID that cannot be URL-decoded or that breaks the rule above once decoded, and a body `conversationId` that is not a string, is empty after trimming or is longer than 100 characters. It is checked with the other fields of the request, so the same `400` can list other fields too.
- A valid ID is looked up exactly as sent (after URL-decoding for the path): it is not trimmed or otherwise changed to find the thread. A valid ID no thread has: `404 NOT_FOUND` `Không tìm thấy hội thoại này.`. Then a thread of another customer: `403 FORBIDDEN` `Bạn không có quyền thực hiện thao tác này.`, as for other resources ([README](README.md#authentication)). Validation (400) always comes before 404, and 404 before 403.
- Query parameters other than the mock-only `?mode=` are refused with `400 VALIDATION_FAILED`. A body field not in this contract is refused field by field with `Trường này không được hỗ trợ.`, including `package`, `price`, `customerId` and `status`. Broken JSON: `400 VALIDATION_FAILED` `Nội dung gửi lên không phải JSON hợp lệ.`.
- A failed request changes nothing: no message, no new thread, no change of proposal or status.
- `500 INTERNAL` `Có lỗi xảy ra, vui lòng thử lại.` for an unexpected error and in mock `error` mode. In `empty` mode the list is `[]` and a detail keeps its object with `messages: []`.

## GET /api/conversations

Who may call it: `customer`. Her own threads only, as summaries.

Success `200`: `{ "conversations": [ … ] }`, the thread with the latest message first, then by `conversationId`. `[]` when she has none.

## GET /api/conversations/{conversationId}

Who may call it: `customer`, owner of the thread.

Success `200`: `{ "conversation": { … } }`, the summary and `messages[]` oldest first.

## POST /api/conversations/messages

Who may call it: `customer`.

Request body (JSON):

| Field | Type | Required | Limits |
| --- | --- | --- | --- |
| `kind` | string | yes | `text` or `bookingRequest` |
| `conversationId` | string | no | A thread of hers. Omitted when sending from the services page. When present: not empty after trimming, at most 100 characters, never `null` (see *Common rules*) |
| `text` | string | yes | Trimmed, 1 to 2000 characters, as Admin's reply. For a booking request it is the visible text of the message |
| `request` | object | with `bookingRequest` only | The *sent* fields of *The booking request payload*; refused with `text` |

Checked in this order: token and role; body fields, including the form of `conversationId` (400); whether that thread exists (404), then whether it is hers (403); then the thread is chosen as in *Which thread a message goes to*.

Success `201`: `{ "conversation": { … } }`, the detail of the thread that received the message, with the new message last. Its `conversationId` is the thread to show; it differs from the one sent when the message was moved to the open thread or a new one.

Field messages in `details.fields`:

| Field | Case | Message |
| --- | --- | --- |
| `kind` | missing or not one of the two | `Loại tin nhắn không hợp lệ.` |
| `conversationId` | present but not a string (also `null`), empty after trimming, or longer than 100 | `Mã hội thoại không hợp lệ.` |
| `text` | missing or empty after trimming | `Nhập nội dung tin nhắn.` |
| `text` | longer than 2000 | `Tin nhắn tối đa 2000 ký tự.` |
| `request` | missing or not an object with `bookingRequest` | `Nhập thông tin yêu cầu đặt lịch.` |
| `request.packageId` | missing, or a string that is no catalogue package | `Chọn gói chụp có trong danh mục.` |
| `request.shootType` | missing or empty when `packageId` is `null`; longer than 100 | `Nhập loại buổi chụp (tối đa 100 ký tự).` |
| `request.shootType` | sent with a package | `Trường này không được hỗ trợ.` |
| `request.preferredStart` | missing or not `YYYY-MM-DDTHH:MM(:SS)+07:00` | `Chọn ngày giờ mong muốn.` |
| `request.extras` | not a list, a name not in the catalogue's shared `extras` list, or a name twice | `Dịch vụ thêm không hợp lệ.` |
| `request.headcount` | missing or outside the limits for a per-person package; outside 1 to 100 without a package | `Nhập số người nguyên từ 1 đến 100.` |
| `request.headcount` | sent with a fixed package | `Gói cố định không nhận số người.` |
| any other field, also inside `request` | not in the contract | `Trường này không được hỗ trợ.` |

`request.extras` is checked against the shared `extras` list of the catalogue only. A package's own `extras` (the list the package detail of [catalogue.md](catalogue.md) shows) is not a further limit on a booking request: Thảo settles the extras in the proposal. `request.headcount` for a `perPerson` package is checked against that package's `headcountLimits`; a `fixed` package refuses it. The message `Nhập số người nguyên từ 1 đến 100.` names 1 to 100 because that is the range of the only `perPerson` package of the three agreed ones (`pkg-ky-yeu`) and of a request without a package; this contract does not design what happens to that message if the catalogue limits change.

The limits 2000 (same as Admin's reply) and 100 for `shootType`, the optional 1–100 headcount without a package, the validation of `conversationId` above (`null` refused, no trimming for the lookup) and the check of extras against the shared list are design choices of this contract *(Hằng's decision)*, not PO decisions. So are another customer's thread answering `403` rather than `404`, the list order by latest message, and the server texts of a `proposalAnswer`.

## POST /api/conversations/{conversationId}/proposal-answers

Who may call it: `customer`, owner of the thread.

Request body (JSON), exactly:

| Field | Type | Required | Limits |
| --- | --- | --- | --- |
| `proposalId` | string | yes | Non-empty, at most 100 characters |
| `decision` | string | yes | `accepted` or `declined` |

Checked in this order, and the first failure answers:

| Status | `code` | When | `message` |
| --- | --- | --- | --- |
| 401, 403 | | Token and role, as in *Common rules* | |
| 400 | `VALIDATION_FAILED` | A field missing or wrong (`proposalId`: `Thiếu mã đề xuất.`; `decision`: `Chọn đồng ý hoặc từ chối.`) or not in the contract, or an invalid path ID (`conversationId`: `Mã hội thoại không hợp lệ.`, see *Common rules*) | `Dữ liệu chưa hợp lệ.` |
| 404 | `NOT_FOUND` | No such thread | `Không tìm thấy hội thoại này.` |
| 403 | `FORBIDDEN` | The thread is another customer's | `Bạn không có quyền thực hiện thao tác này.` |
| 409 | `INVALID_STATUS` | The thread has a booking or is `Hoàn thành` | `Hội thoại này đã có booking, không thể trả lời đề xuất.` |
| 404 | `NOT_FOUND` | No proposal with this ID in this thread | `Không tìm thấy đề xuất này.` |
| 409 | `INVALID_STATUS` | The proposal exists but is not `currentProposal` (replaced, PO 18, 23) | `Đề xuất này đã được thay bằng đề xuất mới.` |
| 409 | `INVALID_STATUS` | The current proposal is already `accepted` or `declined` | `Bạn đã trả lời đề xuất này.` |

On success the server appends a `proposalAnswer` message (`proposalId`, `decision`, `senderId` from the token and the text `Đã đồng ý lịch đề xuất.` or `Đã từ chối lịch đề xuất.`) and:

| `decision` | `currentProposal.status` | Thread `status` |
| --- | --- | --- |
| `accepted` | `accepted` | `Đã chốt lịch`. Admin can now create the booking from this proposal |
| `declined` | `declined` | Unchanged (`Đang tư vấn`). Thảo may send a new proposal |

Success `201`: `{ "conversation": { … } }`, the updated detail. An answer only settles the proposal it names. Booking creation re-checks on the server that the current proposal is accepted ([bookings-admin.md](bookings-admin.md)); a later Admin proposal replaces it and needs a new answer ([conversations-admin.md](conversations-admin.md)).

## Examples

**Order and data.** The examples are sent after `README.md`, `admin.md`, `auth.md`, `availability.md`, `bookings-admin.md`, `catalogue.md` and `conversations-admin.md` to one freshly started mock. At this point, compared with the fresh seed:

- `conv-linh-1024` is linked to `GS-1024` (created by `bookings-admin.md`), `Đã chốt lịch`, current proposal `prop-linh-afternoon` accepted. In the fresh mock seed, which the UI uses, its `bookingCode` is still `null`. The server seed (`server/db/seed/bookings.js`) already links GS-1024 to it, so on the server it is in this state from the start.
- `conv-linh-pending` is Linh's open thread: `Đang tư vấn`, current proposal `prop-linh-pending` pending, no booking. This is the same as in the fresh seed.
- `conv-linh-1020` is linked to the historical `GS-1020`, `Đã chốt lịch`, current proposal `prop-linh-1020` accepted, last message on 15/10/2026. It is the same as in the fresh seed.
- `conv-first-reply` belongs to Bảo (`u-bao`).

**PA#4.** The PA#4 runner resets and seeds the database and starts a fresh Express before this file, so these examples see the server seed and the requests above them in this file only. On the server seed the three threads are already in the state above; no other contract file has to run first. The PA#3 mock sequence is preserved in [mock/pa3/conversations-customer.md](mock/pa3/conversations-customer.md).

Linh's list is therefore, latest message first: `conv-linh-1024` (19/10/2026 09:02), `conv-linh-pending` (18/10/2026 09:01), `conv-linh-1020` (15/10/2026 08:02).

**How `messages` is written.** The contract-check compares a list item by item, by position: the first item of the example with the first message, the second with the second, and so on; a `…` written as an item matches only the message at its own position, and it does not skip to the last one. So each example writes every message of the thread at that point, oldest first, including the ones added by the examples before it. The messages written before are shown by their seed `messageId`, `senderId`, `kind` and kind-specific fields, with `, …` for the rest; the new message is written in full, with `"…"` only for its generated `messageId` and `sentAt`. Before the examples, `conv-linh-1024` has 3 messages (`bookingRequest`, `proposal`, `proposalAnswer`) and `conv-linh-pending` has 2 (`bookingRequest`, `proposal`).

These examples add messages to `conv-linh-1024` and `conv-linh-pending`, send a chat message to `conv-linh-pending` while `prop-linh-pending` is still pending, decline `prop-linh-pending` and, through Thảo, replace it with a new pending proposal on 28/10/2026. The replacement uses Yến's endpoint of [conversations-admin.md](conversations-admin.md) and comes last, so the examples before it do not depend on it. They create no booking and no payment and touch neither GS-1024 nor `conv-linh-1020`, so `gallery.md`, `payments.md` and `reminders.md`, sent later, see the same bookings as before. Linh is the only customer in the demo accounts; no second customer is added.

**Not in the examples, for HTTP tests that read IDs from the answers:** accepting a proposal (a static example could only answer an existing pending ID once, and the only one, `prop-linh-pending`, is used here for the refusal); a new thread when the customer has no open thread (Linh always has `conv-linh-pending`); a message after `Hoàn thành` (no thread is `Hoàn thành` at this point of the suite); a per-person request with `pkg-ky-yeu` (the catalogue seed has it; it is left to a test so that the open thread does not get one more message). The test plan: start a fresh mock; as Thảo send a proposal to `conv-linh-pending` and read its `proposalId` from the answer; as Linh accept it and check `Đã chốt lịch` and `accepted`; answer it again (409); as Thảo replace it, then answer the old ID (409) and the new one; check that a failed answer leaves the detail unchanged.

**PO 36 and the examples.** The agreed case of PO 36 is not among the examples yet, and the examples above are no evidence that it works. A static example could reach it: on the seed, Linh's only pending proposal, `prop-linh-pending`, can be accepted with its known ID, then a booking request for another day sent to `conv-linh-pending`. But that same proposal is the one the decline example below declines, and the contract-check cannot read an ID from an answer (only `{{token:…}}` and `{{file:…}}` are replaced), so Thảo's later proposals, whose IDs are generated, cannot be accepted in an example. Accepting `prop-linh-pending` before the decline would change the decline and the two refusals after it. The other accepted proposals without a booking belong to customers that are not demo accounts (`conv-offer-accepted`, Hoa), and the seed is not changed to fit an example. So, once the open points are decided and the server implements them, PO 36 is checked by HTTP tests in `server/test/` that read each ID from the answers: Thảo proposes in `conv-linh-pending`, Linh accepts, then the cases of *What PO 36 requires* (a chat message, another day, another time, another package, only a costume, make-up added), the refusal of `POST /api/admin/bookings` from the old time (Yến's endpoint), a new proposal and its acceptance. Where the order of the examples could be changed instead is for Hằng to decide.

Test plan for messages from a `Hoàn thành` thread and from a booked thread. Each test starts its own fresh mock and reads every `conversationId`, `proposalId` and booking code from the answers. The seed is not changed, no fixture is added, and the static examples above keep their order.

**Setup on every fresh mock.** In the fresh seed Linh has three threads: `conv-linh-1024` (accepted proposal, `bookingCode` `null`) and `conv-linh-pending` have no booking (PO 17's seed exception), so neither can yet be taken as the only open thread; `conv-linh-1020` is linked to GS-1020 (`Đã đặt lịch`, remaining not paid) and is `Đã chốt lịch`:

1. As Thảo, create the booking from `conv-linh-1024` with `POST /api/admin/bookings`, as [bookings-admin.md](bookings-admin.md) does, and read the code from the answer (`GS-1024`). On the server the seed already links GS-1024 to `conv-linh-1024`: skip this step there, and step 3 checks it.
2. Bring `conv-linh-1020` to `Hoàn thành` through the endpoints, as the *Edit, link, `Nhận ảnh`* test of [gallery.md](gallery.md) does on GS-1020: save a choice, pay the remaining, Tuấn sets the edit job `Hoàn thành`, Thảo sets the final link, Linh presses `Nhận ảnh`. GS-1020 and `conv-linh-1020` are in the seed; this step can only run once the gallery and staff handlers, the 12 previews of GS-1020 and its `editedPhotos` snapshot exist.
3. Check the precondition with `GET /api/conversations` as Linh: `conv-linh-1024` has `bookingCode` `GS-1024`; `conv-linh-1020` has status `Hoàn thành`; `conv-linh-pending` is the **only** thread with `bookingCode` `null` that is not `Hoàn thành` (A). If the list differs, the test stops as a failed precondition, not as a routing failure.

Below, "the `Hoàn thành` thread" is `conv-linh-1020`.

The cases:

1. **With an open thread.** After the setup, a `text` and then a `bookingRequest` sent with the `Hoàn thành` thread's ID each answer `201` with `conversationId` `conv-linh-pending` and the new message last. `GET` the `Hoàn thành` thread before and after: same messages, status `Hoàn thành`, same proposal and booking.
2. **Without an open thread.** After the setup, also take `conv-linh-pending` out of the open state through the endpoints: Thảo proposes a free time, Linh accepts, Thảo creates its booking. Check the precondition again with `GET /api/conversations`: `conv-linh-1024` and `conv-linh-pending` both have a `bookingCode`, the `Hoàn thành` thread is still `Hoàn thành`, and no thread of Linh's has `bookingCode` `null` without being `Hoàn thành`. Then a `text` sent with the `Hoàn thành` thread's ID answers `201` with a **new** `conversationId`, status `Chưa trả lời`, no proposal or booking; it is added neither to `conv-linh-1024` nor to `conv-linh-pending`. A second message sent the same way goes to that new thread, now the open thread. Repeat with a `bookingRequest` on another fresh mock with the same setup.
3. **From a booked thread (B).** B is `conv-linh-1024`; before sending, check that its detail has `bookingCode` `GS-1024` (step 1 of the setup), so the test never runs against the seed's unlinked thread. With the setup's state, a `bookingRequest` with B goes to `conv-linh-pending`; with the state of case 2, to a new thread. A `text` with B stays in B in both states.
4. **Nothing else moves.** In each case the receiving thread's status, proposal and booking are unchanged, B and the `Hoàn thành` thread are unchanged apart from a `text` that stays in B, and a refused request (bad body, unknown or foreign ID) adds nothing anywhere. `proposal-answers` on the `Hoàn thành` thread answers `409`.

Linh's list. Her three threads, latest message first; Bảo's are not in it:

```http
GET /api/conversations HTTP/1.1
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{ "conversations": [
  { "conversationId": "conv-linh-1024", "customerId": "u-linh", "customerName": "Nguyễn Thùy Linh", "status": "Đã chốt lịch", "currentProposal": { "proposalId": "prop-linh-afternoon", "status": "accepted", … }, "bookingCode": "GS-1024" },
  { "conversationId": "conv-linh-pending", "customerId": "u-linh", "customerName": "Nguyễn Thùy Linh", "status": "Đang tư vấn", "currentProposal": { "proposalId": "prop-linh-pending", "status": "pending", … }, "bookingCode": null },
  { "conversationId": "conv-linh-1020", "customerId": "u-linh", "customerName": "Nguyễn Thùy Linh", "status": "Đã chốt lịch", "currentProposal": { "proposalId": "prop-linh-1020", "status": "accepted", … }, "bookingCode": "GS-1020" }
] }
```

No token:

```http
GET /api/conversations HTTP/1.1
```

```http
HTTP/1.1 401 Unauthorized
Content-Type: application/json

{ "error": { "code": "UNAUTHENTICATED", "message": "Bạn cần đăng nhập." } }
```

An Admin uses the Admin paths, not these:

```http
GET /api/conversations HTTP/1.1
Authorization: Bearer {{token:thao}}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{ "error": { "code": "FORBIDDEN", "message": "Bạn không có quyền thực hiện thao tác này." } }
```

Linh opens the thread with the pending proposal. Its two seed messages are a booking request and a proposal, each with the fields of its kind:

```http
GET /api/conversations/conv-linh-pending HTTP/1.1
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{ "conversation": { "conversationId": "conv-linh-pending", "customerId": "u-linh", "customerName": "Nguyễn Thùy Linh", "status": "Đang tư vấn", "bookingCode": null,
  "currentProposal": { "proposalId": "prop-linh-pending", "status": "pending", "packageId": "pkg-tot-nghiep-premium", "package": "Gói Tốt nghiệp Premium", "price": 1800000, "extras": ["Trang điểm"],
    "items": [
      { "label": "Trang điểm", "resources": ["staff:mai"], "start": "2026-10-24T13:00:00+07:00", "end": "2026-10-24T14:00:00+07:00" },
      { "label": "Chụp ảnh", "resources": ["staff:tuan", "room:phong-b"], "start": "2026-10-24T14:00:00+07:00", "end": "2026-10-24T16:00:00+07:00" }
    ], … },
  "messages": [
    { "messageId": "msg-linh-pending-1", "senderId": "u-linh", "sentAt": "2026-10-18T09:00:00+07:00", "kind": "bookingRequest", "text": "Em muốn chụp tốt nghiệp có trang điểm lúc 09:00 ngày 24/10.",
      "request": { "packageId": "pkg-tot-nghiep-premium", "package": "Gói Tốt nghiệp Premium", "shootType": "Tốt nghiệp cá nhân", "preferredStart": "2026-10-24T09:00:00+07:00", "extras": ["Trang điểm"] } },
    { "messageId": "msg-linh-pending-2", "senderId": "u-thao", "sentAt": "2026-10-18T09:01:00+07:00", "kind": "proposal", "text": "Studio đề xuất trang điểm 13:00 với Mai, chụp 14:00 với Tuấn tại Phòng B.",
      "proposalId": "prop-linh-pending", "packageId": "pkg-tot-nghiep-premium", "package": "Gói Tốt nghiệp Premium", "price": 1800000, "extras": ["Trang điểm"],
      "items": [
        { "label": "Trang điểm", "resources": ["staff:mai"], "start": "2026-10-24T13:00:00+07:00", "end": "2026-10-24T14:00:00+07:00" },
        { "label": "Chụp ảnh", "resources": ["staff:tuan", "room:phong-b"], "start": "2026-10-24T14:00:00+07:00", "end": "2026-10-24T16:00:00+07:00" }
      ], … }
  ] } }
```

Another customer's thread:

```http
GET /api/conversations/conv-first-reply HTTP/1.1
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{ "error": { "code": "FORBIDDEN", "message": "Bạn không có quyền thực hiện thao tác này." } }
```

A thread that does not exist:

```http
GET /api/conversations/conv-khong-co HTTP/1.1
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 404 Not Found
Content-Type: application/json

{ "error": { "code": "NOT_FOUND", "message": "Không tìm thấy hội thoại này." } }
```

In the booked thread, Linh asks a question. It stays there and changes nothing else:

```http
POST /api/conversations/messages HTTP/1.1
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{ "kind": "text", "conversationId": "conv-linh-1024", "text": "Em muốn hỏi studio có chỗ gửi xe không ạ?" }
```

```http
HTTP/1.1 201 Created
Content-Type: application/json

{ "conversation": { "conversationId": "conv-linh-1024", "status": "Đã chốt lịch", "bookingCode": "GS-1024",
  "messages": [
    { "messageId": "msg-linh-1024-1", "senderId": "u-linh", "kind": "bookingRequest", "request": { "packageId": "pkg-tot-nghiep-premium", … }, … },
    { "messageId": "msg-linh-1024-2", "senderId": "u-thao", "kind": "proposal", "proposalId": "prop-linh-afternoon", … },
    { "messageId": "msg-linh-1024-3", "senderId": "u-linh", "kind": "proposalAnswer", "proposalId": "prop-linh-afternoon", "decision": "accepted", … },
    { "messageId": "…", "senderId": "u-linh", "sentAt": "…", "kind": "text", "text": "Em muốn hỏi studio có chỗ gửi xe không ạ?" }
  ], … } }
```

From the booked thread she sends a new booking request without a package. It goes to her open thread `conv-linh-pending` (PO 24 as explained by Vy), and the answer names that thread:

```http
POST /api/conversations/messages HTTP/1.1
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{ "kind": "bookingRequest", "conversationId": "conv-linh-1024", "text": "Lớp em muốn chụp kỷ yếu khoảng 40 bạn, sáng 07/11 ạ.", "request": { "packageId": null, "shootType": "Kỷ yếu lớp", "preferredStart": "2026-11-07T08:00:00+07:00", "extras": [], "headcount": 40 } }
```

```http
HTTP/1.1 201 Created
Content-Type: application/json

{ "conversation": { "conversationId": "conv-linh-pending", "status": "Đang tư vấn", "bookingCode": null,
  "messages": [
    { "messageId": "msg-linh-pending-1", "senderId": "u-linh", "kind": "bookingRequest", "request": { "packageId": "pkg-tot-nghiep-premium", … }, … },
    { "messageId": "msg-linh-pending-2", "senderId": "u-thao", "kind": "proposal", "proposalId": "prop-linh-pending", … },
    { "messageId": "…", "senderId": "u-linh", "sentAt": "…", "kind": "bookingRequest", "text": "Lớp em muốn chụp kỷ yếu khoảng 40 bạn, sáng 07/11 ạ.", "request": { "packageId": null, "package": null, "shootType": "Kỷ yếu lớp", "preferredStart": "2026-11-07T08:00:00+07:00", "extras": [], "headcount": 40 } }
  ], … } }
```

From the services page (no `conversationId`), with the Premium package. It also goes to the open thread; the server adds the package name and shoot type:

```http
POST /api/conversations/messages HTTP/1.1
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{ "kind": "bookingRequest", "text": "Em muốn chụp thêm buổi tốt nghiệp có trang điểm lúc 09:00 ngày 31/10.", "request": { "packageId": "pkg-tot-nghiep-premium", "preferredStart": "2026-10-31T09:00:00+07:00", "extras": ["Trang điểm"] } }
```

```http
HTTP/1.1 201 Created
Content-Type: application/json

{ "conversation": { "conversationId": "conv-linh-pending", "status": "Đang tư vấn", "bookingCode": null,
  "messages": [
    { "messageId": "msg-linh-pending-1", "senderId": "u-linh", "kind": "bookingRequest", "request": { "packageId": "pkg-tot-nghiep-premium", … }, … },
    { "messageId": "msg-linh-pending-2", "senderId": "u-thao", "kind": "proposal", "proposalId": "prop-linh-pending", … },
    { "messageId": "…", "senderId": "u-linh", "kind": "bookingRequest", "text": "Lớp em muốn chụp kỷ yếu khoảng 40 bạn, sáng 07/11 ạ.", "request": { "packageId": null, "headcount": 40, … }, … },
    { "messageId": "…", "senderId": "u-linh", "sentAt": "…", "kind": "bookingRequest", "text": "Em muốn chụp thêm buổi tốt nghiệp có trang điểm lúc 09:00 ngày 31/10.", "request": { "packageId": "pkg-tot-nghiep-premium", "package": "Gói Tốt nghiệp Premium", "shootType": "Tốt nghiệp cá nhân", "preferredStart": "2026-10-31T09:00:00+07:00", "extras": ["Trang điểm"] } }
  ], … } }
```

A headcount with a fixed package, a price, and a time without the offset are refused field by field. Nothing is added:

```http
POST /api/conversations/messages HTTP/1.1
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{ "kind": "bookingRequest", "text": "Nhóm em 3 người.", "request": { "packageId": "pkg-tot-nghiep-premium", "preferredStart": "2026-10-31 09:00", "extras": [], "headcount": 3, "price": 1 } }
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{ "error": { "code": "VALIDATION_FAILED", "message": "Dữ liệu chưa hợp lệ.", "details": { "fields": { "request.preferredStart": "Chọn ngày giờ mong muốn.", "request.headcount": "Gói cố định không nhận số người.", "request.price": "Trường này không được hỗ trợ." } } } }
```

The booked thread cannot answer a proposal any more:

```http
POST /api/conversations/conv-linh-1024/proposal-answers HTTP/1.1
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{ "proposalId": "prop-linh-afternoon", "decision": "declined" }
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{ "error": { "code": "INVALID_STATUS", "message": "Hội thoại này đã có booking, không thể trả lời đề xuất." } }
```

A proposal ID that is not in the thread:

```http
POST /api/conversations/conv-linh-pending/proposal-answers HTTP/1.1
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{ "proposalId": "prop-khong-co", "decision": "accepted" }
```

```http
HTTP/1.1 404 Not Found
Content-Type: application/json

{ "error": { "code": "NOT_FOUND", "message": "Không tìm thấy đề xuất này." } }
```

A decision that is neither value:

```http
POST /api/conversations/conv-linh-pending/proposal-answers HTTP/1.1
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{ "proposalId": "prop-linh-pending", "decision": "ok" }
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{ "error": { "code": "VALIDATION_FAILED", "message": "Dữ liệu chưa hợp lệ.", "details": { "fields": { "decision": "Chọn đồng ý hoặc từ chối." } } } }
```

While `prop-linh-pending` is still pending, Linh writes about another time in a chat message. A `text` changes nothing (*Which thread a message goes to*): the thread stays `Đang tư vấn` and the proposal stays `pending`. This is only the existing `text` rule; it is not the agreed case of PO 36, whose booking-request behaviour is not implemented yet (*A booking request after an agreed time (PO 36)*):

```http
POST /api/conversations/messages HTTP/1.1
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{ "kind": "text", "conversationId": "conv-linh-pending", "text": "Em muốn đổi sang buổi sáng được không ạ?" }
```

```http
HTTP/1.1 201 Created
Content-Type: application/json

{ "conversation": { "conversationId": "conv-linh-pending", "status": "Đang tư vấn", "bookingCode": null,
  "currentProposal": { "proposalId": "prop-linh-pending", "status": "pending", "packageId": "pkg-tot-nghiep-premium", … },
  "messages": [
    { "messageId": "msg-linh-pending-1", "senderId": "u-linh", "kind": "bookingRequest", "request": { "packageId": "pkg-tot-nghiep-premium", … }, … },
    { "messageId": "msg-linh-pending-2", "senderId": "u-thao", "kind": "proposal", "proposalId": "prop-linh-pending", … },
    { "messageId": "…", "senderId": "u-linh", "kind": "bookingRequest", "text": "Lớp em muốn chụp kỷ yếu khoảng 40 bạn, sáng 07/11 ạ.", "request": { "packageId": null, "headcount": 40, … }, … },
    { "messageId": "…", "senderId": "u-linh", "kind": "bookingRequest", "text": "Em muốn chụp thêm buổi tốt nghiệp có trang điểm lúc 09:00 ngày 31/10.", "request": { "packageId": "pkg-tot-nghiep-premium", … }, … },
    { "messageId": "…", "senderId": "u-linh", "sentAt": "…", "kind": "text", "text": "Em muốn đổi sang buổi sáng được không ạ?" }
  ], … } }
```

Linh declines the pending proposal. This is the endpoint at work, not a seeded refusal:

```http
POST /api/conversations/conv-linh-pending/proposal-answers HTTP/1.1
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{ "proposalId": "prop-linh-pending", "decision": "declined" }
```

```http
HTTP/1.1 201 Created
Content-Type: application/json

{ "conversation": { "conversationId": "conv-linh-pending", "status": "Đang tư vấn", "bookingCode": null,
  "currentProposal": { "proposalId": "prop-linh-pending", "status": "declined", … },
  "messages": [
    { "messageId": "msg-linh-pending-1", "senderId": "u-linh", "kind": "bookingRequest", "request": { "packageId": "pkg-tot-nghiep-premium", … }, … },
    { "messageId": "msg-linh-pending-2", "senderId": "u-thao", "kind": "proposal", "proposalId": "prop-linh-pending", … },
    { "messageId": "…", "senderId": "u-linh", "kind": "bookingRequest", "text": "Lớp em muốn chụp kỷ yếu khoảng 40 bạn, sáng 07/11 ạ.", "request": { "packageId": null, "headcount": 40, … }, … },
    { "messageId": "…", "senderId": "u-linh", "kind": "bookingRequest", "text": "Em muốn chụp thêm buổi tốt nghiệp có trang điểm lúc 09:00 ngày 31/10.", "request": { "packageId": "pkg-tot-nghiep-premium", … }, … },
    { "messageId": "…", "senderId": "u-linh", "kind": "text", "text": "Em muốn đổi sang buổi sáng được không ạ?", … },
    { "messageId": "…", "senderId": "u-linh", "sentAt": "…", "kind": "proposalAnswer", "text": "Đã từ chối lịch đề xuất.", "proposalId": "prop-linh-pending", "decision": "declined" }
  ], … } }
```

Changing her mind afterwards is refused, and the proposal stays declined:

```http
POST /api/conversations/conv-linh-pending/proposal-answers HTTP/1.1
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{ "proposalId": "prop-linh-pending", "decision": "accepted" }
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{ "error": { "code": "INVALID_STATUS", "message": "Bạn đã trả lời đề xuất này." } }
```

Thảo sends a new time with the Admin endpoint of [conversations-admin.md](conversations-admin.md) (Yến). It replaces `prop-linh-pending`; its ID comes from the answer. This and the next example need that endpoint in Express: until it exists they fail as a missing dependency, not as a fault of the customer API:

```http
POST /api/admin/conversations/conv-linh-pending/proposals HTTP/1.1
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{"packageId":"pkg-tot-nghiep-premium","items":[{"label":"Trang điểm","resources":["staff:mai"],"start":"2026-10-28T13:00:00+07:00","end":"2026-10-28T14:00:00+07:00"},{"label":"Chụp ảnh","resources":["staff:tuan","room:phong-b"],"start":"2026-10-28T14:00:00+07:00","end":"2026-10-28T16:00:00+07:00"}]}
```

```http
HTTP/1.1 201 Created
Content-Type: application/json

{ "conversation": { "conversationId": "conv-linh-pending", "status": "Đang tư vấn", "bookingCode": null, "currentProposal": { "proposalId": "…", "status": "pending", "packageId": "pkg-tot-nghiep-premium", … }, … } }
```

An answer to the replaced proposal no longer counts:

```http
POST /api/conversations/conv-linh-pending/proposal-answers HTTP/1.1
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{ "proposalId": "prop-linh-pending", "decision": "accepted" }
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{ "error": { "code": "INVALID_STATUS", "message": "Đề xuất này đã được thay bằng đề xuất mới." } }
```

What an acceptance answers, for the HTTP test above (not sent by the contract-check, because the current ID is only known from the previous answer):

```json
{ "conversation": { "conversationId": "conv-linh-pending", "status": "Đã chốt lịch", "bookingCode": null,
  "currentProposal": { "proposalId": "<the new ID>", "status": "accepted", … },
  "messages": [ …, { "kind": "proposalAnswer", "text": "Đã đồng ý lịch đề xuất.", "proposalId": "<the new ID>", "decision": "accepted", … } ], … } }
```

## Changes

- 2026-12-09: Examples follow a fresh seed and a fresh Express per file (PA#4). The chat message that leaves a proposal pending moves before the decline, while the seed's `prop-linh-pending` is still pending, so it no longer depends on Thảo's replacement proposal (Yến's `POST /api/admin/conversations/{conversationId}/proposals`). It now checks `prop-linh-pending` `pending`, `Đang tư vấn` and five messages; the decline example adds that message, six messages. The replacement and the refused answer to the replaced proposal keep their order and expectations and stay a dependency on Yến's endpoint. Rules, fields, messages and endpoints are unchanged. PO 36 for a booking request after an agreed time, and the invalidation of the agreed proposal, are still not implemented.

- 2026-11-27: first version, four endpoints. No mock handler or front-end code calls them yet.
- 2026-11-27: messages sent from a `Hoàn thành` thread follow Vy's new confirmation (passed on by Hằng): the old thread stays read-only, the message goes to the open thread or, if there is none, a new thread, never to another booked thread; the answer names the receiving thread. A booking request from a booked thread keeps going to the open thread (confirmed again). PO 15/24 are left for Vy to align and the Admin side for Yến. Test plan added for both routes. Endpoints, fields and examples unchanged. No mock handler or front-end code calls them yet.
- 2026-11-27: the test plan for messages from a `Hoàn thành` or booked thread now sets up every fresh mock by creating GS-1024 from `conv-linh-1024` before taking `conv-linh-pending` as the only open thread, checks that precondition, takes both threads out of the open state for the case without one and checks again, and checks that B is linked to its booking before sending. Rules, endpoints and examples unchanged; no seed change.
- 2026-11-27: final review after the GS-1020 merge (`0ca5392`). Linh's list example has her three threads, `conv-linh-1020` last by latest message, and *Order and data* says so; the test setup brings `conv-linh-1020` to `Hoàn thành` and names what that needs. `currentProposal` and the `proposal` message list `editedPhotos`, Yến's confirmed snapshot, marked as not yet in `conversations-admin.md` or the mock. The draft limits and choices Hằng approved are marked *(Hằng's decision)*. Routing rules, endpoints and the other examples unchanged. No mock handler or front-end code calls them yet.
- 2026-11-28: examples corrected after the mock handler (`e9e01af`) and its tests (`41e9e75`). The contract-check compares `messages` by position, so `[ {…}, …, <new message> ]` compared the new message with the third message of the thread; four examples failed (GET `conv-linh-pending`, the text to `conv-linh-1024`, the Premium request from the services page, the decline). Each example now writes the thread's messages in order, with the messages added by the examples before it, and the new message in full at its position; the request without a package from `conv-linh-1024` is written the same way. `currentProposal` and `proposal` messages end with `, …` so that `editedPhotos` can be added. *Common rules* and the field tables now state the `conversationId` validation already decided (string not empty after trimming, at most 100 characters, `null` refused, no trimming for the lookup, 400 before 404 before 403), that extras are checked against the shared catalogue list only, and why the headcount message says 1 to 100. Endpoints, routing, statuses and the mock's behaviour unchanged. No front-end code calls them yet.
- 2026-11-29: Documented the shared makeupRequired proposal snapshot for PO 32; corrected the stale note about editedPhotos integration.
- 2026-12-08: PO 36. *What PO 36 requires* states the PO's behaviour for a booking request after an agreed time and that a `text` changes nothing; the server's duties (one lock with booking creation, history kept, nothing ended by a refused request) are listed; *Not decided yet* lists six open points (how an ended agreement appears, what "another time" is compared with, how a costume-only request is recognised, a `pending` proposal, the head count, the `409` message) for Vy and Yến. No new field, status value or error is decided: `currentProposal.status` keeps its three values. Added an example of a chat message that leaves Thảo's new proposal pending (behaviour that already existed), explained why the agreed case of PO 36 is not an example yet, and noted that the server seed already links GS-1024 to `conv-linh-1024`. Neither the mock nor the server implements PO 36 yet; the chat and request screens, which already call these endpoints, follow once the open points are decided.
