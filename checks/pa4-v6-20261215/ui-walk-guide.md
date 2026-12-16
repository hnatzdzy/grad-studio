# V6 UI walk G1–G11 — where and how (16 December 2026)

For Vy, by hand. Results go in the table at the end; the assistant then reads `v6_ui` to verify what the walk created. A step not walked stays *not checked*.

## Check you are on the V6 run, not the demo

| | V6 run (use this) | Demo (do not use for V6) |
| --- | --- | --- |
| Address | **http://localhost:4173** | http://localhost:5173 |
| Code | integration tree `9446da8b` = `7376cd7d` (#100) + `18a1feac` (#101) + `d027ba28` (#96) | other worktrees |
| `client/dist/` | built on 15 December from that tree, offline | other builds |
| Database | **`v6_ui`** in container `gs-v6-pg` (seeded once at 22:35 on 15 December, never seeded again) | `preview_959698_…` |
| Server | container `gs-v6-api` (1 CPU, 1 GB), outside access only to `sb-openapi.zalopay.vn` | — |
| Mail | Mailpit **http://localhost:64581** | — |

Open a **new private window** so no earlier token or tab of 5173 is reused. The browser half of step 4 (a token refused after a new `JWT_SECRET`) is the last row below, because it needs a token the browser already holds.

Accounts: `<name>@gradstudio.test`, password `demo1234` — `linh`, `customer2`, `an`, `thao` (Admin), `tuan`, `mai`, `staff3` (staff), `superadmin`.

## Steps

| Step | Who | Do | Expect |
| --- | --- | --- | --- |
| G1 | visitor | Home and catalogue without signing in | services, packages and prices, extras, samples, reviews |
| G2 | all roles | Sign in as `linh`, `thao`, `tuan`, `superadmin`; sign out each time | the home of each role; sign-out works |
| G3 | Linh | Chat, or send a booking request (shoot type, date, time, make-up) | the message appears in the conversation |
| G4 | Thảo | Conversation list; open one and reply | statuses Chưa trả lời / Đang tư vấn / Đã chốt lịch / Hoàn thành |
| G5 | Thảo | Clash check 24/10 09:00 for Mai, Tuấn, Phòng B; propose a time in chat | "Mai bận 08:00–12:00" in words and a free time |
| G6 | Linh, then Thảo | Before Linh agrees, try Tạo booking; Linh agrees; Thảo creates the booking | button disabled with a reason; then a booking in `Chờ cọc 30%` |
| G7 | Linh | GS-1024: check 1.800.000 / 540.000 / 1.260.000. First cancel on the VNPay page; then pay: VNPay, bank NCB, card `9704198526191432198`, `NGUYEN VAN A`, `07/15`, OTP `123456` (ZaloPay may be used instead with the sandbox app) | after cancel still `Chờ cọc 30%` with a message; after payment `Đã đặt lịch`; reminders listed with their e-mail status |
| G8 | Tuấn | His jobs; update a job; add preview photos to GS-1024 | the job and the photos are saved |
| G9 | Linh | GS-1024 gallery: choose photos (at most 30); pay the remaining 70 % the same way | `Đã thanh toán` for the remainder |
| G10 | Thảo | Bookings with payment status; add the final link to GS-1024; move GS-1023 to a clashing time | the clash refused with its reason |
| G9 (end) | Linh | Press Nhận ảnh | GS-1024 `Hoàn thành` |
| G11 | superadmin | Admin accounts (list, create); opening hours and reminder lead | saved |
| 4 (browser), last | Linh | Sign in as Linh and stay on http://localhost:4173/lich-chup. Tell the assistant, who changes `JWT_SECRET` and restarts the server without seeding. Then reload the page and click to another page | the old token is refused: the sign-in page with a message; signing in again brings Linh back and her bookings load |

Tell the assistant when G7 is paid (it runs `npm run reminders` so the mail shows in Mailpit) and when the walk ends (it then restarts the server without seeding and reads `v6_ui`).

## Vy's results

| Step | Passed / failed (what you saw) / not walked |
| --- | --- |
| G1 | |
| G2 | |
| G3 | |
| G4 | |
| G5 | |
| G6 | |
| G7 | |
| G8 | |
| G9 | |
| G10 | |
| G11 | |
| 4 (browser) | |
