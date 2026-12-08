### 2026-12-05 23:31 — Vy — F7 customer bookings, real payments and account reminders

Tool: Codex (GPT-6).

The task uses the standing brief in `docs/brief/entries/pa4/2026-12-04T15-31-vy-server-standing-brief.md` and `docs/team/KE-HOACH.md` §10. This file records the user's request before implementation; the AI-LOG entry will record actual results afterwards.

User request (verbatim):

````text
việc làm tạo nhánh Nhánh vy/f7-real-payments. Làm API booking khách, thanh toán VNPay\
sandbox và nhắc lịch trong tài khoản theo contract hiện có.\
\
Contract thay đổi thì commit trước; viết test đỏ R3/R4/R8 rồi triển khai.\
Dùng hàm chung; xác minh chữ ký và số tiền; kiểm lại tài nguyên khi cọc;\
xử lý thất bại, hết hạn, kết quả lặp và điều kiện trả 70%.\
Nối client F7 hiện có với API thật. Không làm email R9 của Yến.\
\
Đạt: GS-1024 đúng tiền/trạng thái; không nhân đôi việc/nhắc;\
đúng quyền sở hữu; test, contract và luồng sandbox thật chạy đạt.


```text
Đọc AGENTS.md, KE-HOACH §10 và brief chuẩn của milestone.
Worktree riêng từ main mới nhất; không sửa phần đồng đội.
Không sửa test/contract/seed để làm kiểm tra qua; không tự thêm dependency.
Chạy check, test, contract liên quan; sửa client thì build và kiểm giao diện.
Có thay đổi cần commit mới ghi brief/AI-LOG bằng file entry riêng.
Chỉ review/giải thích thì không ghi log.
Làm hết task và kiểm tra rồi mới mở MỘT PR; không tự merge.
Báo đúng phần đã kiểm/chưa kiểm, không bịa kết quả.
```
````

Follow-up from the user (verbatim):

> từ nhớ là mỗi lần làm là ghi vào brief xong thực hiện r ai-log á nha
