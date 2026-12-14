# Customer Google Calendar sync (B5)

Owner: Vy. PA#4 Express only; the preserved PA#3 mock has no Google client. Replaces the studio invitation flow of `calendar-invitations.md` (removed 2026-12-14). R9 reminders, payments and booking rules do not depend on anything here.

A customer connects their own Google account once. The server then keeps one event per confirmed booking in a separate **GradStudio** calendar that the server creates in that account: added after a successful deposit (`Chờ cọc 30%` → `Đã đặt lịch`), changed when a milestone time changes, deleted when the booking becomes `Đã hủy`. Connecting also queues every `Đã đặt lịch` booking of that customer whose last milestone ends after the server's current time. No `.ics` file is involved.

Every route takes no body and no query except the callback. Unexpected body, query or a booking code that is not `GS-` followed by at least four digits returns 400 VALIDATION_FAILED. Protected routes use bearer authentication: 401 UNAUTHENTICATED without a valid token, 403 FORBIDDEN for a role other than `customer` or a booking of another customer. Unknown booking returns 404 NOT_FOUND. Unexpected failures return 500 INTERNAL. All responses are `Cache-Control: private, no-store` and `Referrer-Policy: no-referrer`.

## Security and identity

- One dedicated Web OAuth client, offline access, the single scope `https://www.googleapis.com/auth/calendar.app.created`. The app can create its own calendars and manage events in them; it cannot read or change any other calendar of the customer. A consent that does not grant this scope is refused.
- Consent uses a random single-use `state` bound to the customer and to the browser (HttpOnly cookie, PKCE S256), expiring after ten minutes of real time.
- The refresh token is encrypted with AES-256-GCM under `CALENDAR_TOKEN_KEY`, with the customer id as associated data. Access tokens live in memory only. Codes, tokens and Google addresses are never logged or returned.
- One calendar per customer. Its id is kept after disconnecting, so reconnecting the same Google account reuses it. Only when Google reports that calendar missing does the server create a new one and write the customer's current bookings into it.
- One event per booking, with a fixed event id derived from the booking code. Before writing, the server reads that id; a private revision marker on the event recognises a write whose response was lost, so no duplicate event is created and a reconnect never re-adds events.

## Sync status

`GET /api/bookings/{code}/calendar-sync` returns one of:

| `status` | Meaning |
| --- | --- |
| `null` | Nothing to sync: the booking is not `Đã đặt lịch` yet, or the customer was not connected when it was confirmed and has not connected since |
| `"pending"` | Queued; the worker writes to Google within seconds |
| `"synced"` | Google accepted the current version of the event |
| `"removed"` | The booking was cancelled and its event deleted (or already absent) |
| `"paused"` | Unfinished work while the customer is disconnected or must reconnect; resumes automatically after reconnecting |
| `"error"` | Automatic retries are exhausted or Google refused the request; the owner may retry |

A trigger in the same PostgreSQL transaction as the booking change only records the desired revision; Google is called afterwards by one serialized worker, so no Google failure changes a payment or a booking. Network errors, HTTP 5xx, 409, 412, 429 and a Calendar 403 whose non-empty `error.errors` reasons are all `rateLimitExceeded` or `userRateLimitExceeded` retry after 15, 30, 60 and 120 seconds; the fifth failure gives `error`. Any other 400/403 gives `error` at once. A refresh-token `invalid_grant` or an unreadable stored token marks the connection `reconnectRequired` without spending attempts. A customer who deletes the event in Google gets it back on the next write, because the GradStudio calendar mirrors the bookings.

## GET /api/calendar/connection

customer. 200 returns `{ configured, connected, reconnectRequired }` (booleans). `configured` is false when the server lacks any of the four `CALENDAR_*` settings; then the other two are false and nothing else is called.

```http
GET /api/calendar/connection HTTP/1.1
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"configured":false,"connected":false,"reconnectRequired":false}
```

```http
GET /api/calendar/connection HTTP/1.1
Authorization: Bearer {{token:thao}}
```

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{"error":{"code":"FORBIDDEN","message":"Bạn không có quyền thực hiện thao tác này."}}
```

## POST /api/calendar/connection

customer. 200 returns `{ url }`: the Google consent page, opened in the same tab. Sets the ten-minute HttpOnly, SameSite=Lax browser cookie restricted to `/api/calendar/callback` (Secure on HTTPS). Starting again replaces the customer's earlier unfinished consent. Missing configuration returns 409 INVALID_STATUS.

```http
POST /api/calendar/connection HTTP/1.1
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{"error":{"code":"INVALID_STATUS","message":"Studio chưa bật đồng bộ Google Calendar."}}
```

## GET /api/calendar/callback

Google redirects the browser here; there is no bearer token. Query `state` plus either `code` or `error`; Google metadata (`scope`, `authuser`, `prompt`, `hd`, `iss`) is ignored. A missing, malformed, expired, reused or other-browser `state` returns 400 VALIDATION_FAILED as JSON and leaves any other consent untouched.

Once `state` and the browser cookie match, the consent is consumed and the cookie cleared, and the browser is always sent back with 303 to `/lich-chup?google-calendar=<result>`:

- `connected`: the refresh token is stored, the connection is active and future confirmed bookings are queued.
- `denied`: the customer cancelled on Google, or did not grant the calendar scope.
- `failed`: configuration missing, code exchange failed or the account is no longer an active customer.

```http
GET /api/calendar/callback HTTP/1.1
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error":{"code":"VALIDATION_FAILED","message":"Dữ liệu chưa hợp lệ.","details":{"fields":{}}}}
```

## DELETE /api/calendar/connection

customer. Stops syncing at once: the stored refresh token is erased and unfinished consents are dropped, then the server asks Google to revoke that token. The GradStudio calendar and its events stay in the customer's Google account. Unfinished work stays queued as `paused`. 200 returns `{ connected: false, revoke }`, where `revoke` is `"done"` (Google confirmed), `"failed"` (Google could not be reached; the token is still erased locally and the customer can remove access at https://myaccount.google.com/permissions) or `"none"` (nothing was connected).

Revoking affects only this OAuth grant. Google sign-in (`google-login.md`) stores no Google token and keeps working; at most Google shows its consent screen again on the next sign-in.

```http
DELETE /api/calendar/connection HTTP/1.1
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"connected":false,"revoke":"none"}
```

## GET /api/bookings/{code}/calendar-sync

customer, owner of the booking. 200 returns `{ status }` as in the table above.

```http
GET /api/bookings/GS-1024/calendar-sync HTTP/1.1
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"status":null}
```

## POST /api/bookings/{code}/calendar-sync/retry

customer, owner of the booking. Only `error` while connected can be retried: attempts reset and the job is queued with the current booking data. 202 returns `{ status: "pending" }`. Any other status returns 409 INVALID_STATUS. Never calls Google directly.

```http
POST /api/bookings/GS-1024/calendar-sync/retry HTTP/1.1
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/json

{"error":{"code":"INVALID_STATUS","message":"Chỉ thử lại được khi đồng bộ lịch gặp lỗi."}}
```

Success examples for a configured server (illustrative only; CI never starts a real consent):

- `POST /api/calendar/connection` → 200 `{ "url": "https://accounts.google.com/o/oauth2/v2/auth?..." }`.
- `GET /api/calendar/callback?state=…&code=…` with the matching cookie → 303, `Location: /lich-chup?google-calendar=connected`.
- `GET /api/bookings/GS-1024/calendar-sync` after the deposit → 200 `{ "status": "synced" }`.

## Changes

- 2026-12-14: Replace the studio invitation contract with customer-owned Google Calendar sync, at Vy's request (PR #96).
