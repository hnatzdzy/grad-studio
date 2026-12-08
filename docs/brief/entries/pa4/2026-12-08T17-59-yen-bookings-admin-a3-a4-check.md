### 2026-12-08 17:59 — Yến — Bookings admin A2–A4 screen check and rule table

Tool: Claude Code, Claude Opus 5.5. The standing constraint block of the first test brief (`2026-12-07T00-38-yen-bookings-admin-tests.md`) still applies.

```text
Code F10 (đổi giờ, hủy, link file cuối) đã có trong `dfe85f3` cùng phần tạo booking; lượt này không viết lại, chỉ làm phần A3 còn thiếu. Nếu thấy code chưa đúng contract thì sửa trong commit code riêng, không sửa test.

1. Ghi brief của lượt trước, như mọi lượt.
2. Thử màn A2, A3, A4 bằng Thảo: server trên 3001 nếu 3001 trống (seed mới), `npm run dev` ở `client/`, mở thẳng route và tải lại.
   - đổi giờ GS-1023 sang giờ Mai bận: thấy lý do trùng, lịch cũ còn nguyên;
   - đổi sang giờ trống: thành công, danh sách và chi tiết cùng hiện giờ mới sau khi tải lại;
   - hủy một booking: mở hộp thoại, đóng lại thì không có gì đổi; mở lại và xác nhận thì booking `Đã hủy`;
   - GS-1021 còn khoản cọc đang chờ: đổi giờ và hủy đều bị chặn, thấy giờ hết hạn 14:10 ngày 23/10/2026;
   - gắn link file cuối cho GS-1022 (đủ điều kiện) thành công, thay link được; một booking chưa đủ điều kiện thì form nêu điều kiện còn thiếu.
   Ghi từng bước thấy gì. Bước nào không bấm được thì ghi lý do và gửi đúng request mà màn gửi qua proxy Vite (5173).
3. Điền dòng R2 và R7 trong bảng "Rules R1–R9" của `BACKEND.md`: nơi ép luật (file và hàm), tên test, một yêu cầu minh họa dạng http như ví dụ contract. Commit riêng.
4. Chạy lại `npm test` và `contract-check --only bookings-admin.md` (cả `--strict-values`) trên server mới seed, `npm run seed` hai lần cho cùng kết quả.
5. AI-LOG của lượt, tự kiểm. Tắt mọi server đã mở. Chưa push.
PO 36 và bước Contract check đỏ trên CI của PR #77 vẫn ngoài phạm vi lượt này.
```
