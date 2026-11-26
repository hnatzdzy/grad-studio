# Admin conversations (A1)

**Demo conversation ID: `conv-linh-1024`.** Both sides use `conversationId` for the thread and `proposalId` for a specific offer. Thảo passes `{ "conversationId": "conv-linh-1024" }` to [create the booking](bookings-admin.md#post-apiadminbookings) after Linh accepts. The linked code is `GS-1024`.

## Shared conversation and chat data

The list returns summaries. Detail and both writes return a summary plus the chat history. The customer chat and A1 read the same records. Each successful write updates the thread and appends its message together, so a reload from either role sees the same result.

| Summary field | Type and meaning |
| --- | --- |
| `conversationId`, `customerId`, `customerName` | Strings. Stable thread ID, customer account ID (e.g. `u-linh`) and display name. |
| `status` | One of the four conversation states in the transition table below. |
| `currentProposal` | `null` before the first offer. Otherwise an object with `proposalId`, `status` and `items`. The schedule is an ordered array of milestones with `label`, `resources`, `start` and `end`, as in [bookings-admin.md](bookings-admin.md). |
| `currentProposal.status` | `pending` while the customer is considering this offer, `declined` after refusal, `accepted` after agreement. Only the customer who owns the conversation can answer the current pending offer. |
| `bookingCode` | `null` until booking creation succeeds, then the linked booking's code. It stays populated after a cancellation or completion. |

Detail adds `messages[]`, oldest first in insertion order. Every entry has `messageId`, `senderId` (from the token), `sentAt` (ISO time at +07:00), `kind` and `text` (visible Vietnamese content). Each `kind` adds the following data:

| Kind | Shared payload |
| --- | --- |
| `text` | Customer question or admin reply. |
| `bookingRequest` | `request` with `shootType`, `preferredStart`, `extras` (array of names) and `package` (package name or `null` if undecided). |
| `proposal` | `proposalId` and a snapshot of the proposed `items`. The chat retains earlier offers even after a replacement. |
| `proposalAnswer` | `proposalId` and `decision` (`accepted` or `declined`). A customer action in Hằng's flow records the answer. Free text alone does not settle the offer. |

| Event | Result |
| --- | --- |
| Customer opens a conversation | `Chưa trả lời`, no proposal or booking. |
| First admin reply (text or an offer) | `Đang tư vấn`. Later text replies preserve the current state. |
| Customer declines the current offer | Keep `Đang tư vấn`, mark that offer `declined`. Thảo may propose another time in the same thread as often as needed. Each new offer has a new ID and starts `pending`. |
| Customer accepts the current offer | Mark it `accepted` and set `Đã chốt lịch`. A1 enables **Tạo booking** when the current offer is accepted and `bookingCode` is null. Creation fills in the code. |
| Admin changes or cancels the booking | Keep `Đã chốt lịch` and the booking link. A customer can still send an ordinary question in that thread. A new booking request after a booking exists opens a new thread. |
| Customer presses **Nhận ảnh** and the booking completes | Set `Hoàn thành`. Subsequent customer messages open a new thread. |

Customer decisions identify both the thread and the offer. An answer for a previous offer cannot change the current offer or unlock creation. These transitions follow [PO decisions 4, 12, 13 and 15](../team/PO-DECISIONS.md). Booking creation still enforces the agreement on the server.

## Access, errors and example order

All four operations require an `admin` bearer token. Common errors are `401 UNAUTHENTICATED` (missing/invalid token), `403 FORBIDDEN` (any other role), `400 VALIDATION_FAILED` (unexpected query/body fields, malformed JSON or invalid input) and `500 INTERNAL` (server error). They use the [shared error envelope](README.md), with a Vietnamese message and `details.fields` for field errors. A path `conversationId` is a nonempty string of at most 100 characters. An unknown conversation gives `404 NOT_FOUND`. The GET operations take no body or query. Failed writes leave the thread unchanged.

The suite starts one fresh mock. By the time this file runs, the earlier booking examples have linked `conv-linh-1024` to GS-1024 and left `conv-linh-pending` awaiting a decision. Read those threads here. Two additional fixture threads, `conv-first-reply` (first customer message only) and `conv-reschedule-offer` (a declined offer, no booking), exercise the two writes independently of Hằng's later examples. These examples leave GS-1024 waiting for its deposit for [payments.md](payments.md). In the UI walkthrough Linh instead starts her main thread before acceptance as specified in the booking contract.

## GET /api/admin/conversations

List all conversation summaries in ascending `conversationId` order. Success: `200 { "conversations": [...] }`, including an empty array when there are no threads. Common errors apply. The first seeded ID is `conv-first-reply`.

```http
GET /api/admin/conversations HTTP/1.1
Authorization: Bearer {{token:thao}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{ "conversations": [{ "conversationId": "conv-first-reply", "status": "Chưa trả lời", "currentProposal": null, "bookingCode": null, … }, …] }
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
  "currentProposal": { "proposalId": "prop-linh-afternoon", "status": "accepted", "items": [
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
] },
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
  "currentProposal": { "proposalId": "…", "status": "pending", "items": […] }, "messages": […], … } }
```

```http
GET /api/admin/conversations/conv-reschedule-offer HTTP/1.1
Authorization: Bearer {{token:thao}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{ "conversation": { "conversationId": "conv-reschedule-offer", "status": "Đang tư vấn", "bookingCode": null,
  "currentProposal": { "proposalId": "…", "status": "declined", "items": […] }, "messages": […], … } }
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

## POST /api/admin/conversations/{conversationId}/proposals

Send exactly `{ "items": [...] }` for the selected time. Supply 1–10 chronological milestones. Each takes a trimmed `label` (1–100 characters) and the resource IDs and time fields from [availability.md](availability.md#post-apiavailabilitycheck). A1 uses that check to show clashes and suggested times. On send, recheck the items against the current schedule, append a proposal message with the new ID and schedule, and set `currentProposal` to the new pending offer. Sending a proposal reserves no slot.

Success: `201 { "conversation": ... }` with updated detail. Common errors and 404 apply (unknown conversation or resource). Invalid items return 400 with field keys such as `items[0].end`. A clash returns `409 SLOT_CLASH` with a reason in words and the first conflicting resource and interval. A booked, agreed or completed thread returns `409 INVALID_STATUS`. Before agreement Thảo may replace a pending or declined offer.

```http
POST /api/admin/conversations/conv-reschedule-offer/proposals HTTP/1.1
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{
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
  "currentProposal": { "proposalId": "…", "status": "pending", "items": [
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
] }, "messages": […], … } }
```

## Changes

- 2026-11-26: Initial A1 contract for admin list, detail, reply and proposal actions. Documents the shared conversation ID, current proposal decision and booking link for the customer flow.
