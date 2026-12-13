# B5 studio calendar handoff

PR #96 targets main after #84, #93 and #88. The [HTTP contract](../api/calendar-invitations.md) is separate from the downloadable snapshot on #95. Check the two booking-page additions together after both land. R9 still owns reminder email. No guest authorization or file upload is needed.

## Upgrade before starting the API

Run `npm run migrate` from `server/` against the intended database. Keep existing data. The command applies any outstanding migrations, including these Calendar changes.

- **014** creates the studio connection, OAuth grants, invitation queue and booking triggers. A reschedule can return a sent job to `pending` and reset its attempt count.
- **015** adds reconnect and review flags and records `remote_seen` for jobs still marked `sent`.
- **016** marks existing `pending` and `error` jobs without a recorded confirmation as `legacy_unverified`. Even revision 1 with zero attempts is included. Neither counter proves whether Google received an earlier request.

When the worker next processes a flagged job, it looks up the stable event ID on the original studio calendar. It can confirm or update a matching managed event. If the event is missing for an active booking, the worker reports `attention` to avoid recreating a deleted event. This means an older invitation that was never sent may need manual delivery. A missing event for a cancelled booking completes cancellation. New jobs retain normal first delivery.

**If a booking shows `attention`**, check the original calendar against the booking, confirm the current time or cancellation with the guest and handle any necessary calendar changes directly there. Check for an existing invitation before sending another. Customer retry returns HTTP 409 `INVALID_STATUS`. Rescheduling does not clear the flag and there is no in-app override.

## Local setup

1. Enable the Calendar API. Use a separate Web OAuth client from Google Login. Add only the studio organizer to the testing audience. Register the exact callback under **Authorized redirect URIs**, for example `http://localhost:5173/api/admin/calendar/callback`. Use that same origin for Vite, including the port. Proxy /api to Express. Do not log request query strings at the proxy.
2. Use the six CALENDAR entries from server/.env.example in the private server environment. Set CLIENT_ID and CLIENT_SECRET from the Web client, STUDIO to the primary Gmail calendar ID, REDIRECT_URI to the callback, and TOKEN_KEY to 32 random bytes encoded as 64 hexadecimal characters. Keep the key stable across restarts. Reconnect after key rotation. Leave CALENDAR_APPROVED_RECIPIENT blank until the human operator approves the exact test guest. Never use real credentials in CI.
3. Open /he-thong/cai-dat as superadmin. Connect and authorize the studio account. The only requested scope is calendar.events.owned. The server verifies owner access on the configured calendar. An unconfigured server continues serving ordinary bookings. Disconnect erases local credentials and pauses the queue. An already dispatched request can still complete. Revoke the app separately in Google to withdraw consent.
4. In a dedicated demo database, verify the stored customer's address privately before enabling delivery. Only after approval set CALENDAR_APPROVED_RECIPIENT to that exact lowercase address, restart the server, then confirm a future booking through a valid sandbox deposit. The variable restricts delivery and cannot override the recipient. Leave it set for subsequent changes and cancellation. Other recipients fail closed. Do not use a shared production calendar for the demo.
5. Inspect the studio event, guest inbox, time, room and milestones. Move the booking, check the same event, cancel and check cancellation. Attendee settings control calendar display. A sent status means Google accepted the request. A real inbox check remains required.

## Recovery and limits

- Confirmation while connected inserts the job. No historical import. Moving or cancelling a tracked booking updates the desired revision even while disconnected. Reconnect the same studio to resume.
- One worker polls every five seconds with a PostgreSQL session advisory lock. A new access token is requested for each attempt.
- Network, stale access and contention failures use exponential backoff. A Google Calendar HTTP 403 follows the same policy only if `error.errors` is a nonempty list and every `reason` is `rateLimitExceeded` or `userRateLimitExceeded`. A permission error, an unknown reason, a mix of rate limits and other reasons, an empty list or an unreadable 403 response requires `attention`.
- The worker schedules retries after 15, 30, 60 and 120 seconds. The fifth transient failure sets `error`. The booking owner can then start another bounded retry cycle with the same event ID while the studio is connected and the recipient is approved.
- On refresh-token `invalid_grant`, sign in as Superadmin and reconnect the original studio. Queued work resumes automatically using the current revision. The customer cannot retry while authorization or recipient approval is missing. Reload the booking to see recovery from a pause.
- The approved recipient is an exact filter, never a substitute address. Blank or mismatched approval prevents delivery without spending retries. Restoring approval can release existing pending work for that address. Check the dedicated test database before enabling it.
- Jobs stay bound to the original calendar. If the studio changes, reconnect the original account to resume its jobs. A new studio does not inherit pending jobs. On reconciliation, a cancelled remote event, a missing previously confirmed event, an unrecognized marker, an unexpected attendee or a permanent 400/403 needs studio inspection. Check the original calendar and handle the affected schedule manually. There is no background scan for external edits to already sent events, automatic recreation or manual override in the app.
- A matching callback consumes its browser grant and clears the cookie even after consent denial. The callback still returns JSON errors with HTTP 400 or 409. Start a fresh connection from Settings.
- One booking ID maps to one event per studio. Read before writing. The private revision marker recovers an accepted write after a lost response. ETag conditions protect against competing writes. The local revision prevents stale workers from clearing newer work. Delivery to inboxes and exactly-once email are outside the application's control.
- External Testing permits up to 100 test users and the Calendar offline grant expires after seven days. Reconnect before presenting. See [Google testing restrictions](https://support.google.com/cloud/answer/15549945?hl=en), [Web OAuth](https://developers.google.com/identity/protocols/oauth2/web-server) and [event invitations](https://developers.google.com/workspace/calendar/api/v3/reference/events/insert).
- Offline test from server with a disposable test database: `node --test test/calendar-invitations.test.js`. The provider is injected in process. No real Google token or mail is used.

- Browser regression: serve a local client build backed by the PA3 mock, then run `node checks/calendar-invitations.browser.mjs http://127.0.0.1:5196` from the repository root. Replace the port as needed. Set CHROME_BIN to a local Chrome executable outside Windows. The probe simulates the invitation endpoints and uses a new browser profile.
