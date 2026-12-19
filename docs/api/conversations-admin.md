# Admin conversations (A1)

**Demo conversation ID: `conv-linh-1024`.** Both sides use `conversationId` for the thread and `proposalId` for a specific offer. Thảo sends `conversationId` together with her three staff assignments to [create the booking](bookings-admin.md#post-apiadminbookings) after Linh accepts. Its linked code is `GS-1024`. The separate pending UI example is `conv-linh-pending`.

## Shared conversation and chat data

The list returns summaries. Detail and both writes return a summary plus the chat history. The customer chat and A1 read the same records. Each successful write updates the thread and appends its message together, so a reload from either role sees the same result.

| Summary field | Type and meaning |
| --- | --- |
| `conversationId`, `customerId`, `customerName` | Strings. Stable thread ID, customer account ID (e.g. `u-linh`) and display name. |
| `status` | One of the four conversation states in the transition table below. |
| `currentProposal` | `null` before the first offer. Otherwise an object with `proposalId`, `status`, `packageId`, `package`, `price`, `editedPhotos`, `extras`, `items` and, for a per-person class package, `headcount`. Package name, total price in đồng and any agreed extras are a snapshot taken when the offer is issued. The schedule is an ordered array of milestones with `label`, `resources`, `start` and `end`, as in [bookings-admin.md](bookings-admin.md). |
| `currentProposal.status` | `pending` while the customer is considering this offer, `declined` after refusal, `accepted` after agreement, or `invalidated` after a material booking-request change before booking creation (PO 36). Only the customer who owns the conversation can answer the current pending offer. |
| `currentProposal.invalidationReason` | `Khách đã gửi yêu cầu đổi giờ` when this proposal is `invalidated`; otherwise `null`. A1 displays this reason and disables **Tạo booking** until a new proposal is accepted. |
| `currentProposal.invalidatedAt` | The instant this proposal was invalidated, as an ISO timestamp at `+07:00`; otherwise `null`. Both invalidation fields are present on every proposal object. |
| `currentProposal.resourceDetails` | Array of `{id, name}` for the distinct resource keys in `items[].resources[]`, in first-use order. `id` matches the key; `name` is the shared availability resource display name, or `null` for a legacy resource without a label. Same meaning as `resourceDetails` in [bookings-admin.md](bookings-admin.md). The same field is on every `proposal` message in `messages[]`. A1 shows these names and never the keys. |
| `bookingCode` | `null` until booking creation succeeds, then the linked booking's code. It stays populated after a cancellation or completion. |

Detail adds `messages[]`, oldest first in insertion order. Every entry has `messageId`, `senderId` (from the token), `sentAt` (ISO time at +07:00), `kind` and `text` (visible Vietnamese content). Each `kind` adds the following data:

| Kind | Shared payload |
| --- | --- |
| `text` | Customer question or admin reply. |
| `bookingRequest` | `request` with `shootType`, `preferredStart`, `extras` (array of names) and both `packageId` and `package` (catalogue ID and display name, both `null` when undecided). For per-person pricing include the requested `headcount` when known. Thảo confirms any missing count with the customer before proposing a package. |
| `proposal` | `proposalId`, the proposed `items` and the same package, price, editedPhotos, extras and applicable headcount snapshot as `currentProposal`. Also carries `invalidationReason` and `invalidatedAt` from its linked proposal, including after replacement. The chat retains earlier offers and their snapshots. |
| `proposalAnswer` | `proposalId` and `decision` (`accepted` or `declined`). A customer action in Hằng's flow records the answer. Free text alone does not settle the offer. |

| Event | Result |
| --- | --- |
| Customer opens a conversation | `Chưa trả lời`, no proposal or booking. |
| First admin reply (text or an offer) | `Đang tư vấn`. Later text replies preserve the current state. |
| Customer declines the current offer | Keep `Đang tư vấn`, mark that offer `declined`. Thảo may propose another time in the same thread as often as needed. Each new offer has a new ID and starts `pending`. |
| Customer accepts the current offer | Mark it `accepted` and set `Đã chốt lịch`. A1 enables **Tạo booking** when the current offer is accepted and `bookingCode` is null. Creation fills in the code. |
| Customer changes the preferred day/time, package, headcount, a non-costume extra or shootType when no package is chosen, before booking creation | Invalidate the current `pending` or `accepted` proposal, populate its reason and timestamp, and set `Đang tư vấn`. Keep the current proposal pointer until Admin sends another offer. Changes to Trang điểm always invalidate. No earlier request counts as a change. A declined proposal is not changed. A1 disables **Tạo booking** and displays `Khách đã gửi yêu cầu đổi giờ`. |
| Customer changes only extras classified by the studio as costumes | Preserve the proposal status, agreed time and conversation status. Costume-only additions and removals preserve the agreement. Ordinary chat, the same request and order-only changes also preserve it. Classification comes from the customer service's trusted server-owned costume names. |
| Admin sends a new offer after request-side invalidation | Allow a new proposal, including the previous time, after the normal schedule checks. The new proposal is `pending` with both invalidation fields `null`. Keep `Đang tư vấn` and require fresh customer agreement before **Tạo booking** is enabled. |
| A proposal is invalidated or replaced | Retain all earlier messages, proposal snapshots and recorded answers. Invalidation updates the linked proposal's status and metadata atomically with the new bookingRequest. Its original message content and snapshot are preserved, and its invalidation metadata remains visible in history. |
| Admin sends another offer after agreement, before booking | Invalidate the previous agreement, append a new `proposalId` with `pending`, clear the agreement and return to `Đang tư vấn`. Disable **Tạo booking** until the customer accepts this new offer. |
| Admin changes or cancels the booking | Keep `Đã chốt lịch` and the booking link. A customer can still send an ordinary question in that thread. A bookingRequest explicitly sent from this booked, active thread goes to the same customer's open thread (no booking and unfinished), or a new thread if none exists. Return the receiving conversationId. |
| Customer presses **Nhận ảnh** and the booking completes | Set `Hoàn thành`. The completed thread stays read-only. Route both text and bookingRequest to the same customer's open thread, or create one if absent. Return the receiving conversationId. |

Customer decisions identify both the thread and the offer. An answer for a previous offer cannot change the current offer or unlock creation. Mark superseded offers in chat by comparing their IDs with `currentProposal.proposalId`. Only Hằng’s customer action accepts or declines the current pending ID. A stale answer cannot settle its replacement (PO 18, 23). Booking creation still enforces the agreement on the server.

PO 36 compares the new booking request with the latest persisted request in that thread, including the requested time. A linked booking keeps its agreement under the existing routing rules. Request-side invalidation and persistence of the new bookingRequest belong to one transaction under the shared conversation lock. Pending-proposal invalidation, headcount changes and explicit costume classification follow the shared PO36 handoff decisions. The fresh seed has accepted, pending and declined proposals with both invalidation fields `null`; the examples below use those fixtures. Invalidated proposals are exercised by HTTP integration tests.

From the services page, a message or booking request goes to the customer’s unfinished thread without a booking. If seed data has more than one, use the one with the latest message. Without one, a booking request opens a new thread, while ordinary chat continues the most recently messaged unfinished thread (or opens one if none exists). Ordinary text explicitly sent to an unfinished booked thread stays there. The table follows Vy’s clarification of PO 15/24 recorded in Hằng’s conversations-customer.md at b8d2773.

## Access, errors and example order

All four operations require an `admin` bearer token. Common errors are `401 UNAUTHENTICATED` (missing/invalid token), `403 FORBIDDEN` (any other role), `400 VALIDATION_FAILED` (unexpected query/body fields, malformed JSON or invalid input) and `500 INTERNAL` (server error). They use the [shared error envelope](README.md), with a Vietnamese message and `details.fields` for field errors. A path `conversationId` is a nonempty string of at most 100 characters. An unknown conversation gives `404 NOT_FOUND`. The GET operations take no body. All four operations reject business query parameters and accept the mock-only `?mode=normal|slow|error|empty` override. Failed writes leave the thread unchanged.

The PA#4 grader reseeds before each contract file. The accepted thread `conv-linh-1024` already links to GS-1024, and `conv-linh-pending` awaits a decision. The writes use `conv-first-reply` for the first reply and `conv-reschedule-offer` for a new offer after a decline. The accepted offer in `conv-offer-accepted` belongs to another customer.

## GET /api/admin/conversations

List all conversation summaries in ascending `conversationId` order. Success: `200 { "conversations": [...] }`, including an empty array when there are no threads. Common errors apply. The first seeded ID is `conv-customer2-question`.

```http
GET /api/admin/conversations HTTP/1.1
Authorization: Bearer {{token:thao}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{ "conversations": [{ "conversationId": "conv-customer2-question", "status": "Đang tư vấn", "currentProposal": null, "bookingCode": null, … }, {…}, …] }
```

## GET /api/admin/conversations/{conversationId}

Open one thread. Success: `200 { "conversation": ... }` with the detail fields above. Common errors and unknown thread (404) apply. These examples distinguish agreement, linkage and a still-unanswered proposal.

```http
GET /api/admin/conversations/conv-linh-1024 HTTP/1.1
Authorization: Bearer {{token:thao}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{ "conversation": {
  "conversationId": "conv-linh-1024", "customerId": "u-linh", "customerName": "Nguyễn Thùy Linh",
  "status": "Đã chốt lịch", "bookingCode": "GS-1024",
  "currentProposal": { "proposalId": "prop-linh-afternoon", "status": "accepted", "invalidationReason": null, "invalidatedAt": null, "packageId": "pkg-tot-nghiep-premium",
    "package": "Gói Tốt nghiệp Premium", "price": 1800000, "editedPhotos": 30, "makeupRequired": true, "extras": ["Trang điểm"], "items": [
  {
    "label": "Trang điểm",
    "resources": [
      "staff:mai"
    ],
    "start": "2026-10-24T13:00:00+07:00",
    "end": "2026-10-24T14:00:00+07:00"
  },
  {
    "label": "Chụp ảnh",
    "resources": [
      "staff:tuan",
      "room:phong-b"
    ],
    "start": "2026-10-24T14:00:00+07:00",
    "end": "2026-10-24T16:00:00+07:00"
  }
], "resourceDetails": [{ "id": "staff:mai", "name": "Mai" }, { "id": "staff:tuan", "name": "Tuấn" }, { "id": "room:phong-b", "name": "Phòng B" }] },
  "messages": [ … ]
} }
```

```http
GET /api/admin/conversations/conv-linh-pending HTTP/1.1
Authorization: Bearer {{token:thao}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{ "conversation": { "conversationId": "conv-linh-pending", "status": "Đang tư vấn", "bookingCode": null,
  "currentProposal": { "proposalId": "…", "status": "pending", "invalidationReason": null, "invalidatedAt": null, "packageId": "…", "items": […], … }, "messages": […], … } }
```

```http
GET /api/admin/conversations/conv-reschedule-offer HTTP/1.1
Authorization: Bearer {{token:thao}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{ "conversation": { "conversationId": "conv-reschedule-offer", "status": "Đang tư vấn", "bookingCode": null,
  "currentProposal": { "proposalId": "…", "status": "declined", "invalidationReason": null, "invalidatedAt": null, "packageId": "…", "items": […], … }, "messages": […], … } }
```

## POST /api/admin/conversations/{conversationId}/messages

Send exactly `{ "text": "..." }`. Trim outer whitespace and require 1–2000 characters. The server appends an admin `text` message. Its first reply changes `Chưa trả lời` to `Đang tư vấn`. Replying after booking is allowed until completion. Success: `201 { "conversation": ... }` with the updated detail. Common errors and 404 apply. A completed thread returns `409 INVALID_STATUS`.

```http
POST /api/admin/conversations/conv-first-reply/messages HTTP/1.1
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{
  "text": "Studio sẽ kiểm tra lịch cho bạn."
}
```

```http
HTTP/1.1 201 Created
Content-Type: application/json

{ "conversation": { "conversationId": "conv-first-reply", "status": "Đang tư vấn", "currentProposal": null, "bookingCode": null,
  "messages": [{…}, { "messageId": "…", "senderId": "u-thao", "sentAt": "…", "kind": "text", "text": "Studio sẽ kiểm tra lịch cho bạn." }], … } }
```

## Make-up snapshot (PO 32)

Each proposal message and currentProposal includes server-owned makeupRequired, a boolean saved when the proposal is sent: package includesMakeup OR the selected request extras contain Trang điểm. The package extras menu alone never selects makeup. Known selected makeup is sufficient even for a legacy package without includesMakeup; if no makeup was selected and the package metadata is missing/invalid, return 500 INTERNAL without appending a proposal. New seed packages all carry the metadata. Later catalogue or request changes do not change the current proposal snapshot; only a new proposal does.

For a proposal without makeup, items must not contain a makeup-only staff resource; refuse it with 400 VALIDATION_FAILED and details.fields.items = Booking này không có trang điểm, không thêm nhân sự trang điểm. A proposal requiring makeup must include a resource eligible for makeup; otherwise 400 with details.fields.items = Thêm mốc trang điểm và nhân sự phù hợp. These checks precede opening-hour and clash checks. No client makeupRequired field is accepted. Existing generic item validation still applies.

## POST /api/admin/conversations/{conversationId}/proposals

Send `packageId` (a nonempty catalogue ID) and `items`. For a per-person class package also send `headcount`, an integer from 1 to 100 inclusive. Omit it for a fixed-price package. The server looks up the package by `packageId` in the shared catalogue. For `pricing: "perPerson"`, catalogue `price` is the unit price and the proposal snapshots `price * headcount` as its total. For `pricing: "fixed"`, it snapshots catalogue `price` unchanged and refuses `headcount`. It snapshots the selected request extras at no charge. The proposal and resulting booking retain this agreed total when catalogue prices later change. Premium uses `pkg-tot-nghiep-premium`. Hằng’s catalogue seed prices the class package at 350,000 đồng per person for 240 minutes and 60 edited photos per booking. Missing, non-integer or out-of-range counts, or any count on a fixed-price offer, return 400 with `details.fields.headcount`. A request can suggest a different package from the final offer. A1 obtains staff and rooms from Vy’s planned `GET /api/availability/resources` (ID, name and role); schedule items use the resource keys from availability. Supply 1–10 chronological milestones. Each takes a trimmed `label` (1–100 characters) and the resource IDs and time fields from [availability.md](availability.md#post-apiavailabilitycheck). A1 uses that check to show clashes and suggested times. On send, validate each half-open interval against the superadmin’s current weekday/weekend opening hours at +07:00; past dates and same-day appointments are allowed. An out-of-hours interval returns `409 INVALID_STATUS` and a Vietnamese reason naming the hours. Recheck the items against the current schedule, append a proposal message with the new ID and schedule, and set `currentProposal` to the new pending offer. Sending a proposal reserves no slot.

At send time copy the catalogue’s positive integer `editedPhotos` onto the proposal message and expose that same value in `currentProposal`. It applies to the whole booking at any headcount. Refuse client-supplied `editedPhotos` (400). Missing or invalid catalogue limits return `500 INTERNAL` without appending a message.

Success: `201 { "conversation": ... }` with updated detail. Common errors and 404 apply (unknown conversation, package or resource). Invalid items return 400 with field keys such as `items[0].end`. A clash returns `409 SLOT_CLASH` with a reason in words and the first conflicting resource and interval. A linked booking or completed thread returns `409 INVALID_STATUS`. With `bookingCode: null`, Thảo may replace a pending, declined, accepted or invalidated offer. A successful replacement sets `Đang tư vấn`, supersedes the old offer and requires fresh agreement. A failed replacement preserves the previous offer and its decision. Creation and replacement must agree on the same current offer even if they arrive concurrently.

```http
POST /api/admin/conversations/conv-reschedule-offer/proposals HTTP/1.1
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{
  "packageId": "pkg-tot-nghiep-premium",
  "items": [
    {
      "label": "Trang điểm",
      "resources": [
        "staff:mai"
      ],
      "start": "2026-10-26T13:00:00+07:00",
      "end": "2026-10-26T14:00:00+07:00"
    },
    {
      "label": "Chụp ảnh",
      "resources": [
        "staff:tuan",
        "room:phong-b"
      ],
      "start": "2026-10-26T14:00:00+07:00",
      "end": "2026-10-26T16:00:00+07:00"
    }
  ]
}
```

```http
HTTP/1.1 201 Created
Content-Type: application/json

{ "conversation": { "conversationId": "conv-reschedule-offer", "status": "Đang tư vấn", "bookingCode": null,
  "currentProposal": { "proposalId": "…", "status": "pending", "invalidationReason": null, "invalidatedAt": null, "packageId": "pkg-tot-nghiep-premium",
    "package": "Gói Tốt nghiệp Premium", "price": 1800000, "editedPhotos": 30, "makeupRequired": true, "extras": ["Trang điểm"], "items": [
  {
    "label": "Trang điểm",
    "resources": [
      "staff:mai"
    ],
    "start": "2026-10-26T13:00:00+07:00",
    "end": "2026-10-26T14:00:00+07:00"
  },
  {
    "label": "Chụp ảnh",
    "resources": [
      "staff:tuan",
      "room:phong-b"
    ],
    "start": "2026-10-26T14:00:00+07:00",
    "end": "2026-10-26T16:00:00+07:00"
  }
], "resourceDetails": [{ "id": "staff:mai", "name": "Mai" }, { "id": "staff:tuan", "name": "Tuấn" }, { "id": "room:phong-b", "name": "Phòng B" }] }, "messages": […], … } }
```

A clash at creation can leave an accepted offer without a booking. On the separate `conv-offer-accepted` fixture, the following attempts first keep the old agreement and then replace it with a pending offer:

```http
POST /api/admin/conversations/conv-offer-accepted/proposals HTTP/1.1
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{"packageId":"pkg-tot-nghiep-premium","items":[{"label":"Trang điểm","resources":["staff:mai"],"start":"2026-10-26T05:00:00+07:00","end":"2026-10-26T06:00:00+07:00"},{"label":"Chụp ảnh","resources":["staff:tuan","room:phong-b"],"start":"2026-10-26T06:00:00+07:00","end":"2026-10-26T08:00:00+07:00"}]}
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{ "error": { "code": "INVALID_STATUS", "message": "Lịch 05:00–06:00 ngày 26/10/2026 nằm ngoài giờ mở cửa 08:00–20:00." } }
```

```http
POST /api/admin/conversations/conv-offer-accepted/proposals HTTP/1.1
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{"packageId":"pkg-tot-nghiep-premium","items":[{"label":"Trang điểm","resources":["staff:mai"],"start":"2026-10-26T13:00:00+07:00","end":"2026-10-26T14:00:00+07:00"},{"label":"Chụp ảnh","resources":["staff:tuan","room:phong-b"],"start":"2026-10-26T14:00:00+07:00","end":"2026-10-26T16:00:00+07:00"}]}
```

```http
HTTP/1.1 201 Created
Content-Type: application/json

{ "conversation": { "conversationId": "conv-offer-accepted", "status": "Đang tư vấn", "bookingCode": null, "currentProposal": { "proposalId": "…", "status": "pending", "invalidationReason": null, "invalidatedAt": null, "packageId": "pkg-tot-nghiep-premium", … }, … } }
```

For example, a customer request can contain `{"shootType":"Chân dung CV","preferredStart":"2026-10-17T09:00:00+07:00","extras":["Trang điểm"],"packageId":"pkg-chan-dung-cv","package":"Chân dung CV"}`. When undecided, send `"packageId":null,"package":null`. Thảo explicitly confirms the count on the proposal even when the request included one.

## Changes

- 2026-12-18: The seed adds GS-1019, Phúc's CV shoot of 10/10/2026 (make-up Mai, shoot Tuấn in Phòng B), `Hoàn thành` with both payments, the final link and one booking review, so the public reviews of G1 are not empty on a fresh seed (Vy, PA#4 rubric criterion 3). Its conversation `conv-phuc-1019` (`Hoàn thành`) appears in `GET /api/admin/conversations`. No rule, field or error changes.

- 2026-12-09: Clarify request-side invalidation for shootType without a chosen package and absent earlier requests, and preserve declined proposals, matching the shared PO36 handoff.

- 2026-12-09: Document PO 36 invalidated proposals, invalidationReason and invalidatedAt on current proposals and proposal messages, the costume-only exception and fresh agreement after replacement. Extend fresh-seed examples with null invalidation metadata.

- 2026-12-08: Remove the historical PR #16 class-seed warning because the PA#4 seed includes the complete per-person package.

- 2026-12-08: Align the list example and linked booking with the PA#4 seed because the grader reseeds before each contract file.

- 2026-12-02: Include `resourceDetails` in the proposal-send response example, so the example covers the same display labels as the list and detail reads (`7ed6619`).
- 2026-11-29: Include the required Premium makeup milestone in the out-of-hours proposal example, so the request reaches the opening-hours check with a complete schedule under PO 32 (`7d0fb3d`).

- 2026-12-02: Added `resourceDetails` (`[{id, name}]`) to `currentProposal` and to each `proposal` message in the Admin detail and list responses, so A1 never shows resource keys such as `staff:mai`. Additive; the customer contract in conversations-customer.md is unchanged.

- 2026-11-29: Added the server-owned makeupRequired snapshot and schedule validation for optional makeup under PO 32; existing seeded proposals require makeup.

- 2026-11-29: Snapshot the catalogue photo limit on each offer and align customer message routing with b8d2773.

- 2026-11-27: Aligned catalogue pricing with Hằng’s committed catalogue.md (f74e98b). Catalogue price is per person for perPerson packages; proposal price is the total.

- 2026-11-27: Defined nullable request package IDs and the inclusive headcount limits.

- 2026-11-26: The list example checks the first unanswered thread and allows other summaries to carry a proposal object. Detail examples check the accepted, pending and declined proposals.

- 2026-11-26: Aligned both demo threads, customer routing, catalogue-backed offers, opening-hours checks and replacement after agreement with PO 16–18 and 22–24.

- 2026-11-26: Initial A1 contract for admin list, detail, reply and proposal actions. Documents the shared conversation ID, current proposal decision and booking link for the customer flow.
