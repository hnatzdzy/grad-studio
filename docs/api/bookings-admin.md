# Admin bookings

Owner: Trần Kim Yến. A1 creates a booking from an accepted conversation. A2 lists bookings and A3 opens the same records, including their payment history. A4 changes or cancels the appointment.

## Fields shared with the customer flow

| Field | Meaning |
| --- | --- |
| `code`, `conversationId`, `customerId`, `createdBy` | Server-assigned booking code, originating conversation ID, customer account ID, and the authenticated admin's account ID. A conversation can have one booking in its lifetime, including after cancellation. |
| `status` | Booking state: `Chờ cọc 30%`, `Đã đặt lịch`, `Đã hủy` or `Hoàn thành`. |
| `shootType`, `package`, `price` | Shoot type, package name and package price in integer đồng, copied by the server from the agreed request and package. Extras have no separate charge. |
| `items` | Agreed milestones in chronological order. Each contains a Vietnamese `label`, `resources` (staff and room keys), `start` and `end` (ISO time at +07:00). Intervals are half-open. |
| `payments` | All payment attempts for this booking, oldest first (creation order). Each has exactly the [payment fields](payments.md): `id`, `bookingCode`, `type`, `amount`, `status`, `createdAt`, `settledAt`. Zero attempts gives `[]`. |
| `finalFileUrl` | Absolute HTTPS URL of the finished files, initially `null`. |

A2 reads `bookings[].status` and A3 reads `booking.status`. On both screens group `payments[]` by `type` (`deposit` or `remaining`) and read each attempt's `status` (`Chờ thanh toán`, `Đã thanh toán`, `Thất bại`). If a part has no attempt, show that no payment has been initiated. A failed attempt stays in the history after a retry. A deposit can be `Đã thanh toán` while the booking is still `Chờ cọc 30%` if the slot was taken. Use the payment records even in this case. Deposit and balance use the rounding rule in [payments.md](payments.md).

## Access and common errors

All six endpoints require an authenticated `admin`. Each returns `401 UNAUTHENTICATED` for a missing/invalid token, `403 FORBIDDEN` for any other role (including superadmin), and `500 INTERNAL` for a server error. Use the [shared error envelope](README.md). No endpoint accepts query parameters. Malformed JSON, invalid path codes (expected `^GS-[0-9]{4,}$`), missing/invalid fields and unexpected fields return `400 VALIDATION_FAILED` with a Vietnamese message and field errors in `details.fields` where applicable. Each operation lists its additional errors below. Failed writes leave the booking and related records unchanged.

## Starting data and example order

The contract run uses one fresh mock. For the conversation with ID `conv-linh-1024`, customer `u-linh` has accepted the proposed afternoon milestones for 24/10/2026. It has no linked booking. A separate conversation `conv-linh-pending` has an unanswered proposal. The first successful creation allocates GS-1024. For the UI walkthrough, start `conv-linh-1024` before acceptance, with no booking. A1 keeps **Tạo booking** disabled with a reason until Linh accepts the current proposal in chat. The server checks that agreement again on create.

Reserve GS-1023 for schedule/cancel examples (waiting for deposit, same two milestone roles as Linh, on another date). Reserve GS-1022 for delivery (booked, shoot and edits complete, photos chosen, both parts paid, no final link). Its schedule does not overlap the example slots. Historical payments on GS-1022 use reserved IDs distinct from `pay-1` and `pay-2`. No example here initiates a payment. At the end, GS-1024 and its original afternoon times are ready for [payments.md](payments.md) and then [reminders.md](reminders.md).

## POST /api/admin/bookings

Admin sends exactly `{ "conversationId": "<id>" }` (nonempty string, maximum 100 characters). The server resolves the customer, current accepted proposal, package and milestones from that conversation. It checks resources against booked appointments and busy blocks before creating. Insert the booking and link the conversation in one operation. Return `201 { "booking": ... }` with the fields above. Initial status is `Chờ cọc 30%` and the slot is still free. The conversation stays `Đã chốt lịch`.

Additional errors: `404 NOT_FOUND` for an unknown conversation, `409 INVALID_STATUS` if it already has a booking, `409 NOT_AGREED` for a pending/declined proposal or no current agreement, `409 SLOT_CLASH` for a resource conflict (as under schedule below). A repeat never allocates another booking code.

```http
POST /api/admin/bookings HTTP/1.1
Authorization: Bearer {{token:thao}}
Content-Type: application/json

{
  "conversationId": "conv-linh-pending"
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
  "conversationId": "conv-linh-1024"
}
```

```http
HTTP/1.1 201 Created
Content-Type: application/json

{
  "booking": {
    "code": "GS-1024",
    "conversationId": "conv-linh-1024",
    "customerId": "u-linh",
    "createdBy": "u-thao",
    "status": "Chờ cọc 30%",
    "shootType": "Tốt nghiệp cá nhân",
    "package": "Gói Tốt nghiệp Premium",
    "price": 1800000,
    "items": [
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
    ],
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
  "conversationId": "conv-linh-1024"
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

## GET /api/admin/bookings

Admin sends no body. Return `200 { "bookings": [...] }` with one full record per booking, sorted by booking number descending. An empty list returns 200. Only the common errors apply.

```http
GET /api/admin/bookings HTTP/1.1
Authorization: Bearer {{token:thao}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{ "bookings": [{ "code": "GS-1024", "status": "Chờ cọc 30%", "payments": [], … }, …] }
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

{ "booking": { "code": "GS-1022", "status": "Đã đặt lịch", "payments": [
  {"id":"pay-9001","bookingCode":"GS-1022","type":"deposit","amount":540000,"status":"Đã thanh toán","createdAt":"…","settledAt":"…"},
  {"id":"pay-9002","bookingCode":"GS-1022","type":"remaining","amount":1260000,"status":"Đã thanh toán","createdAt":"…","settledAt":"…"}
], "finalFileUrl": null, … } }
```

## PATCH /api/admin/bookings/{code}/schedule

Admin sends `items`, the full replacement schedule in original milestone order. Each item contains exactly `resources`, `start`, `end` with the types and limits of [availability.md](availability.md). Keep milestone count, labels, resources and durations. Only the times change. The server checks busy intervals, other booked appointments (exclude the booking being edited), and overlapping items of the request. A successful move updates assigned work and reschedules existing reminders from the new earliest milestone. It preserves booking and payment status. Customer agreement is not required again. Return `200 { "booking": ... }` with the updated record.

Additional errors: `404 NOT_FOUND` for an unknown code/resource, `409 INVALID_STATUS` unless waiting for deposit or booked, `409 SLOT_CLASH` with a Vietnamese reason and the first conflicting resource and interval. Invalid or incomplete replacement items return the common 400.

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

{ "booking": { "code": "GS-1023", "status": "Chờ cọc 30%", "items": [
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

Admin sends the booking code and no body. Only `Chờ cọc 30%` and `Đã đặt lịch` can be cancelled. Release held resources, cancel related work and remove pending reminders. Keep payment history and the conversation link. The conversation stays `Đã chốt lịch` and refunds are handled outside GradStudio. Return `200 { "booking": ... }` with status `Đã hủy`. Additional errors: `404 NOT_FOUND` for an unknown code and `409 INVALID_STATUS` for an already cancelled or completed booking.

```http
POST /api/admin/bookings/GS-1023/cancel HTTP/1.1
Authorization: Bearer {{token:thao}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{ "booking": { "code": "GS-1023", "status": "Đã hủy", "payments": [], … } }
```

## PUT /api/admin/bookings/{code}/final-link

Admin sends exactly `finalFileUrl`, an absolute HTTPS URL with a host (1–2048 characters). Store the supplied delivery link after the photos are finished and the deposit and balance are paid. Admin may replace it until receipt. Return `200 { "booking": ... }` with the saved link. The booking stays `Đã đặt lịch` until the customer's **Nhận ảnh** action completes both booking and conversation. Additional errors: `404 NOT_FOUND` for an unknown code and `409 INVALID_STATUS` unless booked, paid in full and the edited photos are ready. An invalid URL returns the common 400 with a field message for `finalFileUrl`.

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

- 2026-11-26: Initial contract for A1–A4 and the booking fields shared with the customer flow. WG-15 will implement the seed and handlers.
