# Booking calendar export (B5)

Owner: Vy. Shared errors/authentication: [README.md](README.md). Booking data and ownership: [bookings-customer.md](bookings-customer.md). PA#4 only; preserved PA#3 mock examples are unchanged.

## GET /api/bookings/{code}/calendar

Customer only, for the customer's own booking whose persisted status is exactly `Đã đặt lịch`. No body. No query except the shared mock-only `mode`, which Express ignores. Code matches `^GS-[0-9]{4,}$`. Authentication, role and input validation precede lookup, then ownership and status. A booking in Chờ cọc 30%, Đã hủy or Hoàn thành cannot export, including through direct HTTP.

Success: HTTP 200, `Content-Type: text/calendar; charset=utf-8`, `Content-Disposition: attachment; filename="GS-1020.ics"` (actual validated code), `Cache-Control: private, no-store`, `X-Content-Type-Options: nosniff`. Body is a UTF-8 iCalendar file, not JSON. This endpoint reads one consistent database snapshot; it never creates/changes bookings, proposals, payments, reminders, jobs or photos and does not run payment expiry/backfill.

The calendar contains VERSION:2.0, PRODID, CALSCALE:GREGORIAN and one VEVENT for each of the 1–10 valid stored booking milestones, ordered by stored position. Events have UID, DTSTAMP, DTSTART, DTEND, SUMMARY, LOCATION and DESCRIPTION. Each UID is `{code}-m{position}@gradstudio.local`, using the persisted booking item position. Repeated downloads and edits to the time or label retain the UID. These UIDs replace the draft makeup/shoot UIDs; importing again can duplicate an event imported from the draft. DTSTAMP is the export clock, using APP_NOW when configured. Dates are UTC with Z, representing the stored instants exactly; for GS-1024, 13:00–14:00 and 14:00–16:00 on 24/10/2026 in Vietnam correspond to 06:00–07:00Z and 07:00–09:00Z. DTEND is exclusive.

SUMMARY uses the booking code and the exact stored milestone label. LOCATION uses the booking's stored room names, or the studio name GradStudio when that milestone has no room. No unverified street address is invented. Export only this allowlist: code, milestone label/instants, room names and a short no-sync note. No customer/staff account identity or contact details, money, payment data, tokens, conversation ID or final-photo link is exported. Text escapes backslash, comma, semicolon and newline. Use CRLF, end with CRLF, fold physical lines at 75 UTF-8 octets without splitting a code point; continuation lines start with one space. Do not add an automatic sync subscription, attendees, organiser, OAuth, email attachment or VALARM promise.

The download is a snapshot for manual import. Stable UID does not guarantee that a target calendar deduplicates/updates a repeated import. The UI must show: “Tải file để nhập vào ứng dụng lịch. Lịch đã nhập không tự cập nhật khi studio đổi giờ.” After a change/cancellation, the customer must check and update/delete imported events themselves. Google Calendar desktop import instructions: [Google help](https://support.google.com/calendar/answer/37118?hl=vi). The link announces that it opens a new tab. Actual import acceptance must be recorded separately from format/HTTP tests.

### Errors

All errors are JSON with the shared error shape, not a downloadable calendar.

| Status | Code | Condition / message |
| --- | --- | --- |
| 401 | UNAUTHENTICATED | Missing/invalid/expired session: `Bạn cần đăng nhập.` |
| 403 | FORBIDDEN | Non-customer role or another customer's booking: `Bạn không có quyền thực hiện thao tác này.` |
| 400 | VALIDATION_FAILED | Malformed code, unknown query or any body, shared fields/messages from bookings-customer.md |
| 404 | NOT_FOUND | Valid code not found: `Không tìm thấy booking này.` |
| 409 | INVALID_STATUS | Status is not Đã đặt lịch: `Chỉ có thể tải lịch khi booking Đã đặt lịch.` |
| 409 | INVALID_STATUS | Inconsistent/missing stored milestones: `Lịch chụp chưa có đủ các mốc giờ hợp lệ.` |
| 500 | INTERNAL | Unexpected failure: shared safe Vietnamese message |

### Examples on a fresh seed

GS-1020 is already Đã đặt lịch and owned by Linh. Per the course checker README, the non-JSON example shows status/headers only; full content is verified by HTTP tests. The original strict checker may still report its known nonempty-body failure; retain and report that result without an adapter or exclusion.

```http
GET /api/bookings/GS-1020/calendar HTTP/1.1
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 200 OK
Content-Type: text/calendar; charset=utf-8
Content-Disposition: attachment; filename="GS-1020.ics"
Cache-Control: private, no-store
X-Content-Type-Options: nosniff
```

```http
GET /api/bookings/GS-1024/calendar HTTP/1.1
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{ "error": { "code": "INVALID_STATUS", "message": "Chỉ có thể tải lịch khi booking Đã đặt lịch." } }
```

```http
GET /api/bookings/GS-1020/calendar HTTP/1.1
Authorization: Bearer {{token:customer2}}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{ "error": { "code": "FORBIDDEN", "message": "Bạn không có quyền thực hiện thao tác này." } }
```

```http
GET /api/bookings/GS-1020/calendar HTTP/1.1
Authorization: Bearer {{token:thao}}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{ "error": { "code": "FORBIDDEN", "message": "Bạn không có quyền thực hiện thao tác này." } }
```

```http
GET /api/bookings/GS-1020/calendar HTTP/1.1
```

```http
HTTP/1.1 401 Unauthorized
Content-Type: application/json

{ "error": { "code": "UNAUTHENTICATED", "message": "Bạn cần đăng nhập." } }
```

## Changes

- 2026-12-12: Define the owner-only, confirmed-booking iCalendar snapshot export before tests/code. Preserve the existing booking API, seed, checker and reminder channels. No import or sync success is claimed without observation.

- 2026-12-13: Export each saved milestone with its own label, times and persistent position-based UID to support all valid booking proposals.
