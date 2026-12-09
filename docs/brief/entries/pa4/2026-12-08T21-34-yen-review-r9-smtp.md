### 2026-12-08 21:34 — Yến — Review of R9 SMTP implementation

Tool: Claude Code, Claude Opus 5.5. Round-three review prompt for lane C of WG-44 (R9 reminder e-mail) after Codex's SMTP implementation. The standing constraint block of round one applied unchanged; the prompt is copied below.

```text
Review vòng 3, Jira WG-44. Codex đã code xong luồng C `yen/r9-reminder-mail` (worktree `D:\Temp\gs-yen-r9`): gói `nodemailer` (commit riêng, chờ Vy hoặc Hằng duyệt trong PR), `server/src/services/reminder-mail.js`, lệnh `npm run reminders`, dòng R9 và phần nhắc lịch trong `BACKEND.md`. Test R9 đã commit sau review vòng 1. Mình cần biết luồng này đủ để mở PR chưa, và nếu máy chấm chạy R9 với Mailpit thì có qua không.
Ghi SHA đầu nhánh, checkout detached trong worktree review và kiểm:

1. Lịch sử và phạm vi: thứ tự brief → log review vòng 1 → test → commit thêm gói → code → `BACKEND.md`; commit thêm gói chỉ đổi `server/package.json` và `server/package-lock.json`; không commit code nào sửa test; không sửa hàm dùng chung (`reminder-schedule.js`, `config.js`): nếu cần trường SMTP mới trong `config` thì phải là ghi chú nhờ Vy, không phải sửa trực tiếp. Checkout commit test, thấy R9 đỏ; đầu nhánh, xanh.
2. Gói: `npm ci --ignore-scripts` chạy sạch; xem `package-lock.json` gói `nodemailer` và mọi gói nó kéo theo không có `hasInstallScript`; phiên bản và giấy phép; gói có cần mạng lúc cài hay lúc chạy test không.
3. Test: `npm test` toàn bộ trên `gradstudio_yen_cr_test`, ghi số test và thời gian file R9; chạy được khi không có Mailpit (như CI).
4. Chạy thật như máy chấm: `npm run seed` trên `gradstudio_yen_cr`, `server/.env` có `APP_NOW=2026-10-23T14:00` (theo `.env.example`), SMTP trỏ Mailpit `localhost:1025`, `MAIL_FROM` có giá trị. Xóa hộp thư Mailpit (qua API `DELETE http://localhost:8025/api/v1/messages`, không xóa container), chạy `npm run reminders`, đọc thư qua API Mailpit: người nhận là e-mail của Linh, thư nêu mã booking, giờ, địa điểm, không nối chữ bằng `·`, `•`, `|`; có cả nhắc đã quá giờ (PO 30). Chạy lần hai: không có thư mới. Hủy một booking có nhắc (qua endpoint hủy của luồng A nếu đã có trên `main`, nếu chưa thì `setBookingState` trong một script tạm ngoài repo), chạy lại: booking đó không có thư. Tắt Mailpit giả lập lỗi bằng cách trỏ `SMTP_PORT` sang cổng không có ai nghe: nhắc ghi `Gửi lỗi`, lệnh không treo, không lộ stack; trỏ lại đúng cổng, chạy lại thì gửi được theo contract. Lệnh kết thúc trong thời gian hợp lý, đóng kết nối database.
5. Trong tài khoản khách: nếu `GET /api/reminders` của Vy đã có trên `main`, đăng nhập Linh gọi nó sau khi gửi, trạng thái e-mail khớp. Nếu chưa có thì ghi rõ phụ thuộc Vy.
6. Code: chỉ đọc SMTP qua `config`; truy vấn có tham số; chọn nhắc đến hạn và đánh dấu đã gửi không bị gửi trùng khi hai lệnh chạy chồng nhau (khóa hàng hoặc cập nhật có điều kiện); không gửi cho booking không phải `Đã đặt lịch`; không có mật khẩu hay địa chỉ thật nào trong code, test, `.env.example`.
7. Hồ sơ: `BACKEND.md` mục "Payments and reminders" nói đúng lệnh, khi nào chạy, biến nào; dòng R9 đúng nơi ép luật và tên test; brief và AI-LOG mọi lượt đủ, AI-LOG ghi "approval pending in the pull request review" cho gói.

Kết luận: mở PR được chưa. Ghi riêng việc phụ thuộc Vy (endpoint nhắc trong tài khoản, trường `config`) để mình báo.
```
