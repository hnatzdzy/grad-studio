### 2026-12-07 01:22 — Yến — R9 reminder test review fixes

Tool: OpenAI Codex (GPT-6)

FX vòng 1, luồng C `yen/r9-reminder-mail` (worktree `D:\Temp\gs-yen-r9`, DB `gradstudio_yen_r9_test`, cổng 3103). Ràng buộc chung của lượt trước vẫn áp dụng nguyên văn. Review của Claude Code: `D:\Temp\gs-yen-review-out\vong-1\REVIEW.md`, mục "Luồng C" (C-1 → C-4). Đọc cả mục đó trước khi làm.

Thứ tự commit của lượt này:
1. Brief của lượt.
2. Chép nguyên văn hai file log review, không sửa chữ nào, rồi commit riêng: `D:\Temp\gs-yen-review-out\vong-1\C\brief-2026-12-07T01-15-yen-review-r9-reminder-mail-tests.md` → `docs/brief/entries/pa4/2026-12-07T01-15-yen-review-r9-reminder-mail-tests.md`; `D:\Temp\gs-yen-review-out\vong-1\C\ai-log-2026-12-07T01-15-yen-review-r9-reminder-mail-tests.md` → `docs/ai-log/entries/pa4/2026-12-07T01-15-yen-review-r9-reminder-mail-tests.md`.
3. Sửa `server/test/R9-reminder-mail.test.js` (vẫn chưa commit cho tới bước này):
   - C-1 `R9 leaves a future reminder pending`: sau lần chạy 12:59 (0 thư, `Chưa gửi`), chạy thêm ở `2026-10-23T13:00` và chờ đúng 1 thư cho `linh@gradstudio.test`.
   - C-1 `R9 sends no mail for a cancelled booking with a due reminder`: thêm GS-1023 `Đã đặt lịch` (`setBookingState(db, 'GS-1023', 'Đã đặt lịch', { now })`) cùng nhắc của nó (`scheduleReminders({ db, now }, { code: 'GS-1023' })`). Chờ đúng 1 thư, tới e-mail của An đọc từ bảng `users`, có `GS-1023`, và không thư nào có `GS-1024`.
   - C-2: thêm test `R9 a rescheduled booking whose reminder was sent gets exactly one new reminder (PO 30)`. Chạy lần 1 (1 thư). Dời các `booking_items` của GS-1024 sang 25/10/2026 (cùng giờ) bằng SQL trong test, gọi `scheduleReminders({ db, now }, { code })`. Chạy lần 2 với `APP_NOW` sau giờ nhắc mới, chờ đúng 1 thư mới có `25/10/2026`. Chạy lần 3, chờ không có thư mới.
   - C-3: test đầu thêm `assert.match(text, /24\/10\/2026/)`.
   Không thêm kỳ vọng nào đề hay contract không nói. Chạy `npm test` cả bộ: test R9 đỏ chỉ vì `Missing script: "reminders"`, test cũ xanh. Ghi thời gian file và cả bộ. `npm run check` ở gốc, rồi commit file test.
4. AI-LOG của lượt. Rejected ghi "None" kèm một câu, vì review không bác kỳ vọng nào. Went wrong ghi các ca thiếu mà review của Claude Code bắt được (C-1, C-2, C-3) và đã thêm thế nào. Thêm dòng `- **Update (2026-12-07):** …` vào entry `2026-12-07T00-42-yen-r9-reminder-mail-tests.md`, nói test nào đã bổ sung trước khi commit.

Ghi chú C-4 để dành cho lượt viết code: chỉ gửi lại nhắc `Gửi lỗi` của booking còn `Đã đặt lịch` và có mốc bằng mốc sớm nhất hiện tại; bỏ `auth` khi `SMTP_USER` rỗng; không bắt buộc TLS. Lượt này không viết code, không thêm gói. Lỗi V-2 (`dropUnsent` không thay nhắc `Gửi lỗi`) là của Vy: không sửa. Chưa push. Cuối lượt gửi: SHA từng commit, bảng tự kiểm, tên test, kết quả đỏ thật, thời gian.
