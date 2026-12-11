# Customer notification bell

Owner: Vy. Shared authentication and error conventions: [README.md](README.md).

PA#4 only. The preserved PA#3 mock and its examples are unchanged. Notifications come from the same visible, non-replaced reminders of owned, non-cancelled bookings as GET /api/reminders. Opening or listing never marks anything read. The existing reminders endpoint and email delivery are unchanged.

Each notification has `id` (reminder ID), `bookingCode`, `message` (the reminder milestone), `at` (sendAt), and `readAt` (Vietnam ISO timestamp or null). Sort newest at first, then id ascending. Read timestamps persist in PostgreSQL per authenticated customer; the first successful read time is retained on retries/concurrent writes. Replaced reminders have different IDs and start unread. All responses use Cache-Control: private, no-store.

## GET /api/customer/notifications

Customer only. No body or query. Returns 200 `{ "notifications": [ … ] }`; empty is an empty list. Reads only the caller's notifications; no write occurs.

```http
GET /api/customer/notifications HTTP/1.1
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{ "notifications": [{ "id": "rem-2", "bookingCode": "GS-1020", "message": "Trang điểm 08:30 ngày 17/10/2026", "at": "2026-10-16T08:30:00+07:00", "readAt": null }] }
```

## PUT /api/customer/notifications/{id}/read

Customer only. No body or query. ID must match `rem-` followed by digits. Returns 200 `{ "notification": … }`. Only a currently visible notification owned by the caller can be marked. Unknown/foreign/hidden IDs return 404 NOT_FOUND without a write. Malformed ID returns 400 VALIDATION_FAILED.

```http
PUT /api/customer/notifications/rem-2/read HTTP/1.1
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{ "notification": { "id": "rem-2", "bookingCode": "GS-1020", "message": "Trang điểm 08:30 ngày 17/10/2026", "at": "2026-10-16T08:30:00+07:00", "readAt": "…" } }
```

## PUT /api/customer/notifications/read

Customer only. JSON body `{ "ids": ["rem-2"] }`: distinct reminder IDs, at most 100; empty array is allowed. Reject unknown fields, invalid/missing ids or any query with 400 VALIDATION_FAILED. Mark only the explicitly supplied list, never newly arrived notices. Validate ownership/visibility of all IDs and record them in one transaction; any unknown/foreign/hidden ID returns 404 NOT_FOUND with no partial writes. Return the caller's current 200 `{ "notifications": […] }`. Repeating keeps the first timestamp. The client uses this for its loaded unread list, and does not automatically mark on opening.

```http
PUT /api/customer/notifications/read HTTP/1.1
Authorization: Bearer {{token:linh}}
Content-Type: application/json

{ "ids": ["rem-2"] }
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{ "notifications": [{ "id": "rem-2", "bookingCode": "GS-1020", "message": "Trang điểm 08:30 ngày 17/10/2026", "at": "2026-10-16T08:30:00+07:00", "readAt": "…" }] }
```

## Errors for all endpoints

Authentication then role are checked before validation. No/invalid/expired session: 401 UNAUTHENTICATED. Admin, staff and superadmin: 403 FORBIDDEN. Invalid request: 400 VALIDATION_FAILED. Unknown/foreign/hidden ID: 404 NOT_FOUND. Unexpected storage failure: 500 INTERNAL, standard safe Vietnamese message. All use the shared `{ "error": { "code", "message", "details"? } }` shape. No client identity or timestamp is accepted.

```http
GET /api/customer/notifications HTTP/1.1
```

```http
HTTP/1.1 401 Unauthorized
Content-Type: application/json

{ "error": { "code": "UNAUTHENTICATED", "message": "Bạn cần đăng nhập." } }
```

```http
GET /api/customer/notifications HTTP/1.1
Authorization: Bearer {{token:thao}}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{ "error": { "code": "FORBIDDEN", "message": "Bạn không có quyền thực hiện thao tác này." } }
```

## Client behaviour

Keep /thong-bao and its mobile navigation item. Unread has a dot, bold message and accessible read-state text. Following opens the owned booking even when marking fails; a dismissible warning persists outside the header across navigation. Sign-out/account changes discard that warning. Loading/error/Retry/empty are explicit. Read failure never fakes success. The customer avatar/name opens its name/sign-out menu; Escape and outside interaction close it, with focus returned to the trigger when appropriate without stealing focus from an outside interactive target. Other roles and the Admin bell are unchanged.

## Changes

- 2026-12-11: Correct the batch example to the declared checker demo identity Linh and her existing rem-2 reminder. An is an additional seeded account, not a checker token alias. Ownership/isolation tests still authenticate An through the real login API; endpoint behaviour and expectations are unchanged.

- 2026-12-11: Define the customer-only notification resource and explicit persisted single/batch read actions before test and implementation, as approved in Vy's customer header task. Preserve reminders and Admin API contracts.
