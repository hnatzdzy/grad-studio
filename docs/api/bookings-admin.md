# Admin bookings

Owner: Trần Kim Yến. A1 creates a booking from an accepted conversation. A2 lists bookings and A3 opens the same records, including their payment history. A4 changes or cancels the appointment.

## Fields shared with the customer flow

| Field | Meaning |
| --- | --- |
| `code`, `conversationId`, `customerId`, `createdBy` | Server-assigned booking code, originating conversation ID, customer account ID, and the authenticated admin's account ID. A conversation can have one booking in its lifetime, including after cancellation. |
| `customerName` | Customer display name for A2/A3 and the customer booking view. |
| `status` | Booking state: `Chờ cọc 30%`, `Đã đặt lịch`, `Đã hủy` or `Hoàn thành`. |
| `shootType`, `packageId`, `package`, `price` | Shoot type, catalogue ID, display name and total in integer đồng. The server copies the package and price snapshot of the **current accepted proposal**. The package and price are locked on creation. |
| `headcount`, `extras` | For a per-person class package, copy the accepted integer headcount from 1 to 100. Total = catalogue `price` × headcount for `pricing: "perPerson"`; the accepted proposal already holds that total. Omit headcount for fixed-price packages. Extras are the agreed names from the request, as an array, with no surcharge. |
| `editedPhotos` | Positive integer photo limit for the whole booking, copied from the current accepted offer. The loader preserves the stored booking limit across restarts. Gallery uses this snapshot. Handling a missing booking limit (500 INTERNAL without saving a selection) belongs to Hằng. |
| `deposit`, `remaining` | Server-calculated amounts in đồng. Round 30% of the total to the nearest 1,000 đồng, then subtract the rounded deposit from the total. These amounts are independent of payment history. |
| `assignments` | Staff IDs: shoot and edit are required; makeup is required only when the accepted makeupRequired snapshot is true and refused when false. The staff view reads resulting jobs after confirmation. |
| `items` | Agreed milestones in chronological order. Each contains a Vietnamese `label`, `resources` (staff and room keys), `start` and `end` (ISO time at +07:00). Intervals are half-open. |
| `payments` | All payment attempts for this booking, oldest first (creation order). Each is the complete payment object defined by [payments.md](payments.md). Zero attempts gives `[]`. In every Admin booking response (list, detail, create, schedule, cancel, final link) each attempt also has `lateReceipt`, defined below. |
| `resourceDetails` | Array of `{id, name}` for the distinct milestone resource keys. `id` matches `items[].resources[]`; `name` is the shared availability resource display name, or `null` for legacy resources without a label. A2 shows the names, never the IDs. |
| `progress` | Read-only work/photo progress, defined below. Present in list, detail and write responses. |
| `finalFileUrl` | Absolute HTTPS URL of the finished files, initially `null`. |
| `editingHandoff` (optional) | Admin-only internal candidate from the edit job's saved handoff: `{ "url": <HTTPS URL>, "at": <server time>, "by": <editor ID> }`. Omitted until a candidate exists, preserving the existing booking shape for untouched jobs. Available on Admin list/detail/write responses; customer booking and gallery responses always omit this field and its values. |

The planned customer booking contract uses this same booking object for list and detail. Every payment includes `expiresAt`, equal to `createdAt` plus 15 minutes in the +07:00 timezone, as in `payments.md`. For the Premium example both contracts use the agreed catalogue ID `pkg-tot-nghiep-premium`. Until Hằng’s catalogue seed is integrated, new class proposals on this branch return 500 INTERNAL. Admin currently resolves packages from `mock/data/studio.json` in the proposal handler and during booking hydration. Hằng owns updates to the shared `mock/data/studio.json` seed. Her catalogue contract at commit `f74e98b` (outside main at a463ecb), with the actual seed verified at b8d2773, fixes `pkg-chan-dung-cv` and `pkg-ky-yeu`; the class package lasts 240 minutes and includes 60 edited photos for the whole booking. Catalogue `price` is a per-person unit price when `pricing` is `perPerson`. Proposal and booking `price` are agreed totals; booking creation does not reprice from the catalogue. Integration with Hằng’s updated seed is pending.

A2 reads `bookings[].status` and A3 reads `booking.status`. On both screens group `payments[]` by `type` (`deposit` or `remaining`) and read each attempt's `status` (`Chờ thanh toán`, `Đã thanh toán`, `Thất bại`). For an empty group show explanatory text (no attempt yet). The only payment statuses are the three above. A failed attempt stays in the history after a retry. A deposit can be `Đã thanh toán` while the booking is still `Chờ cọc 30%` if the slot was taken. Use the payment records even in this case. Deposit and balance use the rounding rule in [payments.md](payments.md).

### Late receipts (PO 35, PO 39)

A verified gateway success that reached the server at or after an attempt's deadline is a late receipt. Payments records it once on that attempt, which stays `Thất bại` ([payments.md](payments.md), PO 35). In every Admin booking response, the list included, each element of `payments[]` has `lateReceipt`: `null` when the attempt has no late receipt, otherwise exactly these six fields:

| Field | Meaning |
| --- | --- |
| `amount` | Verified amount received, integer đồng |
| `provider` | `vnpay` or `zalopay` |
| `transactionId` | The gateway's transaction number, a string |
| `receivedAt` | When the server received the verified result, ISO time at +07:00 |
| `label` | Always `nhận sau hạn` |
| `note` | Always `Studio hoàn tiền khoản này cho khách ngoài hệ thống. Khoản này không được tính vào cọc hay phần 70% đã thanh toán.` |

```json
{ "id": "pay-12", "bookingCode": "GS-1024", "type": "deposit", "amount": 540000, "status": "Thất bại",
  "createdAt": "…", "expiresAt": "…", "settledAt": "…",
  "lateReceipt": { "amount": 540000, "provider": "vnpay", "transactionId": "14822011", "receivedAt": "…",
    "label": "nhận sau hạn",
    "note": "Studio hoàn tiền khoản này cho khách ngoài hệ thống. Khoản này không được tính vào cọc hay phần 70% đã thanh toán." } }
```

No other value from the gateway record reaches the client: no redirect URL, signature, raw gateway fields or merchant reference. A late receipt is never counted as a paid deposit or a paid 70%, and it changes no booking, job, reminder or photo-selection state. Only an attempt with status `Đã thanh toán` counts as paid. A3 shows the amount, the label and the note on that attempt. The list carries the same value so that a list element equals its detail; showing it in A2 is optional (PO 39). This differs from a valid deposit kept after a clash (PO 19, PO 38): that attempt is `Đã thanh toán`, counts as the paid deposit, has `lateReceipt: null`, and the booking stays `Chờ cọc 30%` until Admin moves it. The fresh seed has no late receipt, so the examples below show `lateReceipt: null`.

### Display names and progress for A2/A3

`resourceDetails` resolves existing schedule keys through the same resource labels as availability. For example, `[{"id":"staff:mai","name":"Mai"},{"id":"staff:tuan","name":"Tuấn"},{"id":"room:phong-b","name":"Phòng B"}]`. The list can display “Trang điểm: Mai”, “Chụp ảnh: Tuấn” and “Phòng B” without a separate lookup or hard-coded names.

`progress` has `shootStatus` and `editStatus` (each `null` until jobs exist, otherwise `Chưa bắt đầu`, `Đang làm` or `Hoàn thành`), `previewsUploaded` (`true`, `false` or `null` when unknown), and `editing` (`null` when unknown, otherwise `{"done":12,"total":20}`). Counts describe actual edited images, with integer `0 <= done <= total`. A2 reads the server's job states rather than the date to distinguish “Chưa chụp”, “Đang chụp” and “Đã chụp”. A known editing count takes precedence and displays “Đã chỉnh 12/20”. A cancelled booking shows no progress subtitle. Unknown image counts stay unknown.

These fields are additive and shared with future customer/staff contracts. They cannot be set through Admin create, schedule, cancel or final-link bodies. GS-1022 has completed shoot/edit jobs and uploaded previews. Its editing count is unknown (`null`) because the PA#4 schema does not store the number of edited images. A stored preview or a successful preview upload makes `previewsUploaded` true. GS-1020 has previews and an unknown editing count. The gallery selection and the package limit do not measure completed edits. Missing photo metadata stays null. Future photo/staff handlers must keep these values aligned with their real records. No photo or staff write endpoint is added here.

## Access and common errors

All six endpoints require an authenticated `admin`. Each returns `401 UNAUTHENTICATED` for a missing/invalid token, `403 FORBIDDEN` for any other role (including superadmin), and `500 INTERNAL` for a server error. Use the [shared error envelope](README.md). Reject unknown query parameters with 400. The mock accepts the `?mode=normal|slow|error|empty` override on all six endpoints. Malformed JSON, invalid path codes (expected `^GS-[0-9]{4,}$`), missing/invalid fields and unexpected fields return `400 VALIDATION_FAILED` with a Vietnamese message and field errors in `details.fields` where applicable. Each operation lists its additional errors below. Failed writes leave the booking and related records unchanged.

## Starting data and example order

The PA#4 grader reseeds the server before each contract file and sends this file’s examples in order. Linh’s accepted conversation `conv-linh-1024` already links to GS-1024 on 24/10/2026. Her unanswered proposal in `conv-linh-pending` demonstrates the agreement guard. Hoa’s `conv-offer-accepted` has an accepted Premium proposal for 26/10/2026 and no booking. Creating from it allocates GS-1025, which then leads the list.

GS-1020 is Linh’s historical CV booking with a sent reminder. GS-1021 through GS-1023 belong to An. At the story clock (`APP_NOW=2026-10-23T14:00`), GS-1021 has a live deposit attempt `pay-9004`, created at 13:55 and expiring at 14:10 on 23/10/2026 in Vietnam. GS-1022 has completed shoot and edit jobs, a saved photo choice, both payments and no final link. GS-1023 is waiting with a paid deposit (`pay-9003`). The schedule example moves it from 23/10 to 25/10 and confirms it before cancellation.

## Make-up-free bookings (PO 32)

The server copies boolean makeupRequired from the accepted proposal, never from the client or current catalogue. It is exposed on the booking object. Historical booking seeds preserve this snapshot (or their historical proposal snapshot), so catalogue changes cannot add or remove their makeup. A missing/nonboolean accepted snapshot is 500 INTERNAL without creating or linking a booking.

When true, all three assignments and the agreed makeup milestone remain required. When false, assignments contains exactly shoot and edit; an extra makeup key returns 400 with details.fields.assignments.makeup = Booking này không có trang điểm. No makeup-only resource may appear in the agreed items, and no makeup staff is looked up or checked for clashes. Confirmation creates exactly the two assigned jobs. Reminder timing uses the earliest actual milestone, the shoot for a shoot-only schedule. Existing GS-1024 and historical makeup bookings remain unchanged.

## POST /api/admin/bookings

Send `conversationId` (nonempty string, up to 100 characters) and `assignments` with the required staff account IDs for the accepted makeupRequired snapshot, as defined above. A1 selects people and rooms from Vy’s planned `GET /api/availability/resources` list (ID, name and role). Resolve the schedule keys to staff accounts, e.g. `staff:mai` to `u-mai`. Makeup and shoot assignees must match the accepted milestones. Edit can be assigned to the photographer. Store those choices now and create one job per assignment once the booking becomes `Đã đặt lịch`.

The server resolves the customer and the current accepted proposal under the same write as booking creation. It reads that proposal’s package, price, editedPhotos, applicable headcount, extras and milestones, with the PO36 costume exception below. The client cannot set any of those fields or a booking status. A missing or invalid accepted photo limit returns `500 INTERNAL` without creating or linking a booking. Recheck each [start, end) against the current weekday/weekend opening hours in [admin.md](admin.md) and against busy people/rooms. Past dates and same-day bookings are allowed. Reject an out-of-hours interval with `409 INVALID_STATUS` and a Vietnamese reason naming the interval and applicable hours. Insert the booking and link the conversation atomically, including for concurrent requests. Return `201 { "booking": ... }` with the fields above. Initial status is `Chờ cọc 30%` and the slot is still free. The conversation stays `Đã chốt lịch`.

### Changed requests before creation (PO 36)

Creation holds the shared conversation lock and transaction through the proposal read, assignment and opening-hour/conflict checks, booking insert and assignment writes. An invalidated current proposal returns 409 INVALID_STATUS with exactly `Khách đã gửi yêu cầu đổi giờ` (no trailing period), before the NOT_AGREED fallback. Pending, declined or missing agreement returns 409 NOT_AGREED with exactly `Khách chưa đồng ý giờ đề xuất.`. Admin must send a fresh proposal and the customer must accept it before creation succeeds.

If invalidation commits first, creation refuses the revoked proposal and writes no booking. If creation commits first, the request-side operation sees the linked booking and preserves its proposal, schedule and history.

A change involving only server-classified costume extras, including adding or removing a costume, preserves the accepted time. Inside the same lock, booking creation copies extras from the latest persisted bookingRequest, falling back to the accepted proposal extras when there is no request. It retains the accepted proposal's milestones, price, photo limit, headcount and makeupRequired. Costumes have no surcharge and cause no costume resource/conflict check. A material change such as adding Trang điểm revokes the agreement and requires another proposal and acceptance. The classification and customer-request persistence belong to the shared request flow, not to fields accepted by this endpoint.

The seed contains no invalidated proposal. The existing pending-proposal example below remains executable on a fresh seed; the invalidated refusal is exercised through the shared request operation in the PO36 endpoint integration tests.

Additional errors: `404 NOT_FOUND` for an unknown conversation or staff account, `400 VALIDATION_FAILED` for a missing, ineligible or mismatched assignee (key such as `assignments.shoot`), `409 INVALID_STATUS` if it already has a booking, `409 NOT_AGREED` for a pending/declined proposal or no current agreement after validating the payload, `409 SLOT_CLASH` for a resource conflict (as under schedule below). A repeat never allocates another booking code.

```http
POST /api/admin/bookings HTTP/1.1
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{
  "conversationId": "conv-linh-pending",
  "assignments": { "makeup": "u-mai", "shoot": "u-tuan", "edit": "u-tuan" }
}
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{
  "error": {
    "code": "NOT_AGREED",
    "message": "Khách chưa đồng ý giờ đề xuất."
  }
}
```

```http
POST /api/admin/bookings HTTP/1.1
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{
  "conversationId": "conv-offer-accepted",
  "assignments": { "makeup": "u-mai", "shoot": "u-tuan", "edit": "u-tuan" }
}
```

```http
HTTP/1.1 201 Created
Content-Type: application/json

{
  "booking": {
    "code": "GS-1025",
    "conversationId": "conv-offer-accepted",
    "customerId": "u-hoa",
    "customerName": "Hoa",
    "createdBy": "u-thao",
    "status": "Chờ cọc 30%",
    "shootType": "Tốt nghiệp cá nhân",
    "package": "Gói Tốt nghiệp Premium",
    "packageId": "pkg-tot-nghiep-premium",
    "price": 1800000,
    "editedPhotos": 30, "makeupRequired": true,
    "deposit": 540000,
    "remaining": 1260000,
    "extras": ["Trang điểm"],
    "assignments": { "makeup": "u-mai", "shoot": "u-tuan", "edit": "u-tuan" },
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
    ],
    "resourceDetails": [
      {"id":"staff:mai","name":"Mai"},
      {"id":"staff:tuan","name":"Tuấn"},
      {"id":"room:phong-b","name":"Phòng B"}
    ],
    "progress": {"shootStatus":null,"editStatus":null,"previewsUploaded":null,"editing":null},
    "payments": [],
    "finalFileUrl": null
  }
}
```

```http
POST /api/admin/bookings HTTP/1.1
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{
  "conversationId": "conv-offer-accepted",
  "assignments": { "makeup": "u-mai", "shoot": "u-tuan", "edit": "u-tuan" }
}
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{
  "error": {
    "code": "INVALID_STATUS",
    "message": "Hội thoại này đã có booking."
  }
}
```

Validation also applies to the three assignments. For example, omitting the editor gives a field error:

```http
POST /api/admin/bookings HTTP/1.1
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{"conversationId":"conv-linh-pending","assignments":{"makeup":"u-mai","shoot":"u-tuan"}}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{ "error": { "code": "VALIDATION_FAILED", "message": "Dữ liệu chưa hợp lệ.", "details": { "fields": { "assignments.edit": "Chọn người chỉnh ảnh." } } } }
```

## GET /api/admin/bookings

Admin sends no body. Return `200 { "bookings": [...] }` with one full record per booking, sorted by booking number descending. An empty list returns 200. Only the common errors apply.

```http
GET /api/admin/bookings HTTP/1.1
Authorization: Bearer {{token:thao}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{ "bookings": [{ "code": "GS-1025", "status": "Chờ cọc 30%", "payments": [], … }, …] }
```

## GET /api/admin/bookings/{code}

Admin sends the booking code in the path and no body. Return `200 { "booking": ... }` with the full record, or `404 NOT_FOUND` for an unknown code. Example of a paid booking in A3:

```http
GET /api/admin/bookings/GS-1022 HTTP/1.1
Authorization: Bearer {{token:thao}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{ "booking": { "code": "GS-1022", "status": "Đã đặt lịch",
  "resourceDetails": [{"id":"staff:mai","name":"Mai"},{"id":"staff:tuan","name":"Tuấn"},{"id":"room:phong-b","name":"Phòng B"}],
  "progress": {"shootStatus":"Hoàn thành","editStatus":"Hoàn thành","previewsUploaded":true,"editing":null},
  "payments": [
  {"id":"pay-9001","bookingCode":"GS-1022","type":"deposit","amount":540000,"status":"Đã thanh toán","createdAt":"…","expiresAt":"…","settledAt":"…","lateReceipt":null},
  {"id":"pay-9002","bookingCode":"GS-1022","type":"remaining","amount":1260000,"status":"Đã thanh toán","createdAt":"…","expiresAt":"…","settledAt":"…","lateReceipt":null}
], "finalFileUrl": null, … } }
```

A deposit kept after a clash (PO 38) is paid and counted, with no late receipt. GS-1023 is waiting for a new slot on the fresh seed:

```http
GET /api/admin/bookings/GS-1023 HTTP/1.1
Authorization: Bearer {{token:thao}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{ "booking": { "code": "GS-1023", "status": "Chờ cọc 30%", "deposit": 540000, "remaining": 1260000,
  "payments": [
  {"id":"pay-9003","bookingCode":"GS-1023","type":"deposit","amount":540000,"status":"Đã thanh toán","createdAt":"2026-10-23T08:00:00+07:00","expiresAt":"2026-10-23T08:15:00+07:00","settledAt":"2026-10-23T08:01:00+07:00","lateReceipt":null}
], … } }
```

## PATCH /api/admin/bookings/{code}/schedule

Admin sends `items`, the full replacement schedule in original milestone order. Each item contains exactly `resources`, `start`, `end` with the types and limits of [availability.md](availability.md). Keep milestone count, labels, resources and durations. Only the times change. Changing a resource returns `400 VALIDATION_FAILED` at `items[n].resources`. Package, price, extras, assignees and headcount cannot be edited here. Check current opening hours, busy intervals, other booked appointments (exclude this booking), and overlaps within the request. The same opening-hours error and past-date rules as creation apply. On a clash preserve the original schedule and payments.

A waiting booking without a successful deposit stays waiting. With an existing `deposit` marked `Đã thanh toán`, the server rechecks the people and room at the new time, holds them, changes the booking to `Đã đặt lịch`, creates the three assigned jobs and sets the reminder in one operation. The customer pays no second deposit. Moving an already booked appointment updates its assigned jobs and recomputes its reminder using the new earliest milestone and current `reminderLeadHours`. Replace an unsent reminder so it never sends at the old time. Keep a sent reminder in history and add one for the new time. A reminder already due appears in the account and is sent once on the next reminder run (PO 30). Customer agreement is not required again. Return `200 { "booking": ... }` with the updated record.

### Changed requests before creation (PO 36)

Creation holds the shared conversation lock and transaction through the proposal read, assignment and opening-hour/conflict checks, booking insert and assignment writes. An invalidated current proposal returns 409 INVALID_STATUS with exactly `Khách đã gửi yêu cầu đổi giờ` (no trailing period), before the NOT_AGREED fallback. Pending, declined or missing agreement returns 409 NOT_AGREED with exactly `Khách chưa đồng ý giờ đề xuất.`. Admin must send a fresh proposal and the customer must accept it before creation succeeds.

If invalidation commits first, creation refuses the revoked proposal and writes no booking. If creation commits first, the request-side operation sees the linked booking and preserves its proposal, schedule and history.

A change involving only server-classified costume extras, including adding or removing a costume, preserves the accepted time. Inside the same lock, booking creation copies extras from the latest persisted bookingRequest, falling back to the accepted proposal extras when there is no request. It retains the accepted proposal's milestones, price, photo limit, headcount and makeupRequired. Costumes have no surcharge and cause no costume resource/conflict check. A material change such as adding Trang điểm revokes the agreement and requires another proposal and acceptance. The classification and customer-request persistence belong to the shared request flow, not to fields accepted by this endpoint.

The seed contains no invalidated proposal. The existing pending-proposal example below remains executable on a fresh seed; the invalidated refusal is exercised through the shared request operation in the PO36 endpoint integration tests.

Additional errors: `404 NOT_FOUND` for an unknown code/resource, `409 INVALID_STATUS` unless waiting for deposit or booked, or if the shoot job is `Đang làm` or `Hoàn thành`, `409 SLOT_CLASH` with a Vietnamese reason and the first conflicting resource and interval. Invalid or incomplete replacement items return the common 400.

**Payment lock for schedule and cancel (PO 20–21).** Check both deposit and remaining attempts at the time of the write. While a `Chờ thanh toán` attempt is still live, return `409 INVALID_STATUS` with the operation and actual local deadline in `error.message`, e.g. “Khách đang thanh toán. Bạn có thể đổi giờ sau 14:15 ngày 26/11/2026.” For cancellation use “hủy booking”. At expiry an unresolved attempt counts as `Thất bại` and releases the lock. Once resolved, apply the normal booking and job rules. The payments contract owns the deadline.

```http
PATCH /api/admin/bookings/GS-1023/schedule HTTP/1.1
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{
  "items": [
    {
      "resources": [
        "staff:mai"
      ],
      "start": "2026-10-24T08:00:00+07:00",
      "end": "2026-10-24T09:00:00+07:00"
    },
    {
      "resources": [
        "staff:tuan",
        "room:phong-b"
      ],
      "start": "2026-10-24T09:00:00+07:00",
      "end": "2026-10-24T11:00:00+07:00"
    }
  ]
}
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{
  "error": {
    "code": "SLOT_CLASH",
    "message": "Mai bận 08:00–12:00 ngày 24/10/2026.",
    "details": {
      "resource": "staff:mai",
      "busyFrom": "2026-10-24T08:00:00+07:00",
      "busyTo": "2026-10-24T12:00:00+07:00"
    }
  }
}
```

```http
PATCH /api/admin/bookings/GS-1023/schedule HTTP/1.1
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{
  "items": [
    {
      "resources": [
        "staff:mai"
      ],
      "start": "2026-10-25T13:00:00+07:00",
      "end": "2026-10-25T14:00:00+07:00"
    },
    {
      "resources": [
        "staff:tuan",
        "room:phong-b"
      ],
      "start": "2026-10-25T14:00:00+07:00",
      "end": "2026-10-25T16:00:00+07:00"
    }
  ]
}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{ "booking": { "code": "GS-1023", "status": "Đã đặt lịch", "payments": [{ "id": "pay-9003", "type": "deposit", "status": "Đã thanh toán", … }], "items": [
  {
    "label": "Trang điểm",
    "resources": [
      "staff:mai"
    ],
    "start": "2026-10-25T13:00:00+07:00",
    "end": "2026-10-25T14:00:00+07:00"
  },
  {
    "label": "Chụp ảnh",
    "resources": [
      "staff:tuan",
      "room:phong-b"
    ],
    "start": "2026-10-25T14:00:00+07:00",
    "end": "2026-10-25T16:00:00+07:00"
  }
], … } }
```

## POST /api/admin/bookings/{code}/cancel

Admin sends the booking code and no body. Only `Chờ cọc 30%` and `Đã đặt lịch` can be cancelled. Apply the payment lock above before cancelling. Release the staff and room, remove pending reminders and retain the assigned jobs in staff lists with the text “Booking đã hủy”. Those jobs are read-only and no longer count as busy time. Keep payment history and the conversation link. The conversation stays `Đã chốt lịch` and refunds are handled outside GradStudio. Return `200 { "booking": ... }` with status `Đã hủy`. ### Changed requests before creation (PO 36)

Creation holds the shared conversation lock and transaction through the proposal read, assignment and opening-hour/conflict checks, booking insert and assignment writes. An invalidated current proposal returns 409 INVALID_STATUS with exactly `Khách đã gửi yêu cầu đổi giờ` (no trailing period), before the NOT_AGREED fallback. Pending, declined or missing agreement returns 409 NOT_AGREED with exactly `Khách chưa đồng ý giờ đề xuất.`. Admin must send a fresh proposal and the customer must accept it before creation succeeds.

If invalidation commits first, creation refuses the revoked proposal and writes no booking. If creation commits first, the request-side operation sees the linked booking and preserves its proposal, schedule and history.

A change involving only server-classified costume extras, including adding or removing a costume, preserves the accepted time. Inside the same lock, booking creation copies extras from the latest persisted bookingRequest, falling back to the accepted proposal extras when there is no request. It retains the accepted proposal's milestones, price, photo limit, headcount and makeupRequired. Costumes have no surcharge and cause no costume resource/conflict check. A material change such as adding Trang điểm revokes the agreement and requires another proposal and acceptance. The classification and customer-request persistence belong to the shared request flow, not to fields accepted by this endpoint.

The seed contains no invalidated proposal. The existing pending-proposal example below remains executable on a fresh seed; the invalidated refusal is exercised through the shared request operation in the PO36 endpoint integration tests.

Additional errors: `404 NOT_FOUND` for an unknown code and `409 INVALID_STATUS` for an already cancelled or completed booking.

```http
POST /api/admin/bookings/GS-1023/cancel HTTP/1.1
Authorization: Bearer {{token:thao}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{ "booking": { "code": "GS-1023", "status": "Đã hủy", "payments": [{ "id": "pay-9003", "status": "Đã thanh toán", … }], … } }
```

A live attempt blocks cancellation. The message includes the actual expiry in Vietnam time, 14:10 on 23/10/2026 for the seeded attempt:

```http
POST /api/admin/bookings/GS-1021/cancel HTTP/1.1
Authorization: Bearer {{token:thao}}
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{ "error": { "code": "INVALID_STATUS", "message": "…" } }
```

## PUT /api/admin/bookings/{code}/final-link

The Admin detail screen can copy `editingHandoff.url` into its final-link draft, without saving. Admin still explicitly submits this endpoint; an editor report cannot publish a URL. A supplied handoff is not required for legacy/manual delivery, and the eligibility checks below remain unchanged. Reopening the edit job clears its old internal candidate; a final link locks further staff mutations.

Admin sends exactly `finalFileUrl`, an absolute HTTPS URL with a host (1–2048 characters). Store the supplied delivery link after the edit job reaches `Hoàn thành` and the deposit and balance are paid. Admin may replace it until receipt. Return `200 { "booking": ... }` with the saved link. The booking stays `Đã đặt lịch` until the customer's **Nhận ảnh** action completes both booking and conversation. ### Changed requests before creation (PO 36)

Creation holds the shared conversation lock and transaction through the proposal read, assignment and opening-hour/conflict checks, booking insert and assignment writes. An invalidated current proposal returns 409 INVALID_STATUS with exactly `Khách đã gửi yêu cầu đổi giờ` (no trailing period), before the NOT_AGREED fallback. Pending, declined or missing agreement returns 409 NOT_AGREED with exactly `Khách chưa đồng ý giờ đề xuất.`. Admin must send a fresh proposal and the customer must accept it before creation succeeds.

If invalidation commits first, creation refuses the revoked proposal and writes no booking. If creation commits first, the request-side operation sees the linked booking and preserves its proposal, schedule and history.

A change involving only server-classified costume extras, including adding or removing a costume, preserves the accepted time. Inside the same lock, booking creation copies extras from the latest persisted bookingRequest, falling back to the accepted proposal extras when there is no request. It retains the accepted proposal's milestones, price, photo limit, headcount and makeupRequired. Costumes have no surcharge and cause no costume resource/conflict check. A material change such as adding Trang điểm revokes the agreement and requires another proposal and acceptance. The classification and customer-request persistence belong to the shared request flow, not to fields accepted by this endpoint.

The seed contains no invalidated proposal. The existing pending-proposal example below remains executable on a fresh seed; the invalidated refusal is exercised through the shared request operation in the PO36 endpoint integration tests.

Additional errors: `404 NOT_FOUND` for an unknown code and `409 INVALID_STATUS` unless booked, paid in full and the assigned edit job is `Hoàn thành` (PO 29). An invalid URL returns the common 400 with a field message for `finalFileUrl`.

```http
PUT /api/admin/bookings/GS-1022/final-link HTTP/1.1
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{
  "finalFileUrl": "https://files.example.org/GS-1022"
}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{ "booking": { "code": "GS-1022", "status": "Đã đặt lịch", "finalFileUrl": "https://files.example.org/GS-1022", … } }
```

## Changes

- 2026-12-09: Apply PO36 to booking creation using the shared locked proposal guard, expose the invalidation reason before NOT_AGREED, and take the latest permitted costume extras without changing the agreed schedule or price.

- 2026-12-09: The list also carries `lateReceipt` on each payment, so a list element still equals its detail. Showing it in A2 stays optional.
- 2026-12-08: Add `lateReceipt` to each payment in single-booking Admin responses, with the verified amount, provider, transaction ID, receive time, label and a fixed refund note (PO 35, PO 39). Add a GS-1023 detail example of a deposit kept after a clash (PO 38).
- 2026-12-07: Align the creation, list, editing progress and payment-window examples with the PA#4 seed because the grader reseeds before each contract file.

- 2026-12-02: Omit `editingHandoff` until a candidate exists so untouched bookings retain the existing response shape. Reflect that in the full creation example. A candidate remains Admin-only (`9d85b7b`, `42ad90a`).
- 2026-11-30: Count stored and uploaded previews toward `progress.previewsUploaded`, preserving unknown photo progress and seed validation. This lets Admin and customer reads use current photo data from the shared booking (`1aebbbf`, `68e89f3`, `29f0df1`).
- 2026-11-27: Ignore abandoned pending attempts in the Admin reschedule/cancel lock when the payment can no longer settle, including when another attempt has paid that part. Keep the valid payment deadline lock (`2547a55`).

- 2026-12-02: expose the edit job's internal link candidate only to Admin and retain explicit final-link publication, so staff can hand off files without exposing an unapproved link to the customer.

- 2026-11-29: Added accepted makeupRequired snapshots and conditional makeup assignments/jobs under PO 32; existing makeup examples remain true.

- 2026-11-29: Preserve the agreed photo limit on creation and the stored historical limit on restart (GS-1020: 10, GS-1021/1022/1023: 30, GS-1024 on creation: 30).

- 2026-11-27: Clarified shared catalogue ownership and the distinction between catalogue unit price and the accepted total-price snapshot.

- 2026-11-27: Documented the historical CV booking and class-package pricing snapshot.

- 2026-11-27: Added resource display names and read-only job/photo progress for the Admin list and shared booking object.

- 2026-11-26: Applied the single GS-1024 seed and PO decisions 16, 19–22, 25, 26, 29 and 30 to the shared booking fields, creation, schedule, cancellation and delivery.

- 2026-11-26: Initial contract for A1–A4 and the booking fields shared with the customer flow. WG-15 will implement the seed and handlers.

- 2026-11-29: Align GS-1022 payment examples and the live GS-1021 fixture with the 15-minute payment expiry in payments.md (issue #15).
