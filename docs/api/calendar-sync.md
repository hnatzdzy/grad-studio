# Customer Google Calendar sync (B5)

Owner: Vy. PA#4 Express only; the preserved PA#3 mock has no Google client. Replaces the studio invitation flow of `calendar-invitations.md` (removed 2026-12-14). R9 reminders, payments and booking rules do not depend on anything here.

A customer connects their own Google account once. The server then keeps one event per confirmed booking in a separate **GradStudio** calendar that the server creates in that account: added after a successful deposit (`Chờ cọc 30%` → `Đã đặt lịch`), changed when a milestone time changes, deleted when the booking becomes `Đã hủy`. Connecting (after the customer confirms, see `POST /api/calendar/connection/confirm`) also checks every booking of that customer whose last milestone ends after the server's current time, whatever its earlier sync status, against the Google account that is connected now. No `.ics` file is involved.

Every route takes no body and no query except the callback. Unexpected body, query or a booking code that is not `GS-` followed by at least four digits returns 400 VALIDATION_FAILED. Protected routes use bearer authentication: 401 UNAUTHENTICATED without a valid token, 403 FORBIDDEN for a role other than `customer` or a booking of another customer. Unknown booking returns 404 NOT_FOUND. Unexpected failures return 500 INTERNAL. All responses are `Cache-Control: private, no-store` and `Referrer-Policy: no-referrer`.

## Security and identity

- One dedicated Web OAuth client, offline access, the single scope `https://www.googleapis.com/auth/calendar.app.created`. The app can create its own calendars and manage events in them; it cannot read or change any other calendar of the customer. A consent that does not grant this scope is refused.
- Consent uses a random single-use `state` bound to the customer and to the browser (HttpOnly cookie, PKCE S256), expiring after ten minutes of real time. The callback only exchanges the code and keeps the encrypted token with the consent. Nothing is synced until the same customer, signed in, confirms; a customer who signed out, or a different customer, cannot complete someone else's consent.
- The refresh token is encrypted with AES-256-GCM under `CALENDAR_TOKEN_KEY`, with the OAuth client id and the customer id as associated data. A token copied to another customer, or kept after `CALENDAR_CLIENT_ID` changed, no longer decrypts and the customer must connect again. Access tokens live in memory only. Codes, tokens and Google addresses are never logged or returned.
- The Calendar OAuth client belongs to its own Google Cloud project, not the project of Google sign-in: Google's revoke removes every permission a customer gave to the whole project.
- The server revokes a token only when the customer disconnects. A callback that is refused, expired, belongs to another customer or lacks the calendar scope drops the token it received without calling Google, because revoking would also switch off a connection the same Google account already has.
- One GradStudio calendar per Google account the customer connects. The server remembers the ids it created for the customer. After connecting it tries the stored id and then the remembered ones with the new token; the first it can read is used again. Only when none is readable does it create a new calendar and write the customer's bookings whose last milestone is still ahead into it. A session that is over is never written into a new calendar.
- Connecting a different Google account leaves the calendar and events in the earlier account as they are: they are no longer updated or deleted, and the customer can delete that calendar in Google. Going back to the earlier account reuses its calendar and brings it up to date, including events to delete for bookings cancelled meanwhile.
- One event per booking, with a fixed event id derived from the booking code. Before writing, the server reads that id; a private revision marker on the event recognises a write whose response was lost, so no duplicate event is created and a reconnect never re-adds events.

## Sync status

`GET /api/bookings/{code}/calendar-sync` returns one of:

| `status` | Meaning |
| --- | --- |
| `null` | Nothing to sync: the booking is not `Đã đặt lịch` yet, or the customer was not connected when it was confirmed and has not connected since |
| `"pending"` | Queued; the worker writes to Google within seconds. Also right after connecting, until the worker has checked the booking against the account that is connected now |
| `"synced"` | The current version of the event is in the GradStudio calendar of the connection that is active now |
| `"removed"` | The booking was cancelled and its event deleted (or already absent) |
| `"paused"` | Unfinished work while the customer is disconnected or must reconnect; resumes automatically after reconnecting |
| `"error"` | Automatic retries are exhausted or Google refused the request; the owner may retry |

Every update the worker makes carries the connection's generation, so a late answer from an earlier connection (another Google account, or before a disconnect) never changes the state of a newer one: the booking stays `pending` and is checked again.

A trigger in the same PostgreSQL transaction as the booking change only records the desired revision; Google is called afterwards by one serialized worker, so no Google failure changes a payment or a booking. Network errors, HTTP 5xx, 409, 412, 429 and a Calendar 403 whose non-empty `error.errors` reasons are all `rateLimitExceeded` or `userRateLimitExceeded` retry after 15, 30, 60 and 120 seconds; the fifth failure gives `error`. Any other 400/403 gives `error` at once. A refresh-token `invalid_grant` or an unreadable stored token marks the connection `reconnectRequired` without spending attempts. A customer who deletes the event in Google gets it back on the next write, because the GradStudio calendar mirrors the bookings.

## GET /api/calendar/connection

customer. 200 returns `{ configured, connected, reconnectRequired }` (booleans). `connected` is true only after `confirm`. `reconnectRequired` is also true when the stored token can no longer be read (the key or the OAuth client changed). `configured` is false when the server lacks any of the four `CALENDAR_*` settings; then the other two are false and nothing else is called.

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

customer. 200 returns `{ url }`: the Google consent page, opened in the same tab. Sets the ten-minute HttpOnly, SameSite=Lax browser cookie restricted to `/api/calendar` (Secure on HTTPS), so both the callback and `confirm` receive it. Starting again replaces the customer's earlier unfinished consent. Missing configuration returns 409 INVALID_STATUS.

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

Once `state` and the browser cookie match, the state is spent (a second callback with it returns 400) and the browser is always sent back with 303 to `/lich-chup?google-calendar=<result>`:

- `confirm`: the code was exchanged and the encrypted refresh token is kept with the consent, not yet in the connection. The cookie stays so that the page can call `POST /api/calendar/connection/confirm` within the ten minutes.
- `denied`: the customer cancelled on Google, or did not grant the calendar scope. The token Google gave, if any, is dropped without calling revoke; the cookie is cleared and nothing is stored.
- `failed`: configuration missing or the code exchange failed. The cookie is cleared and nothing is stored.

```http
GET /api/calendar/callback HTTP/1.1
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error":{"code":"VALIDATION_FAILED","message":"Dữ liệu chưa hợp lệ.","details":{"fields":{}}}}
```

## POST /api/calendar/connection/confirm

customer, no body. The browser calls it after the callback sent it back with `google-calendar=confirm`; it needs the `calendarGrant` cookie of that consent. In one transaction the server spends the consent matching the cookie (it works once, within ten minutes), stores the refresh token as the connection (a new generation), queues every booking of the customer whose last milestone ends after the server's current time, and clears the cookie. 200 returns `{ connected: true }`. The result shown to the customer comes from this response, never from the address.

- 400 VALIDATION_FAILED: no cookie, an unknown, already used or expired consent, or the code was not exchanged yet.
- 401 UNAUTHENTICATED: not signed in, or the account is no longer active; nothing is stored.
- 403 FORBIDDEN: a role other than `customer`.
- 409 INVALID_STATUS: the consent was started by another customer (for example after a sign-out on a shared computer). The consent and its token are dropped, the cookie is cleared, nothing is stored and nothing is revoked. Message: `Lần kết nối này thuộc tài khoản khác và đã bị hủy.`

```http
POST /api/calendar/connection/confirm HTTP/1.1
Authorization: Bearer {{token:linh}}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error":{"code":"VALIDATION_FAILED","message":"Dữ liệu chưa hợp lệ.","details":{"fields":{}}}}
```

## DELETE /api/calendar/connection

customer. Stops syncing at once: the stored refresh token is erased and unfinished consents are dropped, then the server asks Google to revoke that token. The GradStudio calendar and its events stay in the customer's Google account. Unfinished work stays queued as `paused`. 200 returns `{ connected: false, revoke }`, where `revoke` is `"done"` (Google confirmed), `"failed"` (Google could not be reached; the token is still erased locally and the customer can remove access at https://myaccount.google.com/permissions) or `"none"` (nothing was connected).

Google's revoke removes every permission the customer gave to the Calendar Google Cloud project, which is separate from the project of Google sign-in. Google sign-in (`google-login.md`) stores no Google token and uses its own project, so it keeps working; this still has to be confirmed with real accounts.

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
- `GET /api/calendar/callback?state=…&code=…` with the matching cookie → 303, `Location: /lich-chup?google-calendar=confirm`; then `POST /api/calendar/connection/confirm` with the same cookie and the customer's bearer token → 200 `{ "connected": true }`, or 409 for another customer.
- `GET /api/bookings/GS-1024/calendar-sync` after the deposit → 200 `{ "status": "synced" }`.

## Changes

- 2026-12-14: Replace the studio invitation contract with customer-owned Google Calendar sync, at Vy's request (PR #96).
- 2026-12-15: Add `POST /api/calendar/connection/confirm` and move the connection into it; keep the consent cookie on `/api/calendar`; check every future booking against the connected account when connecting; remember created calendars so switching Google account and back creates no second calendar; stop revoking tokens except on disconnect; bind the encrypted token to the OAuth client; require a separate Google Cloud project (review of #96 by Hằng).
