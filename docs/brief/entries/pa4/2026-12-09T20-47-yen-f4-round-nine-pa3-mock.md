### 2026-12-09 20:47 — Yến — F4 round-nine PA#3 mock correction

Tool: OpenAI Codex (GPT-6, as identified by the session instructions; exact runtime model ID unavailable)

Claude Code đã review luồng B ở vòng . Đọc phần luồng B trong D:\Temp\gs-yen-review-out\vong-9\REVIEW-B.md, nhất là mục "Yêu cầu sửa cho Codex". Kiểm SHA review ghi trong đó đúng với đầu nhánh hiện tại; khác thì nói mình biết trước.\
\
Với từng phát hiện, tự chạy lại để thấy nó thật, rồi chọn: đồng ý thì sửa; không đồng ý thì không sửa, ghi lý do kèm bằng chứng (lệnh, kết quả, dòng contract hoặc đề). Ý nào đòi đổi contract, seed, hàm dùng chung hay helper thì dừng và báo mình, không tự làm.\
\
Thứ tự commit:\
\
Brief của lượt này.\
Commit nguyên văn hai file log của review trong D:\Temp\gs-yen-review-out\vong-9\B\ vào docs/brief/entries/pa4/ và docs/ai-log/entries/pa4/ (bỏ tiền tố brief- và ai-log- trong tên file).\
Phần sửa:\
nếu test chưa commit: sửa trong file test, chạy lại thấy đỏ đúng lý do, rồi commit test, trước mọi code;\
nếu test đã commit: không sửa test cũ; lỗi hành vi thì thêm test hồi quy mới, commit thấy đỏ, rồi commit code sửa;\
ý nào cần sửa test đã commit thì dừng và báo mình.\
Cuối lượt viết AI-LOG: Went wrong ghi từng ý review đã nhận ("caught by Claude Code review, vòng , ý <mã>") và đã sửa thế nào; Rejected ghi ý không nhận và lý do. Ý review chỉ ra chỗ sai của một AI-LOG trước thì thêm dòng Update vào entry đó. Chạy lại toàn bộ tự kiểm và gửi mình bảng: từng ý, đồng ý hay không, commit sửa, kết quả kiểm lại. Chưa push.
Mình chọn cách (c) cho B-1 (Hằng đồng ý 9/12: mock giữ đúng contract PA#3 đóng băng, không thêm trường PO 36, không sửa test mock/test/conversations-customer.test.mjs:213). Mình duyệt thay test đã commit `d881c9f` (xóa mock/test/conversations-admin-po36.test.mjs trong commit riêng, nói lý do). Làm mục 1 cách (c) và mục 2 của "Yêu cầu sửa cho Codex"; dòng "Chỉ gửi sau khi Yến chốt B-1 và #78 đã merge" ở đầu mục đó nay bỏ qua.

\#78 chưa merge: commit trên nhánh local bình thường, nhưng **không push**, không merge `main`, không mở PR. Push lúc này sẽ đưa commit chưa review vào #78 đã được approve ở `97b54a5`. Việc merge `main` và push để lượt P-B, khi #78 đã merge.

Ghi trong AI-LOG: kiểm runner trên nhánh vẫn là runner cũ (157/162 với 5 FAIL `conversations-admin.md`), đúng như REVIEW-B dự đoán; mục 3 (B-3) để lượt P-B. Gửi mình bảng tự kiểm và đầu nhánh mới.
