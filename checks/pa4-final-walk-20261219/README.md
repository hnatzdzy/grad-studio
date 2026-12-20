# Final walk — G1–G11 by hand on `main` `708b6760` (19 December 2026)

Task: "V6 — Chạy thử như người chấm" of `docs/team/SUA-PA4-DOT-1.md`, run again on the final `main` (merge of #109). Brief `docs/brief/entries/pa4/2026-12-19T16-07-vy-pa4-final-walk.md`. Earlier runs stay as they were: [V6 on `2bb28171`](../pa4-v6-final-20261216/README.md), [#108 replay](../pa4-v6-pr108-20261217/README.md).

**Who did what.**

- **Vy** walked G1–G11 by hand in a browser at `http://localhost:4173` with the demo accounts.
- **Claude Code** (Claude Opus 5.5) did the rest for Vy:
  - set up and removed the environment;
  - read the database after the walk (read-only `SELECT`);
  - ran `npm run reminders`;
  - restarted the server and changed `JWT_SECRET`.

No code, test, contract or seed was changed for this walk.

## Environment

- **Code.** `main` `708b6760`, copied with `git archive` into a Docker volume. Install: `npm ci --ignore-scripts` (server), while the network was still open. `client/dist` was built from the same commit.
- **Containers.**
  - API: `node:22-slim` with `--cpus=1 --memory=1g --memory-swap=1g --pids-limit=256`.
  - Database: `postgres:17`.
  - Mail: Mailpit.
  - All three are on a Docker network created with `--internal`.
  - The API runs with `npm start`.
- **Network bridge (`gw.mjs`).**
  - The server can reach only `sb-openapi.zalopay.vn:443`.
  - Port 3001 (API) and Mailpit (port 64582) are open to this machine only.
  - `static.mjs` serves `client/dist` on `127.0.0.1:4173` and forwards `/api` to 3001.
- **`server/.env`.** Built from `.env.example`, then `PORT=3001`, `DATABASE_URL`, a random `JWT_SECRET`, SMTP pointing to Mailpit, and the gateway variables of `marking.env`. `marking.env` lives outside every repository. `APP_NOW=2026-10-23T14:00` comes from `.env.example`. No value is in this folder.
- **Database.** One new database, seeded once at 16:09:20 and never seeded again.
- **Scripts.** The ones that ran are in [`scripts/`](scripts/). They contain local paths and fixed resource names, and `env.sh` drops the named database, so do not run them against a shared environment.

## Results

| Step | What Vy did | Result | Evidence |
| --- | --- | --- | --- |
| G1 | Home and catalogue, signed out | Vy: passed | Nothing is stored |
| G2 | Signed in and out as each role | Vy: passed | Nothing is stored |
| G3 | Linh sent a booking request (Kỷ yếu lớp, 24/12/2026 09:45, 30 people, make-up and gown) in her open conversation | Passed | `conv-linh-pending`, message 30 `bookingRequest`. The pending offer of the seed was invalidated by the new request (PO 36) |
| G4 | Thảo opened the list and answered | Passed | List statuses `Chưa trả lời` / `Đang tư vấn` / `Đã chốt lịch` / `Hoàn thành` seen by Vy |
| G5 | Clash check and an offer in chat | Vy: passed. The words of the clash are not stored | Offer `prop-1`: "Trang điểm 08:45–09:45, Chụp ảnh 09:45–13:45 ngày 24/12/2026" |
| G6 | `Tạo booking` disabled before agreement; Linh agreed; Thảo created the booking | Passed | `prop-1` `accepted`; **GS-1025** created by `u-thao`: 10 500 000 / 3 150 000 / 7 350 000 đ, `Chờ cọc 30%` then `Đã đặt lịch` |
| G7 | Deposit on GS-1025 and on GS-1024, VNPay sandbox, NCB test card | Passed | `pay-1` GS-1025 3 150 000 đ and `pay-5` GS-1024 540 000 đ, both `Đã thanh toán`; both bookings `Đã đặt lịch` |
| G7, reminder | Claude Code ran `npm run reminders` after the GS-1024 deposit | Passed | `{"sent":1,"failed":0}`; `rem-4` "Trang điểm 13:00 ngày 24/10/2026" `Đã gửi`; Mailpit: one mail "Nhắc lịch booking GS-1024". Vy saw the reminder in Linh's account |
| G8 | Tuấn uploaded previews | Passed | GS-1025: 17 previews, shoot job `Hoàn thành`. GS-1024: 31 previews |
| G9, limit | Linh chose photos in the GS-1024 gallery | Passed | 30 saved for GS-1024; the screen showed `30/30`. Vy reported that the 31st was refused; a refusal is not stored |
| G9, cancel and 70% | Remaining payment of GS-1025 | Passed | `pay-2` VNPay cancelled → `Thất bại`. `pay-3` ZaloPay sandbox, cancelled on the gateway page, stayed `Chờ thanh toán` until its deadline 19:17, then `Thất bại`. `pay-4` VNPay 7 350 000 đ `Đã thanh toán` |
| Before G10 | Tuấn marked the chosen photos done and reported the editing with a handoff link | Passed | GS-1025: edit job `Hoàn thành`, report and handoff stored |
| G10 | Thảo attached the final link; moved GS-1023 to a clashing time | Passed | GS-1025 has a final link. Vy reported that the clashing move was refused; a refusal is not stored |
| G9, end | Linh pressed Nhận ảnh | Passed | GS-1025 `Hoàn thành`; its conversation `Hoàn thành` |
| G11 | Superadmin created an admin account and saved opening hours and the reminder window | Passed | `u-1` `admin` `active`; settings saved by `u-superadmin` (window 07:00–21:00) |

The full database read is in [`db-after-walk.txt`](db-after-walk.txt). It copies no link, password, token or gateway reference.

GS-1024 stays at `Đã đặt lịch`, and its state changed at two moments:

- **At 21:44,** when Claude Code read the database after Linh saved 30 photos, its shoot job was `Đang làm`. The screen said "Studio chưa cập nhật buổi chụp đã xong", and the 70% could not be paid yet.
- **In the final read** ([`db-after-walk.txt`](db-after-walk.txt), taken after the restart checks), the shoot job is `Hoàn thành`. A 70% attempt, `pay-6`, was created through VNPay at 21:45 (1 260 000 đ) and is still `Chờ thanh toán`: it was neither paid nor cancelled.

The full end of the flow was walked on GS-1025. (Corrected on 20 December 2026 after Hằng's review of #110; the first version described only the 21:44 state.)

## Restart and secret change (step 4)

| Check | Result |
| --- | --- |
| Restart without seed | **PASS.** Counts were the same before and after: 13 users, 32 messages, 7 bookings, 13 payments, 67 previews, 41 chosen photos, 5 reminders; GS-1024 `Đã đặt lịch`, GS-1025 `Hoàn thành`. The server log has no seed line. Vy confirmed the bookings in Linh's account after the restart ([`restart-jwt.txt`](restart-jwt.txt)) |
| New `JWT_SECRET`, restart without seed (21:48:57) | **PASS.** Vy, signed in as Linh on `/lich-chup` with the old session, reloaded and clicked to another page. The sign-in page showed: "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại." |

## What the database check caught during the walk

Vy first reported the walk finished. Claude Code then read the database and found steps with no trace:

- **Walk not on this environment yet.** At 16:12, about three minutes after the environment was ready, the database was identical to a fresh seed (203 rows, 0 differences). Vy then walked on this environment.
- **Final link, Nhận ảnh and settings.** Later, GS-1025 had no final link and was not `Hoàn thành`, and the settings were still those of the seed. Vy did these steps again, and the read above shows them.
- **Limit of 30 and the reminder mail.** GS-1025's package allows 60 photos and only 17 were uploaded, so the limit of 30 could not be reached. Its reminder is due on 23/12, after `APP_NOW`, so it had sent no mail. Vy therefore paid GS-1024's deposit, uploaded 31 previews and chose 30, and Claude Code ran the reminders.

## Not checked here

- Download from the final link.
- The S4 requests on a GS-1024 photo id, which were checked in V6 and #108.
- A real phone, zoom, a screen reader and W3C.
- The ZaloPay sandbox in the browser: only cancelled and expired; no ZaloPay payment was completed in this walk.
