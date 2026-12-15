# B5 customer Google Calendar sync

PR #96. Each customer connects their own Google account once; the server keeps one event per confirmed booking in a separate **GradStudio** calendar in that account. The [HTTP contract](../api/calendar-sync.md) lists the endpoints and statuses. This replaces the studio-organizer invitations reviewed earlier on #96 and the `.ics` download of #95 (closed). R9 reminder e-mail, payments and booking rules are unchanged.

## Upgrade an existing database

Run `npm run migrate` from `server/`. Do not reseed or reset a database you want to keep.

- **018** drops the 014 triggers and function, so no new studio invitation is ever queued.
- It renames the 014–016 tables to `legacy_studio_calendar`, `legacy_studio_calendar_grants` and `legacy_studio_invitations`. Their rows stay as history; no code reads or writes them.
- The old studio refresh token stays encrypted in `legacy_studio_calendar`. To withdraw it, the studio account removes GradStudio at <https://myaccount.google.com/permissions>. A team member may drop the legacy tables later in a new migration once nobody needs the history.
- It creates `calendar_links`, `calendar_consents` and `calendar_events` and new triggers. Nobody is connected after the upgrade, so nothing is queued until a customer connects.

## Google Cloud setup (once per project)

1. Use the Google Cloud project of Google sign-in or a new one. **APIs & Services → Library → Google Calendar API → Enable.**
2. **Google Auth Platform → Branding:** app name GradStudio, support and developer e-mail.
3. **Audience:** External, Testing. Add every Gmail that will test as a customer under **Test users**. Only they can consent. In Testing, Google expires the refresh token after seven days: reconnect before a demo.
4. **Data Access:** add only `https://www.googleapis.com/auth/calendar.app.created`.
5. **Clients → Create client → Web application**, separate from the sign-in client (sign-in refuses the same client ID). **Authorized redirect URI:** exactly `http://localhost:5173/api/calendar/callback`. No JavaScript origin is needed.
6. In `server/.env` (never committed) set `CALENDAR_CLIENT_ID`, `CALENDAR_CLIENT_SECRET`, `CALENDAR_REDIRECT_URI` and `CALENDAR_TOKEN_KEY` (64 hexadecimal characters, `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`). Keep the key stable; a new key makes every customer reconnect. Never put real values in CI or a chat.
7. Serve the client on port 5173 with `/api` proxied to Express, so the browser returns to the registered URI. Do not log query strings at the proxy: the callback carries the authorization code.

Without all four values the server runs normally, the Google Calendar link on the booking list is hidden and no Google request is made.

## How it behaves

- **Connect** (`/lich-chup` → *Kết nối Google Calendar*): Google consent with PKCE and a ten-minute single-use state bound to this browser. The refresh token is stored encrypted (AES-256-GCM, customer id as associated data). Then every `Đã đặt lịch` booking of the customer whose last milestone ends after the server's current time is queued. A consent without the calendar scope is revoked at once and reported as `denied`.
- **Deposit, reschedule, cancel:** a database trigger records the desired revision in the same transaction. One worker (PostgreSQL advisory lock, every five seconds, up to 20 bookings per tick) writes to Google after commit. No Google failure changes a payment or a booking.
- **No duplicates:** one calendar id per customer, kept after disconnect; one event id per booking derived from its code. The worker reads before writing, and a private revision marker on the event recognises a write whose response was lost. If Google lost the response to creating the calendar itself, one extra empty GradStudio calendar may remain; events only ever go into the stored one.
- **Disconnect:** erases the stored token, then asks Google to revoke it. The GradStudio calendar and its events stay. Changes made meanwhile wait as `paused`; reconnecting the same Google account reuses the calendar and patches only what changed.
- **Google sign-in is separate:** it uses its own client and stores no Google token, so revoking the calendar grant does not sign anyone out. Google may treat clients of one project as one app and show its consent screen again at the next Google sign-in. This must be confirmed with real accounts (see below).
- **Retries:** network errors, 5xx, 409, 412, 429 and a pure rate-limit 403 wait 15, 30, 60 and 120 seconds; the fifth failure gives `error`, which the owner can retry from the booking page. Other 400/403 give `error` at once. `invalid_grant` or an unreadable token sets *Cần kết nối lại* without spending attempts; a stale answer never disables a newer connection.
- **Edits in Google:** a calendar the customer deleted is created again with their current bookings; an event they deleted comes back at the next change of that booking. Nothing watches Google continuously.

## Checks

- Offline: from `server/`, `node --test test/calendar-sync.test.js test/calendar-sync-upgrade.test.js` against a disposable `_test` database. Google is an in-process stand-in; no real token or mail.
- Browser: serve a client build backed by the PA3 mock, then `node checks/calendar-sync.browser.mjs http://127.0.0.1:5196` from the repository root (set `CHROME_BIN` outside Windows). It checks the Calendar link beside the map link, its dialogs and the booking status at 360/768/1280 px with 16 and 32 px text.
- Real Google (only after Vy approves): connect a test user, pay a deposit, see the event at 13:00–16:00 on 24/10/2026 for GS-1024, reschedule, cancel, disconnect, reconnect, then sign in with Google again to confirm the sign-in still works.
