# A4 change and cancel: checks of 1 December 2026

Run by the assistant (Claude Code) on `yen/a4-doi-huy-lich` at `f6dc2ae`, which holds the A4 dialogs and sits on `yen/a3-chi-tiet-booking` `42c0e80`. No person has repeated the checks yet.

## Setup

- `npm run build`, then `vite preview` started from a script with the same `/api` and `/catalogue/` forwarding as `client/vite.config.js`, each run against its own mock on a port of its own (3111–3117), so the ports 3001 and 4173 stayed free. `client/vite.config.js` is unchanged.
- Headless Google Chrome, Vietnamese locale. Browser font size 16 px and, for layout, 32 px (200 %), at 360, 768 and 1280 px.
- Every host except `localhost` was made unresolvable for the app runs. Only the prototype captures (`figma-*.png`) reached the internet.
- Sign-in as Thảo unless a row says otherwise. Linh, Mai and Tuấn made the payments, job changes and reads that A4 has no screen for. Demo accounts: `FRONTEND.md` §3.
- One group (`sent-reminder`) runs a **copy** of the mock outside the repository in which only GS-1020's shoot job is `Chưa bắt đầu`: no seeded booking has a sent reminder and a schedule that can still change.

## Results

`results.json` holds every check: 810, all pass.

| Group | Count | What was checked |
| --- | --- | --- |
| entry | 38 | GS-1020 to GS-1023: the actions of each booking, its own code, customer, date and times in both dialogs, the locked *Đổi lịch* and the API's refusal, closing sends nothing, opening from an A2 row |
| cancel-waiting | 25 | *Giữ lịch*, *Đóng*, Esc, focus back; one `POST` without a body; `Đã hủy` from the response; payments kept; conversation `Đã chốt lịch`; second cancel refused; A2 and A3 after going back and after reload |
| cancel-booked | 15 | GS-1024 paid: people, room and times in the dialog; slot free afterwards; unsent reminder removed, the sent GS-1020 one kept; Mai's and Tuấn's jobs labelled *Booking đã hủy* and read only, a job update refused |
| reschedule-booked | 70 | Mai busy (message, busy milestone marked and focused), 11:59 refused and 12:00 accepted, opening and closing time on weekdays and weekends, each refusal with schedule, status, reminders and typed values kept; success: request body, response on screen, same people, room and payments, jobs moved, reminder replaced, old slot free and new one held, A2 and A3 after reload |
| reschedule-paid-waiting | 18 | Paid deposit without a slot: refused while busy; `Đã đặt lịch` from the response once free, no second deposit, jobs created; a deposit taken after the slot was lost, then moved, reminder 24 hours before the new make-up |
| suggestion | 8 | The free time after a clash, filled without sending, then saved; the refusal alone when the check fails |
| reschedule-unpaid | 5 | No deposit: moved, still `Chờ cọc 30%`, no job, no reminder |
| shoot-started | 11 | The shoot job goes to `Đang làm` while the dialog is open (409, booking read again, submit locked, focus on the title), then `Hoàn thành`; the API refuses |
| completed | 11 | GS-1020 completed through the API while its cancel dialog is open: 409 shown, no actions afterwards, API refuses both changes |
| payment-live | 7 | GS-1021: warning, `409` with the deadline for both actions, values and booking unchanged |
| sent-reminder | 6 | (mock copy) the sent reminder stays, a new one for the new time; a second move replaces only the unsent one |
| expiry | 11 | Run on `5506e90`, before two later changes of spacing and focus. A real 15-minute wait: refused 5 s and 0.7 s before `expiresAt`; the same open dialog saves about 0.1 s after it; the attempt is `Thất bại`, settled at `expiresAt`; GS-1021 then cancels |
| field-client | 11 | Labels and hints; unchanged schedule, empty date and times, milestones out of order: one message at the field, tied by `aria-describedby`, focus there, nothing sent |
| write-errors | 25 | A real `400` of the mock (only the body altered on the way) at the matching field; 500, no network, 404, failed re-read after a 409: message, dialog open, values and booking kept, sending again works |
| double-reschedule, double-cancel | 17 | One write for repeated clicks, Enter, Space and `requestSubmit()`; focus stays; Esc does not close while saving |
| modes, start-slow, start-error, start-empty | 40 | `slow`, `error`, `empty` on the booking request at three widths with *Thử lại* and no page reload; slow and empty answers to both writes; `MOCK_MODE` at start-up |
| access | 35 | Signed out to sign-in and back, reload, sign out and in again; Linh, Mai, Tuấn and the superadmin get no action and send no Admin request; the API answers 403 and 401; a session lost while a dialog is open |
| keyboard | 23 | Tab order on the page and in the dialog, visible focus, the narrow menu, focus kept in the dialog and returned on Esc, a change and a cancellation with the keyboard alone (`keyboard.json`) |
| layout | 434 | Six sizes by up to thirteen states: no sideways scroll and, in the open dialog or the page, nothing outside its box; in the dialogs, the head actions and the message after a change, buttons, links and fields at least 44 px, no word split, text contrast at least 4.5:1; a focused field never behind the dialog's lower bar (`layout.json`) |
| a11y | — | Chrome's accessibility tree, saved for the states at 360 and 1280 px; the assistant read the head, a field error, the clash, the cancel dialog and the locked state: dialogs named after the action and code, labelled fields, the refusal as the description of the busy field, the reason as the description of the disabled button, heading levels 1, 2, 3 (`accessibility-tree.json`) |
| w3c | 41 | Nu Html Checker 26.11.26, local jar, on the rendered documents kept as `rendered-*.html.txt` (identical documents once): no message (`w3c.json`) |

The browser console showed only the failed requests the checks caused on purpose.

Also: `npm run check` passed before each commit; `npm test` 141/141; contract check on a fresh mock 136/136; `docs/api/`, `mock/`, `server/` and the package files are the same as on the A3 branch.

## Compared with the prototype

`screenshots/a4/figma-*.png` are the published prototype (`docs/design/README.md`) at `GS-1024` with `?state=doi-hop-le`, `doi-trung` and `huy`, taken at the same widths as the built screens. Its data and flow differ from the mock's. Followed: the actions in the head and the narrow *Thao tác khác*, the dialog width and full screen below 48rem, the current schedule block, the labelled sections, the refusal block, the lower bar. Different, listed in `FRONTEND.md` §7. At 360 px the prototype's own menu opens mostly off the left edge (`figma-menu-360.png`); the built buttons open under *Thao tác khác*, inside the screen.

## Observed, not changed

- `Modal.jsx` (shared): a second Esc closes a dialog although the first is refused. A4 stops the key itself while saving. The Superadmin's *Tạo Admin* dialog uses the same component without such a guard (not tried there).
- The build now warns that the one script file is over 500 kB (500.9 kB).
- The date and time fields follow the browser's language: Vietnamese Chrome shows *SA* and *CH*.

## Not checked

A screen reader, the Chrome DevTools Accessibility pane by a person, a real phone and its date and time pickers, other browsers, the web form of the W3C checker, CI (nothing is pushed), a booking without make-up or priced per person, milestones on two different days.

## Checks of 2 December 2026: dialog focus and a clash without a free time

Run by the assistant (Claude Code) on `yen/a4-doi-huy-lich` at `76dd8df`, which holds `origin/main` `11bb8be` and the two fixes `d2443ba` (shared `Modal.jsx`) and `76dd8df`. No person has repeated them yet. Same setup as above, with ports of their own (3111–3127 and 4121–4195).

**Correction of the 1 December record.** Its keyboard check counted focus on `<body>` as inside the dialog, so it passed while Tab could leave an open dialog. Yến's hand test found the fault. The check now requires focus on a control inside the dialog.

| File or group | Result | What was checked |
| --- | --- | --- |
| `tab` | 342/342 | The two A4 dialogs and S1's *Tạo Admin* at 360, 768 and 1280 px and 360 px with 200 % text: 40 presses of Tab and of Shift+Tab never leave the dialog, wrap from the last control to the first and back, reach every control; disabled, hidden, inert and `tabindex="-1"` controls added by the check are passed over; Tab after a click on plain text; Esc closes and returns focus; once closed, Tab on the page is untouched; while saving; a submit button locked by the answer (`tab-trails.json`) |
| the same checks on the old `Modal.jsx` | 170 of 342 fail | Shows that the checks catch the fault |
| `flows` | 235/235 | The flows of 1 December again; the new group `no-suggestion` (GS-1024 booked and paid, then GS-1023 to 24/10 08:00 and 13:00: refusal, the new sentence under it, no button, one check request, values and booking kept, another day saves); no sentence when a free time is offered or after an opening-hours refusal |
| `ui` | 151/151 | Forms, double send, mock modes, access and keyboard again, with the stricter keyboard check |
| `layout` | 434/434 | The same states and sizes, 16 and 32 px text |
| `s1` | 114/115 | *Tạo Admin*: focus on the first field, *Đóng*, *Hủy*, Esc, focus back, field errors, duplicate e-mail, 500, one request while saving, keyboard only, Admin gets no access; layout at six sizes. **Fails:** at 360 px with 200 % text the page after creating an account scrolls sideways (484 px in 345), because the success message does not break the long e-mail address. The same result on the build with the old `Modal.jsx`, and the page is the same as on `main`: not changed here |
| `w3c.json` | 56 pages, 24 documents | No message, the *Tạo Admin* states included |

`results-2026-12-02.json` holds every check. `layout.json`, `accessibility-tree.json`, `keyboard.json`, `w3c.json` and the rendered documents were written again by this run; `results.json` stays the run of 1 December.

Also: `npm run check` before each commit; `npm test` 153/153; contract check on a fresh mock 144/144; client build (the script file is 529 kB, over the 500 kB warning); `docs/api/`, `mock/`, `server/` and the package files unchanged by these fixes.

One full run of `ui` before the reported one failed one check, because the slow answer arrived while the check was taking a picture; the check now reads the saving state first, passed three times alone and then in the full run.

Limit of the focus fix: a date or time field counts as one control. Where it is the first or last control of a dialog (in A4 only while saving, when it is read only), Shift+Tab or Tab leaves it in one step instead of going through its parts.

Not run again: the 15-minute payment expiry and the prototype captures (the payment code and the prototype did not change). Not checked: a person, other browsers (Chrome only here), a screen reader, a real phone, CI.

