### 2026-12-09 20:12 — Yến — Bookings admin review round nine corrections

Tool: OpenAI Codex (gpt-6.1-sol)

Claude Code đã review luồng A ở vòng . Đọc phần luồng A trong `D:\Temp\gs-yen-review-out\vong-9\REVIEW-A.md`, nhất là mục "Yêu cầu sửa cho Codex". Kiểm SHA review ghi trong đó đúng với đầu nhánh hiện tại; khác thì nói mình biết trước.



Với từng phát hiện, tự chạy lại để thấy nó thật, rồi chọn: đồng ý thì sửa; không đồng ý thì không sửa, ghi lý do kèm bằng chứng (lệnh, kết quả, dòng contract hoặc đề). Ý nào đòi đổi contract, seed, hàm dùng chung hay helper thì dừng và báo mình, không tự làm.



Thứ tự commit:

1. Brief của lượt này.
2. Commit nguyên văn hai file log của review trong `D:\Temp\gs-yen-review-out\vong-9\A\` vào `docs/brief/entries/pa4/` và `docs/ai-log/entries/pa4/` (bỏ tiền tố `brief-` và `ai-log-` trong tên file).
3. Phần sửa:
   - nếu test **chưa commit**: sửa trong file test, chạy lại thấy đỏ đúng lý do, rồi commit test, trước mọi code;
   - nếu test **đã commit**: không sửa test cũ; lỗi hành vi thì thêm test hồi quy mới, commit thấy đỏ, rồi commit code sửa;
   - ý nào cần sửa test đã commit thì dừng và báo mình.

Cuối lượt viết AI-LOG: Went wrong ghi từng ý review đã nhận ("caught by Claude Code review, vòng , ý \<mã>") và đã sửa thế nào; Rejected ghi ý không nhận và lý do. Ý review chỉ ra chỗ sai của một AI-LOG trước thì thêm dòng Update vào entry đó. Chạy lại toàn bộ tự kiểm và gửi mình bảng: từng ý, đồng ý hay không, commit sửa, kết quả kiểm lại. Chưa push.

Mình đã duyệt câu contract về `extras` và câu thứ tự lỗi (A-2) trong REVIEW-A.md: làm một commit contract gồm cả gỡ khối lặp (A-1) kèm dòng `## Changes`, trước mọi commit sửa khác. Làm các mục 1–6 của "Yêu cầu sửa cho Codex"; mục 7 (A-3) chờ hash `costume-extras.js` của Hằng, chưa làm.  
