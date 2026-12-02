# Admin notifications — the notification bell of the Admin screens

Owner: Yến. Conventions (base path, the `Authorization` header, the one error shape, the mock modes) are in [README.md](README.md). Demo accounts are in [`FRONTEND.md` §3](../../FRONTEND.md#3-demo-accounts). Issue #30.

The bell in the Admin header lists what the Admin has to do or should know: a customer waiting for a first reply, a customer's answer to a proposed time, a payment that went through or failed, previews a staff member has posted.

**Notifications are computed, not stored.** On every request the server derives the list from the records the other contracts already keep: conversations and their messages ([conversations-admin.md](conversations-admin.md)), bookings ([bookings-admin.md](bookings-admin.md)), their payments ([payments.md](payments.md)) and the previews of the shoot jobs ([staff-jobs.md](staff-jobs.md), [gallery.md](gallery.md)). There is no notification table and nothing to create, change or delete. When the underlying record changes, the next request shows the change: a conversation that gets its first reply drops out of the list, a new failed payment appears.

What PA#3 does **not** have, on purpose:

- no read or unread state, so no "mark as read" and no unread count on the bell;
- no realtime push and no polling. The list is loaded when the Admin opens the bell, and again with **Thử lại** after an error.

## GET /api/admin/notifications

Who may call it: `admin` only. `customer`, `staff` and `superadmin` get `403`.

There are no parameters and no body. The mock accepts its `?mode=normal|slow|error|empty` override, as on every endpoint.

Success `200`: `{ "notifications": [ … ] }`, newest first by `at`. Two notifications with the same `at` are ordered by `id`, ascending. A studio with nothing to report answers `{ "notifications": [] }`, and so does mock mode `empty`.

Each notification:

| Field | Type | Meaning |
| --- | --- | --- |
| `id` | string | Stable id derived from the record it comes from: `ntf-` followed by the conversation ID, message ID or payment ID, or `ntf-previews-<booking code>`. The same record gives the same id on every request |
| `kind` | string | One of the kinds in the table below |
| `message` | string | One Vietnamese sentence, safe to show as is. It never joins pieces with `·`, `•`, `\|` or `/` |
| `at` | string | ISO 8601 with `+07:00`: when the event happened, as the table below says for each kind |
| `bookingCode` | string or `null` | The booking the notification is about, for example `GS-1024`, so the screen can open A3. `null` when there is none |
| `conversationId` | string or `null` | The conversation the notification is about, so the screen can open A1. `null` for the kinds that come from a booking |

### Kinds

Approved addition, 2 December 2026: `editingCompleted` is computed from a stored edit-job completion report in [staff-jobs.md](staff-jobs.md). It has stable ID `ntf-editing-<jobId>`, `at` equal to the actual report time, the booking code, `conversationId: null` and message `<staff> đã chỉnh xong <n> ảnh cho booking <code>.`. There is one current notification per job, with no duplicate on repeated report. Reopening detailed work clears the report and removes this current completion notice. A final link locks further editing, while cancellation keeps its existing history. No email, unread flag, realtime push or second notification store is added. Job changes without a completion report do not generate this kind; legacy seed completions have no invented report timestamp.

Only events that the data of the existing contracts can show, with a time. `<name>` is the customer's display name (`customerName` of the conversation or booking), `<staff>` the display name of the staff account; amounts are written in đồng with dots, `540.000đ`; dates as `24/10/2026`.

| `kind` | One per | Comes from | `at` | `bookingCode` | `conversationId` | `message` |
| --- | --- | --- | --- | --- | --- | --- |
| `conversationUnanswered` | conversation in `Chưa trả lời` | the conversation status and its messages | `sentAt` of its latest message | `null` | the conversation | `<name> đã nhắn tin và đang chờ studio trả lời.` |
| `proposalAccepted` | `proposalAnswer` message with `decision` `accepted` | the message and the `proposal` message with the same `proposalId` | `sentAt` of the answer | the conversation's `bookingCode` now, or `null` | the conversation | `<name> đã đồng ý giờ đề xuất ngày <date>.` |
| `proposalDeclined` | `proposalAnswer` message with `decision` `declined` | as above | `sentAt` of the answer | the conversation's `bookingCode` now, or `null` | the conversation | `<name> đã từ chối giờ đề xuất ngày <date>.` |
| `depositPaid` | `deposit` payment in `Đã thanh toán` whose booking is no longer in `Chờ cọc 30%` | the payment and its booking | `settledAt` | the booking | `null` | `<name> đã thanh toán cọc <amount> cho booking <code>.` |
| `depositPaidSlotTaken` | `deposit` payment in `Đã thanh toán` whose booking is still in `Chờ cọc 30%` (the re-check found the slot taken, see [payments.md](payments.md)) | the payment and its booking | `settledAt` | the booking | `null` | `<name> đã thanh toán cọc <amount> cho booking <code> nhưng lịch đã có người đặt, cần đổi sang giờ trống.` |
| `remainingPaid` | `remaining` payment in `Đã thanh toán` | the payment and its booking | `settledAt` | the booking | `null` | `<name> đã thanh toán phần còn lại <amount> cho booking <code>.` |
| `paymentFailed` | payment in `Thất bại`, either type, including one that ran out of time | the payment and its booking | `settledAt` (its `expiresAt` when it ran out of time) | the booking | `null` | `Thanh toán cọc <amount> cho booking <code> không thành công.` for a deposit, `Thanh toán phần còn lại <amount> cho booking <code> không thành công.` for the remaining |
| `previewsUploaded` | booking with at least one preview photo | the booking's previews and the `shoot` assignee | `uploadedAt` of its latest preview | the booking | `null` | `<staff> đã đăng <n> ảnh xem trước cho booking <code>.` |

Rules that follow from the table:

- `<date>` is the date of the first milestone of the **answered** proposal, so an answer to an offer that was later replaced still names the time it answered.
- A payment still `Chờ thanh toán` gives no notification. It shows up as `paymentFailed` once it runs out of time, or as one of the paid kinds once it succeeds.
- `depositPaidSlotTaken` becomes `depositPaid` (same `id`, same `at`) once the Admin moves the booking to a free time and it reaches `Đã đặt lịch`, or cancels it.
- `previewsUploaded` is one notification per booking, not per photo: `<n>` is the number of previews the booking has now and `at` moves forward with each new upload. Only the `shoot` assignee can upload ([staff-jobs.md](staff-jobs.md)), so `<staff>` is that person.
- Records of cancelled bookings keep their notifications: they are part of the history the Admin may need.

Not notifications in PA#3, because the existing data has no time for them or no contract says they need the Admin: an ordinary job status change without the completion report described above, the customer's photo choice, `Nhận ảnh`, a new customer message in a thread that is no longer `Chưa trả lời`, and reminder e-mails.

Errors, checked in this order:

| Status | `code` | When | `message` (Vietnamese) |
| --- | --- | --- | --- |
| 401 | `UNAUTHENTICATED` | No token, a header that is not `Bearer <token>`, or an unknown token | `Bạn cần đăng nhập.` |
| 403 | `FORBIDDEN` | The role is not `admin` | `Bạn không có quyền thực hiện thao tác này.` |
| 500 | `INTERNAL` | Unexpected error, also in mock `error` mode | `Có lỗi xảy ra, vui lòng thử lại.` |

Data the examples need. This file is sent after `README.md`, `admin.md`, `auth.md`, `availability.md`, `bookings-admin.md`, `catalogue.md`, `conversations-admin.md`, `conversations-customer.md` and `gallery.md`, and before `payments.md`, so on the fresh mock at that point:

- GS-1024 is in `Chờ cọc 30%` with no payment yet. Its only notification is Linh's acceptance in `conv-linh-1024` (19/10/2026 09:02, seed).
- The newest event is Linh's decline of `prop-linh-pending` in `conv-linh-pending`, sent by `conversations-customer.md` while the examples run, so its `id` and `at` are `…`. The replacement offer after it is the Admin's own message and gives no notification.
- `conv-first-reply` got its first reply in `conversations-admin.md`, so no conversation is in `Chưa trả lời` any more.
- From the seed: GS-1023 (now `Đã hủy` after `bookings-admin.md`) has the paid deposit `pay-9003`; GS-1022 has `pay-9001`, `pay-9002` and three previews by Tuấn; GS-1020 has `pay-9005` and twelve previews. GS-1021's `pay-9004` is still `Chờ thanh toán`; 15 minutes after the mock starts it runs out of time and a `paymentFailed` with that time appears at the top of the list.
- The seeded answers of 19/10/2026 09:02 share one `at` and are ordered by `id`: `ntf-msg-linh-1024-3` first.

Examples. Thảo opens the bell. Linh's decline comes first; the GS-1024 acceptance is the sixth item:

```http
GET /api/admin/notifications HTTP/1.1
Authorization: Bearer {{token:thao}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{ "notifications": [
  { "id": "…", "kind": "proposalDeclined", "message": "Nguyễn Thùy Linh đã từ chối giờ đề xuất ngày 24/10/2026.", "at": "…", "bookingCode": null, "conversationId": "conv-linh-pending" },
  { "id": "ntf-pay-9003", "kind": "depositPaid", "message": "An đã thanh toán cọc 540.000đ cho booking GS-1023.", "at": "2026-10-23T08:01:00+07:00", "bookingCode": "GS-1023", "conversationId": null },
  { "id": "ntf-pay-9002", "kind": "remainingPaid", "message": "An đã thanh toán phần còn lại 1.260.000đ cho booking GS-1022.", "at": "2026-10-22T18:01:00+07:00", "bookingCode": "GS-1022", "conversationId": null },
  { "id": "ntf-previews-GS-1022", "kind": "previewsUploaded", "message": "Tuấn đã đăng 3 ảnh xem trước cho booking GS-1022.", "at": "2026-10-22T16:32:00+07:00", "bookingCode": "GS-1022", "conversationId": null },
  { "id": "ntf-pay-9001", "kind": "depositPaid", "message": "An đã thanh toán cọc 540.000đ cho booking GS-1022.", "at": "2026-10-22T08:01:00+07:00", "bookingCode": "GS-1022", "conversationId": null },
  { "id": "ntf-msg-linh-1024-3", "kind": "proposalAccepted", "message": "Nguyễn Thùy Linh đã đồng ý giờ đề xuất ngày 24/10/2026.", "at": "2026-10-19T09:02:00+07:00", "bookingCode": "GS-1024", "conversationId": "conv-linh-1024" }, … ] }
```

A customer has no Admin notifications:

```http
GET /api/admin/notifications HTTP/1.1
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{ "error": { "code": "FORBIDDEN", "message": "Bạn không có quyền thực hiện thao tác này." } }
```

A request with no token is refused:

```http
GET /api/admin/notifications HTTP/1.1
```

```http
HTTP/1.1 401 Unauthorized
Content-Type: application/json

{ "error": { "code": "UNAUTHENTICATED", "message": "Bạn cần đăng nhập." } }
```

## Changes

- 2026-11-30: Define the Admin-only read of notifications derived from existing conversation, payment and preview records for the Admin bell (issue #30). The feed uses those records and has no independent store (`4d462be`).

- 2026-12-02: an editing report may now carry an internal link candidate. The existing `editingCompleted` notification still links to the booking, where Admin reads the candidate; no URL is added to the notification schema and identical retries keep the same notification/time. A replacement candidate refreshes the report event, and reopening removes it.

- 2026-12-02: Vy approved a computed `editingCompleted` notification from the staff editing report; idempotent reports retain one notification, reopening removes it. The existing GET endpoint and sorting/error conventions remain.
