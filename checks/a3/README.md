# A3 booking detail: checks of 1 December 2026

Run by the assistant (Claude Code) on `yen/a3-chi-tiet-booking` at `d281007`, which holds the A3 screen and sits on `yen/a2-danh-sach-booking` `129c355` (that branch contains `origin/main` `76567c1`, with PR #18). No person has repeated the checks yet.

## Setup

- `npm run build`, then `npx vite preview` on port 4190 with a temporary configuration that forwards `/api` and `/catalogue/` to a mock on port 3101, so no other session's servers were touched. `client/vite.config.js` is unchanged.
- Headless Google Chrome 158 with real scroll bars. Browser font size 16 px and 32 px (200 %), set as the browser's default font size, at 360, 768 and 1280 px.
- Signed in as Thảo unless a row says otherwise. Linh's account made the deposit attempts. Demo accounts: `FRONTEND.md` §3.
- Every request outside `localhost` was blocked during the run; none was attempted.

## Results

`results.json`: 1,217 checks, all pass, on one run of the whole script.

| Group | Count | What was checked |
| --- | --- | --- |
| data | 459 | GS-1020 to GS-1023 at all three widths, every value against `GET /api/admin/bookings/{code}`: title, status, customer, package, photo limit, extras, price, each milestone's time, day, people and room, job and photo states, both amounts, every payment attempt in order with its times, the *not held* note, the reasons the link is locked, no technical ID on screen |
| requests, routes | 74 | One `GET` per load, reload and **Thử lại**; direct open and reload; signed out, then sign-in returns to the booking; own sign-out goes to `/dang-nhap` without `next` and the next sign-in opens the role home (shared behaviour); after signing out, opening the route again and signing in returns to it |
| missing | 36 | `GS-9999`, `GS-1024` before creation (404) and `abc` (400): *Không tìm thấy booking*, the matching message, a way back, one request |
| gs1024 | 160 | Not found, created on A1, opened from its A2 row; then no payment, failed deposit, retry pending, deposit paid and the booking `Đã đặt lịch` |
| navigation | 23 | Click and Enter on an A2 row, breadcrumb, browser back and forward, *Mở hội thoại* opens that booking's thread |
| link-invalid | 30 | Empty, spaces, not a URL, `http:`, no host, `https:` without `//`, longer than 2,048: one message at the field, tied by `aria-describedby`, value and focus kept, nothing sent |
| link-api | 16 | Real answers of the mock: 400 (only the request body was altered on the way) shown at the field; 500; request aborted; 409 after the booking was cancelled behind the screen, which re-reads the booking and locks the form. The typed value stays in all four. The API also refuses GS-1020, GS-1021 and GS-1023 |
| double-submit, link-success | 53 | One `PUT` for repeated clicks, Enter and `requestSubmit()` during a slow save; focus stays; trimmed value saved; status stays `Đã đặt lịch`; saved link after reload; replacing it |
| modes | 44 | `normal`, `slow`, `error`, `empty` through `?mode=` on the booking request at 360, 768 and 1280 px and 360 px at 200 %; **Thử lại** double-clicked sends one request and does not reload the page; `MOCK_MODE=slow`, `error`, `empty` at start-up |
| roles | 17 | Linh, Mai, Tuấn and the superadmin get the no-access screen and no booking request, also after signing in with `next` |
| layout, targets | 228 | Six sizes by seven states: no sideways scroll, nothing outside its card, no word split (the saved link itself may wrap), two columns only at 1280 px and 16 px, links, buttons and fields of the screen at least 44 px (`layout.json`) |
| keyboard | 9 | Tab order *Booking*, *Mở hội thoại*, the field, the button; visible focus; Space saves (`keyboard.json`) |
| a11y-tree | 54 | Chrome's accessibility tree: `banner`, `main`, `contentinfo`, the *Đường dẫn* navigation, one level-1 heading and no skipped level, the labelled field with its error as description, the disabled button with the reasons (`accessibility-tree.json`) |
| w3c | 14 | Nu Html Checker 26.11.26, local jar, on the rendered documents kept here as `rendered-*.html.txt`: no message (`w3c.json`) |

The browser console showed only the failed requests the checks caused on purpose (400, 404, 409, 500 and one aborted request).

Also: `npm run check` passed; `npm test` 141/141; contract check on a fresh mock 136/136; `docs/api/`, `mock/`, `server/` and the package files are the same as on the A2 branch.

`a2-regression.json`: two helpers moved from the A2 page into `bookingFormat.js`. The list rendered by this branch and by `129c355` has the same markup and the same pixels at 360, 768 and 1280 px.

## Compared with the prototype

`screenshots/a3/figma-*.png` are the published prototype (`docs/design/README.md`), taken beside the built screens. Its bookings differ from the mock's, so the final link was compared with its `GS-1016?state=gan-link`. Followed: the order of the cards, the two columns from 80rem, the mobile order with payments first, headings, labels, the locked field and button. Different, listed in `FRONTEND.md` §7: parts without a field or endpoint are absent, *Đổi lịch* and *Hủy lịch* wait for A4, progress is a list of server states, loading, error and empty use the shared team views, and badges, shadows and the money format follow A2.

## Observed, shared code, not changed

- Signing out by hand drops the route (`RequireRole.jsx`).
- With `MOCK_MODE=error` the first screen is the shared sign-in check, which also has **Thử lại**.
- Below 80rem the header keeps its navigation inside the closed menu.

## Not checked

A screen reader, the Chrome DevTools Accessibility pane by a person, a real phone, other browsers, the web form of the W3C checker, a booking in `Hoàn thành`, a booking without make-up, a per-person class booking.
