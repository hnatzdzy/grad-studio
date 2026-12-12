# Studio Google Calendar invitations (B5)

Owner: Vy. PA#4 Express only. Separate from R9 and manual calendar downloads.

Every route takes no body and no query except the callback. Shared README error shape. Unexpected body, query or invalid booking code (GS- followed by at least four digits) returns 400 VALIDATION_FAILED. Protected routes use bearer authentication (401 UNAUTHENTICATED, 403 FORBIDDEN for wrong role or owner). Unknown booking returns 404 NOT_FOUND. Unexpected internal failures return 500 INTERNAL. All responses are private, no-store.

Use a dedicated Web OAuth client with offline calendar.events.owned access to the studio primary calendar. Use the configured studio identity as the calendar target and verify its ownership before storing credentials. Bind a random single-use state to the browser and superadmin, with PKCE and ten-minute real-time expiry. Keep secrets server-side, encrypt persisted refresh tokens using AES-256-GCM with a separate environment key, use access tokens in memory only. Never log codes, addresses or tokens.

A transition to Đã đặt lịch queues one durable job in the same PostgreSQL transaction. Failed, late and conflicting deposits do not trigger it. Schedule changes revise the job. Cancellation requests deletion. No backfill on connect. One stable event ID per booking, one attendee from the booking customer, one event spanning all milestones in Vietnam time. Send updates to all participants. Processing happens after commit with serialized delivery, remote revision reconciliation and bounded retries. A disconnected studio pauses delivery. No Google failure changes a payment or booking.

Status is null without a job, pending while queued, sent when Google accepts the invitation request (not proof of delivery or attendance), error after failed attempts, cancelled after removal or confirmed absence. Retry always uses current server data.

## GET /api/admin/calendar

superadmin. 200 returns { configured, connected } booleans. No credentials are exposed.

```http
GET /api/admin/calendar HTTP/1.1
Authorization: Bearer {{token:superadmin}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"configured":false,"connected":false}
```

## POST /api/admin/calendar/connect

superadmin. 200 returns { url } for same-tab OAuth consent. Sets a ten-minute HttpOnly SameSite=Lax browser nonce cookie (Secure on HTTPS). Missing configuration returns 409 INVALID_STATUS.

```http
POST /api/admin/calendar/connect HTTP/1.1
```

```http
HTTP/1.1 401 Unauthorized
Content-Type: application/json

{"error":{"code":"UNAUTHENTICATED","message":"Bạn cần đăng nhập."}}
```

## GET /api/admin/calendar/callback

OAuth state. Only query state and code are required. Google metadata (scope, authuser, prompt, hd, iss) is ignored. Denial or missing, expired, reused, wrong-browser or invalid state returns 400 VALIDATION_FAILED. The grant belongs to the initiating active superadmin. Missing configuration, invalid grant, wrong studio or exchange failure returns 409 INVALID_STATUS. Success redirects 303 to /he-thong/cai-dat.

```http
GET /api/admin/calendar/callback HTTP/1.1
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error":{"code":"VALIDATION_FAILED","message":"Dữ liệu chưa hợp lệ.","details":{"fields":{}}}}
```

## DELETE /api/admin/calendar

superadmin. 200 returns { connected: false }. Erase local credentials and invalidate pending grants. Does not cancel events. Remove Google consent separately to revoke the grant.

```http
DELETE /api/admin/calendar HTTP/1.1
```

```http
HTTP/1.1 401 Unauthorized
Content-Type: application/json

{"error":{"code":"UNAUTHENTICATED","message":"Bạn cần đăng nhập."}}
```

## GET /api/bookings/{code}/invitation

customer. 200 returns { status } for the booking owner.

```http
GET /api/bookings/GS-1020/invitation HTTP/1.1
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"status":null}
```

## POST /api/bookings/{code}/invitation/retry

customer. Only the owner can requeue a failed invitation, including a failed cancellation. 202 returns { status: "pending" }. Other states return 409 INVALID_STATUS. No direct Google call.

```http
POST /api/bookings/GS-1020/invitation/retry HTTP/1.1
```

```http
HTTP/1.1 401 Unauthorized
Content-Type: application/json

{"error":{"code":"UNAUTHENTICATED","message":"Bạn cần đăng nhập."}}
```

## Changes

- 2026-12-13: Define studio consent and customer invitation status and retry.
