# Superadmin statuses and daily opening hours

Date: 2 December 2026. Assistant: OpenAI Codex (GPT-6). Human acceptance is not claimed.

- Contract was committed before mock/client changes. Status is active or locked, with no invited state per Vy's clarification. Search/filter operate on the API's account list; actual Admin login updates lastLoginAt and locked credentials/tokens are refused.
- Initial legacy settings still work. S2 displays seven daily rows and saves the complete weekly shape; each day can close independently. The shared schedule helper supplies the availability endpoint and Admin proposal/create/reschedule writes, so an unavailable suggestion is not offered and a closed day cannot receive a new schedule. Existing bookings are not rewritten. End exactly at closing is accepted.
- npm test: 194/194, including seven cases in mock/test/superadmin-daily.test.mjs. The initial new reschedule test accidentally included labels, which that endpoint refuses; corrected the test body without changing the application rule.
- npm run check and client build pass (existing large-chunk advisory).
- Fresh mock for each contract pass: normal 155/155; strict 154/155, only the existing binary-preview comparison in gallery.md:420. No checker edits.
- Browser evidence: normal/slow/error/empty, Retry, account creation/filter/search, day save/reload/Cancel, validation, real schedule checks, keyboard switch, wrong-role access and locked sign-in, with twelve rendered snapshots at 360/768/1280 and browser default text 16/32 px. The final totals and HTML validation are also in AI-LOG.md. Temporary evidence is under Windows Temp, superadmin-daily-browser-final-results-20261202, superadmin-daily-tests-20261202.log and superadmin-daily-contract-20261202-{normal,strict}.

Manual check: open the local preview on 5176 and sign in as superadmin@gradstudio.test / demo1234. On Tài khoản Admin, filter Thảo (active) and Khôi (locked), search by name/email and create another active Admin. On Cài đặt, change Monday without changing Tuesday, close Sunday, save/reload and confirm the schedule API refuses that Sunday. Lock management and invitations are not implemented. Main and other local feature previews were not changed or restarted; no push or review request in this task.
