# V6 final UI walk G1–G11 — where and how (16 December 2026)

Historical instructions for Vy on `2bb28171`. The addresses and database below identify the original run. For a new walk use an isolated environment and a new seed. See [the results](README.md) for what Codex and Vy actually checked.

## Check you are on this run

| | This run (use it) | Not this run |
| --- | --- | --- |
| Address | **http://localhost:4173** | http://localhost:5173 (demo) |
| Code | `main` **`2bb28171`** (merge of #98) | other worktrees, the old V6 tree `9446da8b` |
| `client/dist/` | built offline from `2bb28171` on 16 December | other builds |
| Database | **`v6f_ui`** in container `gs-v6f-pg`, seeded once at 22:33:50 on 16 December, never seeded again | `v6_ui` (old V6), the demo database |
| Server | container `gs-v6f-api` (1 CPU, 1 GB); outside access only to `sb-openapi.zalopay.vn` | — |
| Mail | Mailpit **http://localhost:64582** | — |

Open a **new private window**, so no token from 5173 or from the old V6 run is reused.

Accounts: `<name>@gradstudio.test`, password `demo1234` — `linh`, `customer2`, `an`, `thao` (Admin), `tuan`, `mai`, `staff3` (staff), `superadmin`.

## Steps

| Step | Who | Do | Expect |
| --- | --- | --- | --- |
| G1 | visitor | Home and catalogue without signing in | services, packages and prices, extras, samples, reviews |
| G2 | all roles | Sign in as `linh`, `thao`, `tuan`, `superadmin`; sign out each time | the home of each role; sign-out works |
| G3 | Linh | Chat, or send a booking request (shoot type, date, time, make-up) | the message appears in the conversation |
| G4 | Thảo | Conversation list; open one and reply | statuses Chưa trả lời / Đang tư vấn / Đã chốt lịch / Hoàn thành |
| G5 | Thảo | Clash check 24/10 09:00 for Mai, Tuấn, Phòng B; propose a time in chat | "Mai bận 08:00–12:00" in words and a free time |
| G6 | Linh, then Thảo | Before Linh agrees, look at Tạo booking; Linh agrees; Thảo creates the booking | button disabled with a reason; then a booking in `Chờ cọc 30%` |
| G7 | Linh | GS-1024: check 1.800.000 / 540.000 / 1.260.000. First cancel once on the VNPay page. Then pay the **deposit** in the sandbox: VNPay, bank NCB, card `9704198526191432198`, `NGUYEN VAN A`, `07/15`, OTP `123456` | after cancel still `Chờ cọc 30%` with a message; after payment `Đã đặt lịch`; reminders listed with their e-mail status |
| — | Vy → assistant | **Tell the assistant the deposit is paid.** It runs `npm run reminders` (mail in Mailpit) | — |
| G8 | Tuấn | Move the GS-1024 shoot job to `Đang làm`. Upload 31 JPEG previews to GS-1024 to test the limit of 30. | the job and the photos are saved |
| S4 | Vy → assistant | **Tell the assistant the GS-1024 photos are uploaded.** It sends the S4 requests on the new GS-1024 photo id (Linh and Tuấn allowed; customer2, staff3, Thảo, Superadmin and anonymous callers refused) | — |
| G8 (end), before G9 | Tuấn | **Finish the shoot** of GS-1024 in his jobs | The shoot job is done. Linh must also save a nonempty choice before paying 70% |
| G9 | Linh | In the GS-1024 gallery select 30, check that a 31st is refused, save the choice, then pay the **remaining 70%**, in the VNPay sandbox | `Đã thanh toán` for the remainder |
| Before G10 | Tuấn | **Mark the chosen photos done** (30 for GS-1024) and **report the editing complete** with the handoff link | The editing job is done. With both payments confirmed, Thảo can now attach the final link |
| G10 | Thảo | Bookings with payment status; add the final link to GS-1024; move GS-1023 to a clashing time | the clash refused with its reason |
| G9 (end) | Linh | Press Nhận ảnh | GS-1024 `Hoàn thành` |
| G11 | superadmin | Admin accounts (list, create); opening hours and reminder lead | saved |
| 4 (browser), last | Linh | Sign in as Linh and stay on http://localhost:4173/lich-chup. **Tell the assistant**, who changes `JWT_SECRET` and restarts the server without seeding. Then reload the page and click to another page | the old token is refused: the sign-in page with a message; signing in again brings Linh back and her bookings load |

When the walk ends, tell the assistant: it restarts the server without seeding and reads `v6f_ui` (sign-ins, payments with their gateway reference and amount, photos, choice, booking statuses, reminders).

## Vy's results

Not filled in. The walk of 16 December was run by Codex for Vy in a headless browser; Vy looked through its screenshots and walked parts again by hand. Results in [README.md](README.md). The two staff steps before G9 and G10 were added on 17 December after that walk found them missing.

| Step | Passed / failed (what you saw) / not walked |
| --- | --- |
| G1 | |
| G2 | |
| G3 | |
| G4 | |
| G5 | |
| G6 | |
| G7 (deposit) | |
| G8 | |
| G9 (remainder, Nhận ảnh) | |
| G10 | |
| G11 | |
| 4 (browser) | |
