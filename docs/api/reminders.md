# Reminders — the customer's reminder list

Owner: Vy. Conventions (base path, the `Authorization` header, the one error shape, the mock modes) are in [README.md](README.md). Demo accounts are in [`FRONTEND.md` §3](../../FRONTEND.md#3-demo-accounts).

A reminder is created when a deposit succeeds and the booking becomes `Đã đặt lịch` (rule R4, see `payments.md`). It goes out by **e-mail and in the customer's account** a number of hours before the **earliest milestone** of the booking: for `GS-1024` that is the 13:00 make-up on 24/10/2026, not the 14:00 shoot. The number of hours is the setting `reminderLeadHours` of the superadmin (see `admin.md`), 24 unless changed. A booking in `Chờ cọc 30%` has no reminder, and a cancelled booking has none either (rule R9).

This file only **lists** the reminders. The API sends the real e-mail in PA#4, by `npm run reminders`; in PA#3 the mock answers with fixed data. The list is what the customer sees in their account: when each reminder goes out, through which channels, and what the e-mail status is.

For a booking without makeup (PO 32), no makeup milestone is invented: the earliest actual shoot is used for the reminder. Existing reminders and historical timestamps are unchanged.

The daily `reminderSendWindow` of [admin.md](admin.md) defaults to 07:00–21:00 in Vietnam time, with both boundaries inclusive. After subtracting the lead hours, keep a nominal time inside this window. Before its start, use the previous day's end; after its end, use the same day's end. This never delays the reminder beyond its nominal time. For example, with 24 hours and 07:00–21:00, a shoot at 06:00 on 24/10/2026 is reminded at 21:00 on 22/10/2026; a shoot at 22:00 on 24/10 is reminded at 21:00 on 23/10. GS-1024's nominal 13:00 remains 13:00 on 23/10. These are Vy's 2 December implementation decisions, not a new PO answer. Both `email` and `account` are retained. Changes only affect newly created/recalculated reminders (PO 31), not existing or historically seeded reminders.

## GET /api/reminders

Who may call it: `customer` only, and the answer has only that customer's own reminders. `admin`, `staff` and `superadmin` get `403`.

There are no parameters. The list is ordered by `sendAt`, earliest first.

Success `200`: `{ "reminders": [ … ] }`. Each reminder:

| Field | Type | Meaning |
| --- | --- | --- |
| `id` | string | The reminder's id |
| `bookingCode` | string | The booking it is about, for example `GS-1024` |
| `milestone` | string | Vietnamese, the earliest milestone in words with its time, for example `Trang điểm 13:00 ngày 24/10/2026` |
| `sendAt` | string | ISO 8601 with `+07:00`: the nominal milestone-minus-lead time, moved to the nearest earlier allowed sending time when outside the configured window |
| `channels` | array of string | `email` and `account` |
| `emailStatus` | string | `Chưa gửi`, `Đã gửi` or `Gửi lỗi` |

Errors, checked in this order:

| Status | `code` | When | `message` (Vietnamese) |
| --- | --- | --- | --- |
| 401 | `UNAUTHENTICATED` | No token, a header that is not `Bearer <token>`, or an unknown token | `Bạn cần đăng nhập.` |
| 403 | `FORBIDDEN` | The role is not `customer` | `Bạn không có quyền thực hiện thao tác này.` |
| 500 | `INTERNAL` | Unexpected error, also in mock `error` mode | `Có lỗi xảy ra, vui lòng thử lại.` |

Each PA#4 contract file runs on a fresh seed. GS-1024 is initially waiting for its deposit and has no reminder. After a verified deposit, its reminder is for the 13:00 make-up and nominally 13:00 on 23/10/2026. That payment transition is tested in the F7 HTTP tests, not assumed to have run in a previous file. The historical GS-1020 reminder is present on the fresh seed.

Linh also has the older booking `GS-1020` (CV shoot, make-up at 08:30 on 17/10/2026, see `bookings-admin.md`), whose reminder was already sent on 16/10/2026 at 08:30. Its `sendAt` is earlier, so it comes first in her list.

Examples. Linh opens her reminders on a fresh seed. The GS-1020 reminder comes first. Additional reminders, when present after payment, follow it:

```http
GET /api/reminders HTTP/1.1
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{ "reminders": [
  { "id": "…", "bookingCode": "GS-1020", "milestone": "Trang điểm 08:30 ngày 17/10/2026", "sendAt": "2026-10-16T08:30:00+07:00", "channels": ["email", "account"], "emailStatus": "Đã gửi" }, … ] }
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

- 2026-12-30: when a booking moves to a new time and back, and the reminders of both times were already sent, a new reminder for the current time is created (PO 30: a customer already reminded gets one more e-mail for the new time). Express added none, so the customer's last e-mail named the wrong time. Both sent reminders stay listed. No endpoint, field or example changes.

- 2026-12-26: when a booking moves to a new time and then back to a time whose reminder was already sent, the unsent reminder of the time in between is replaced (PO 30): it is neither listed nor sent. Express kept it. No endpoint, field or example changes.

- 2026-12-19: the seed gives Phúc's completed GS-1019 the reminder its deposit set (R4, R9): `rem-9019`, `Trang điểm 08:30 ngày 10/10/2026`, `sendAt` `2026-10-09T08:30:00+07:00` (24 hours before the make-up), `Đã gửi`, so Phúc's account does not list an empty reminder history for a paid booking, as the review of #109 found. It is a seed row, like the two of GS-1020 and GS-1022; it is not one of the examples of this file, and the sequence still gives `rem-3` to the next reminder created. No endpoint, field, rule or example changes.

- 2026-12-18 (recorded late): on 2026-12-04 the seed's reminder of An's GS-1022, whose make-up was at 13:00 on 22/10, became `Đã gửi` (sent at 08:05 that day) instead of `Chưa gửi`, so with `APP_NOW` on 23/10 `npm run reminders` finds no reminder for a shoot that is over (test `f197ac1c`, seed `f7aa2baf`). No endpoint, field or example of this file changes; this line was missing then.

- 2026-12-05: Make examples independent of payment examples in another file, because PA#4 seeds before each contract file. The successful-deposit reminder remains covered by the F7 integration tests; no rule or seed changes.

- 2026-11-25: Define the customer's reminder list with its e-mail status and earliest-milestone time so the in-account view uses the same records as e-mail (`1cf71c4`).

- 2026-12-02: specify the configurable daily sending window and nearest-earlier send time, keeping historical reminders, two mandatory channels and the GS-1024 story unchanged.

- 2026-11-29: The example of `GET /api/reminders` lists the sent `GS-1020` reminder first, as the API orders by `sendAt` since `GS-1020` was seeded (PR #16).
- 2026-11-29: Clarified earliest actual milestone timing for bookings without makeup under PO 32.
