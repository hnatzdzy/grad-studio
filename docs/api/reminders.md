# Reminders — the customer's reminder list

Owner: Vy. Conventions (base path, the `Authorization` header, the one error shape, the mock modes) are in [README.md](README.md). Demo accounts are in [`FRONTEND.md` §3](../../FRONTEND.md#3-demo-accounts).

A reminder is created when a deposit succeeds and the booking becomes `Đã đặt lịch` (rule R4, see `payments.md`). It goes out by **e-mail and in the customer's account** a number of hours before the **earliest milestone** of the booking: for `GS-1024` that is the 13:00 make-up on 24/10/2026, not the 14:00 shoot. The number of hours is the setting `reminderLeadHours` of the superadmin (see `admin.md`), 24 unless changed. A booking in `Chờ cọc 30%` has no reminder, and a cancelled booking has none either (rule R9).

This file only **lists** the reminders. The API sends the real e-mail in PA#4, by `npm run reminders`; in PA#3 the mock answers with fixed data. The list is what the customer sees in their account: when each reminder goes out, through which channels, and what the e-mail status is.

For a booking without makeup (PO 32), no makeup milestone is invented: the earliest actual shoot is used for the reminder. Existing reminders and historical timestamps are unchanged.

## GET /api/reminders

Who may call it: `customer` only, and the answer has only that customer's own reminders. `admin`, `staff` and `superadmin` get `403`.

There are no parameters. The list is ordered by `sendAt`, earliest first.

Success `200`: `{ "reminders": [ … ] }`. Each reminder:

| Field | Type | Meaning |
| --- | --- | --- |
| `id` | string | The reminder's id |
| `bookingCode` | string | The booking it is about, for example `GS-1024` |
| `milestone` | string | Vietnamese, the earliest milestone in words with its time, for example `Trang điểm 13:00 ngày 24/10/2026` |
| `sendAt` | string | ISO 8601 with `+07:00`: the milestone's start minus `reminderLeadHours` |
| `channels` | array of string | `email` and `account` |
| `emailStatus` | string | `Chưa gửi`, `Đã gửi` or `Gửi lỗi` |

Errors, checked in this order:

| Status | `code` | When | `message` (Vietnamese) |
| --- | --- | --- | --- |
| 401 | `UNAUTHENTICATED` | No token, a header that is not `Bearer <token>`, or an unknown token | `Bạn cần đăng nhập.` |
| 403 | `FORBIDDEN` | The role is not `customer` | `Bạn không có quyền thực hiện thao tác này.` |
| 500 | `INTERNAL` | Unexpected error, also in mock `error` mode | `Có lỗi xảy ra, vui lòng thử lại.` |

Data the examples need, so the starting data of the mock (and of the PA#4 seed) has to provide it: `reminderLeadHours` is 24 (the examples of `admin.md`, sent before this file, keep it at 24), and booking `GS-1024` of `linh` is in `Đã đặt lịch` with the make-up at 13:00 and the shoot at 14:00 on 24/10/2026. The examples of `payments.md`, sent before this file, move it there from `Chờ cọc 30%`.

Linh also has the older booking `GS-1020` (CV shoot, make-up at 08:30 on 17/10/2026, see `bookings-admin.md`), whose reminder was already sent on 16/10/2026 at 08:30. Its `sendAt` is earlier, so it comes first in her list.

Examples. Linh opens her reminders after paying the deposit. The `GS-1020` reminder comes first. The reminder for `GS-1024` goes out 24 hours before the 13:00 make-up, so on 23/10/2026 at 13:00:

```http
GET /api/reminders HTTP/1.1
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{ "reminders": [
  { "id": "…", "bookingCode": "GS-1020", "milestone": "Trang điểm 08:30 ngày 17/10/2026", "sendAt": "2026-10-16T08:30:00+07:00", "channels": ["email", "account"], "emailStatus": "Đã gửi" },
  { "id": "…", "bookingCode": "GS-1024", "milestone": "Trang điểm 13:00 ngày 24/10/2026", "sendAt": "2026-10-23T13:00:00+07:00", "channels": ["email", "account"], "emailStatus": "Chưa gửi" }, … ] }
```

An Admin has no reminders of their own:

```http
GET /api/reminders HTTP/1.1
Authorization: Bearer {{token:thao}}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{ "error": { "code": "FORBIDDEN", "message": "Bạn không có quyền thực hiện thao tác này." } }
```

A request with no token is refused:

```http
GET /api/reminders HTTP/1.1
```

```http
HTTP/1.1 401 Unauthorized
Content-Type: application/json

{ "error": { "code": "UNAUTHENTICATED", "message": "Bạn cần đăng nhập." } }
```

## Changes

- 2026-11-29: Clarified earliest actual milestone timing for bookings without makeup under PO 32.

- 2026-11-29: The example of `GET /api/reminders` lists the sent `GS-1020` reminder first, as the API orders by `sendAt` since `GS-1020` was seeded (PR #16).
