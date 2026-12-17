# V6 UI fixes — screenshots after the fix (17 December 2026)

The fixes for the errors Vy listed after the V6 walk (`Loi-giao-dien-va-luong-V6.md`, kept outside the repository). Brief `docs/brief/entries/pa4/2026-12-16T23-07-vy-v6-ui-fixes.md`. Taken by Claude Code (Claude Opus 5.5) for Vy; Vy has not checked them yet.

**The pictures are not in the repository.** The 21 PNG files named below were added in `5e8ab0c2` and removed in a later commit at Vy's request; they stay on Vy's machine (and in the history of `5e8ab0c2`). This folder keeps the README, the script `shots.mjs` and its log `shots.txt`. The `07-pager-*` pictures and their row below show the pages of 24 that were later replaced by Xem thêm (30 at a time), so they no longer match the branch.

## How they were taken

- Client: `npm run build` of this branch, served on `http://localhost:4174` with `/api` forwarded to the server below.
- Server: this branch, Node 22 in Docker, on **`ui_fix`, a copy** (`pg_dump`) of the V6 walk database `v6f_ui`, so GS-1024 is in the state the walk left: deposit cancelled once then paid, 70 % paid, 31 previews, 30 chosen and edited, link attached, `Hoàn thành`. `v6f_ui` itself was not changed. Preview files read from the walk's upload folder, read-only.
- Chrome headless through the DevTools protocol, CSS widths 360, 768 and 1280, scrollbars hidden. `shots.txt` is the script's log: the page width next to each picture, and the text it read.
- Two states were set by hand and are not a real flow: `12-cancel` puts the navigation state that the return page leaves after a VNPay answer with code 24 on `pay-1`, the cancelled deposit of the walk; `13-expired` uses a token whose signature was altered, which the server refuses like a token signed with an old `JWT_SECRET`. `07-limit-*` deleted GS-1020's choice **on the copy** before the run.

## Pictures

| # | Error | Picture | What it shows |
| --- | --- | --- | --- |
| 1 | Admin saw no edited count | `01-admin-count-1280` | Tiến độ: `Số ảnh đã chỉnh 30/30 ảnh`; the list (`02-*`) says `Đã chỉnh 30/30` |
| 2 | Thất bại filter | `02-bookings-1280`, `02-filter-failed-now-1280`, `02-filter-ever-failed-1280`, `02-detail-attempts-1280` | the list shows each payment as it stands now, with `1 lần thất bại trước đó`; Thất bại gives 0 bookings; Từng có giao dịch thất bại gives GS-1024; the detail numbers the attempts Lần 1, Lần 2 |
| 3 | Admin accounts | `03-accounts-360`, `-768`, `-1280` | cards up to 1280 px (two columns at 768), e-mail on its own line, status on one line; page width 360/768/1280 |
| 4 | Home scrolls sideways while narrowing | `04-home-after-resize-360` | 1280 → 360 during the gallery slide: widest page 360 px, sideways scroll 0 (it was 648 px and 288 px before the second fix) |
| 5 | Link attached but "Chưa gắn được link" | `05-locked-link-1280` | one sentence: `Booking đã hoàn thành, không thể thay đổi link ảnh.` |
| 6 | Footer hours | `06-footer-1280` | `Thứ Hai–Thứ Sáu: 08:00–20:00`, `Thứ Bảy, Chủ nhật: 07:30–20:00`, from the saved settings |
| 7 | Limit warning after save; many photos | `07-limit-warning-1280`, `07-limit-after-save-1280`, `07-pager-page1-1280`, `07-pager-page2-1280` | the warning on the 11th photo of a 10-photo package, gone after the save succeeded; 31 previews in pages of 24 (no longer current: replaced by Xem thêm) |
| 8 | Chọn ảnh cần chỉnh on a locked choice | `08-booking-detail-1280`, `07-pager-*` | `Xem ảnh đã chọn` on the booking, heading `Ảnh đã chọn` |
| 9 | Package repeats duration and photos | `09-package-1280` | the three highlights only; the price card keeps duration and photos |
| 10 | Superadmin header | `10-superadmin-header-1280`, `03-accounts-*` | capital `T`, the role written once |
| 11 | Chat title cut on a phone | `11-chat-360` | `Gói Tốt nghiệp Premium` in full |
| 12 | VNPay cancel | `12-cancel-1280` | heading `Bạn đã hủy thanh toán`; the slot sentence only while the booking waits for its deposit |
| 13 | Expired session | `13-expired-1280` | `Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.` on `/dang-nhap?next=%2Flich-chup` |

## Not checked here

- A real VNPay cancel (code 24) end to end, and a real old-secret token in the browser: both states were set by hand as described above.
- Real zoom, a real phone, a screen reader, W3C.
- Pages with reviews: the walk database has none.

## Checks on this branch (by Claude Code)

- `npm run check` before every commit. One commit (`1beaba69`, contract only) was made in the same command line as a failing check: the failure was Prettier on `FinalFileCard.jsx`, not yet committed; the committed tree was then checked alone and passed.
- Server: full suite on a clean copy (`git archive` of `ef73113b`, `npm ci`) in Node 22, 1 CPU, 1 GB, empty database: **795/795**, 224 s (793 before, plus the two new tests). An earlier run on a bind-mounted folder was stopped after 35 minutes; in it `S2 … server starts` timed out at 15 s, which the clean run passes.
- Original checker `docs/requires/contract-check.mjs` on a fresh seed of this branch: `bookings-admin.md` 12/12 and `catalogue.md` 4/4, with and without `--strict-values`.
- Client unit tests (`client/test/*.test.mjs`, Node 22): 11/11, including the payment filter and the opening hours.
- `client` build: passes, with the usual chunk-size warning.
- After settling, the face grid and the gallery strip fit their sections at 360, 768 and 1280 px, so the new clips cut nothing.
