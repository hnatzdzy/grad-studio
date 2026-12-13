### 2026-12-11 17:46 — Yến — R9 Admin HTTP integration

Tool: OpenAI Codex (gpt-6.1-sol).

Base: 1a01e62873d93edc6ba41e574c43bf34fecf96f9 (#84, hang/pa4-staff-gallery-api). Main: 1ace55b6a31abda883b072bff6515f0f76e6b971; #84 remains open. Worktree: D:/Temp/gs-yen-r9-admin-http; branch: yen/r9-admin-http.

Tôi là Yến. Hãy hoàn tất mục 10b của PA4: kiểm e-mail nhắc lịch R9 khi Admin hủy hoặc đổi giờ booking qua HTTP thật. Fetch, kiểm head của #84 và main. Tạo worktree và nhánh task riêng của Yến từ head #84 mới nhất (dùng main nếu bản tích hợp đã merge). Ghi SHA nền. Đọc AGENTS.md, contract bookings-admin/reminders và các test R9 hiện có. Ghi nguyên văn prompt thực thi này vào entry brief PA4 và commit trước khi sửa. Chỉ ghi prompt được giao cho phiên thực thi.

Trên PostgreSQL test riêng, dùng hai booking đủ điều kiện và bộ nhận SMTP test sẵn có. Gọi POST /api/admin/bookings/{code}/cancel, xác nhận hủy thành công rồi chạy npm run reminders lúc đến hạn: booking đã hủy gửi 0 e-mail. Với booking kia, gọi PATCH /api/admin/bookings/{code}/schedule, xác nhận đổi giờ thành công. Kiểm lịch nhắc tính từ mốc sớm nhất mới (kể cả makeup nếu có): đến hạn cũ gửi 0, đến hạn mới gửi đúng 1, chạy lại vẫn chỉ có 1. Đối chiếu người nhận, nội dung giờ mới và trạng thái reminder. Điều khiển thời gian và dùng dữ liệu độc lập để bộ test chạy lặp được.

Bổ sung coverage còn thiếu qua hai endpoint thật. Nếu test xanh ngay, ghi đúng là test tích hợp. Nếu đỏ, xác minh fixture và contract, giữ bằng chứng rồi xử lý lỗi thuộc phần Yến theo quy trình test trước code. Chạy bộ R9, toàn bộ server suite và check của repo. Ghi AI-LOG PA4 với SHA, lệnh, kết quả và phần chưa kiểm. Push nhánh task của Yến, mở PR vào đúng nhánh nền để diff chỉ có phần R9. Comment trên PR đó, tag @NhatVy177 review và @TrucHang676 nếu cần ghép vào #84, kèm SHA test/bản sửa, SHA nền, kết quả hai luồng và link CI. Trả tôi link PR, bình luận và SHA.

