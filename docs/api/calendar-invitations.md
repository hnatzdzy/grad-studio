# Studio Google Calendar invitations (B5)

Owner: Vy. PA#4 Express only. Separate from R9 and manual calendar downloads.

Every route takes no body and no query except the callback. Shared README error shape. Unexpected body, query or invalid booking code (GS- followed by at least four digits) returns 400 VALIDATION_FAILED. Protected routes use bearer authentication (401 UNAUTHENTICATED, 403 FORBIDDEN for wrong role or owner). Unknown booking returns 404 NOT_FOUND. Unexpected internal failures return 500 INTERNAL. All responses are private, no-store.

Use a dedicated Web OAuth client with offline calendar.events.owned access to the studio primary calendar. Use the configured studio identity as the calendar target and verify its ownership before storing credentials. Bind a random single-use state to the browser and superadmin, with PKCE and ten-minute real-time expiry. Keep secrets server-side, encrypt persisted refresh tokens using AES-256-GCM with a separate environment key, use access tokens in memory only. Never log codes, addresses or tokens.

A transition to Đã đặt lịch queues one durable job in the same PostgreSQL transaction. Failed, late and conflicting deposits do not trigger it. Schedule changes revise the job. Cancellation requests deletion. No backfill on connect. Keep one stable event ID and the original studio and customer per booking. Use the earliest start and latest end of all milestones, including overlapping intervals. Describe every label and local time range on a separate line, including Vietnam dates on all lines if the event spans dates. The title names GradStudio and the shoot type. Send updates to all participants. Processing happens after commit with serialized delivery, remote revision reconciliation and bounded retries. A disconnected studio pauses delivery. No Google failure changes a payment or booking.

Status is null without a job, pending while queued, sent when Google accepts the invitation request (not proof of delivery or attendance), error after retryable delivery attempts are exhausted, cancelled after removal or confirmed absence. Retry always uses current server data.

- Return "paused" for unfinished work when the studio lacks authorization or configuration, the selected studio differs from the original, or the exact recipient is not approved. Do not send or charge retry attempts while blocked. Keep the latest revision. A refresh-token invalid_grant pauses the connection until the same studio authorizes again. Reauthorization resumes queued work through the usual event ID and revision checks. A stale refresh failure must not invalidate a newer grant.
- Return "attention" when reconciliation detects a removed or unmanaged event or an unexpected attendee. Do not recreate a removed event or invite a different guest. A changed studio must never inherit another studio's jobs. Report issues at reconciliation time, without claiming to monitor edits on Google continuously.
- Only "error" offers customer retry. Neither "paused" nor "attention" allows retry. No sensitive reason, grant or address appears in the booking response.

When upgrading from 014 or 015, pending and failed jobs without a recorded Google confirmation have uncertain delivery history. A revision counts schedule changes and cannot prove delivery. Reconcile by the original studio and stable event ID before writing. If the event is missing, return "attention" without creating it again. A missing event for a cancelled booking still completes cancellation. A matching managed event can be confirmed or updated. New jobs created after the upgrade retain normal first delivery.

For a Google Calendar 403 response, retry only when the nonempty list of reasons in `error.errors` consists entirely of `rateLimitExceeded` or `userRateLimitExceeded`. Retry after 15, 30, 60 and 120 seconds, then return "error" on the fifth failed attempt. An owner retry starts another bounded cycle with the same event ID. Permission errors, unknown or mixed permanent reasons and unreadable 403 responses require "attention". This policy does not affect GradStudio's own 403 authorization checks.

## GET /api/admin/calendar

superadmin. 200 returns { configured, connected } booleans. configured indicates OAuth settings are present. Additionally return recipientConfigured (boolean) when configured, reconnectRequired: true when the current grant needs renewal (connected is false), and needsAttention: true when unfinished work belongs to another studio or requires manual intervention. Never expose credentials or email addresses.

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

OAuth state. Only query state and code are required. Google metadata (scope, authuser, prompt, hd, iss) is ignored. Denial or missing, expired, reused, wrong-browser or invalid state returns 400 VALIDATION_FAILED. The grant belongs to the initiating active superadmin. Missing configuration, invalid grant, wrong studio or exchange failure returns 409 INVALID_STATUS. Success redirects 303 to /he-thong/cai-dat. Clear the browser grant cookie after a callback with a matching state and browser, including denial or exchange failure. Do not clear a newer or unrelated grant on malformed callbacks.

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

customer. Only the owner can requeue a retryable error for the current authorized studio and approved recipient, including a failed cancellation. 202 returns { status: "pending" }. Other states return 409 INVALID_STATUS. No direct Google call.

```http
POST /api/bookings/GS-1020/invitation/retry HTTP/1.1
```

```http
HTTP/1.1 401 Unauthorized
Content-Type: application/json

{"error":{"code":"UNAUTHENTICATED","message":"Bạn cần đăng nhập."}}
```

Success examples for a configured, isolated studio (illustrative only, never initiate real consent in CI):

- POST /api/admin/calendar/connect returns HTTP 200 and JSON { "url": "https://accounts.google.com/o/oauth2/v2/auth?..." } with a fresh state and PKCE challenge.
- GET /api/admin/calendar/callback with a valid state, code and matching cookie returns HTTP 303 with Location /he-thong/cai-dat.
- POST /api/bookings/GS-1024/invitation/retry for an eligible owner returns HTTP 202 and JSON { "status": "pending" }.

## Changes

- 2026-12-13: Clarify missing legacy events and bounded retries for Google rate limits after the PR #96 review.

- 2026-12-13: Clarify milestone boundaries, delivery restrictions, recovery and retry after review of PR #96. Preserve callback HTTP errors and single-event identity.

- 2026-12-13: Define studio consent and customer invitation status and retry.
