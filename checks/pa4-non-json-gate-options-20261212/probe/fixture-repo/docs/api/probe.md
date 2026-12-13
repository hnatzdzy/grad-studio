# Probe resource

JSON booking read, with values the strict mode compares.

```http
GET /api/bookings/GS-1024
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{ "booking": { "code": "GS-1024", "status": "Đã đặt lịch", "price": 1800000, "deposit": 540000, "remaining": 1260000 } }
```

Another customer's booking.

```http
GET /api/bookings/GS-1024
Authorization: Bearer {{token:customer2}}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{ "error": { "code": "FORBIDDEN", "message": "Bạn không có quyền thực hiện thao tác này.", "details": {} } }
```

The owner's preview. Status only; bytes and headers belong to an HTTP test.

```http
GET /api/previews/ph-GS-1020-001
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 200 OK
Content-Type: image/jpeg
Cache-Control: private, no-store
```

The owner's calendar file. Status only; the iCalendar text belongs to an HTTP test.

```http
GET /api/bookings/GS-1020/calendar
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 200 OK
Content-Type: text/calendar; charset=utf-8
Content-Disposition: attachment; filename="GS-1020.ics"
Cache-Control: private, no-store
X-Content-Type-Options: nosniff
```

No token.

```http
GET /api/bookings/GS-1020/calendar
```

```http
HTTP/1.1 401 Unauthorized
Content-Type: application/json

{ "error": { "code": "UNAUTHENTICATED", "message": "Bạn cần đăng nhập.", "details": {} } }
```
