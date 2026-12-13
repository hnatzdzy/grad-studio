### 2026-12-12 12:21 — Vy — Customer header review follow-up

Tool: Codex, GPT-6.3 Astra.

Request:

```text
Tiếp tục nhánh vy/customer-header-notifications, PR #93.
Đọc review mới nhất của Hằng trước khi sửa.

1. Sửa CustomerNotificationsBoundary để tránh dựng lại
toàn bộ PublicLayout khi xác thực phiên đăng nhập.
Giữ trạng thái thông báo riêng từng khách.
Trang K1–K3 tải lại chỉ gửi một request cho mỗi dữ liệu.

2. Sửa hành vi Escape và focus của menu avatar, chuông.
Khi focus đã ra ngoài menu thì đóng menu và giữ vị trí
focus hiện tại. Kiểm tra cả bàn phím và điện thoại.

Giữ nguyên API, PostgreSQL và giao diện đã duyệt.
Thêm regression tái hiện đúng hai lỗi, commit đỏ trước code.

Đọc AGENTS.md, ghi brief trước, AI-LOG sau.
Chạy check, test liên quan, build, kiểm 360/768/1280.
Kiểm cả F9 để tránh ảnh hưởng header khi chọn ảnh.

Commit/push vào #93, comment kết quả và nhờ Hằng
review lại. Không tự merge, không sửa checker hoặc CI.
```
