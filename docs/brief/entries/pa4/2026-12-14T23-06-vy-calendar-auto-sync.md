### 2026-12-14 23:06 — Vy — Customer Google Calendar sync

- **Tool:** Claude Code, Claude Opus 5.5.
- **Request:**

> Đóng #95, giữ lịch sử và comment lý do chuyển sang
> đồng bộ Google Calendar tự động.
>
> Tiếp tục #96, merge main mới nhất, xử lý conflict
> và triển khai phương án 3.
>
> Khách kết nối Google Calendar một lần bằng OAuth.
> Tự động thêm lịch khi cọc thành công, cập nhật khi
> đổi giờ, xóa khi hủy. Đồng bộ cả booking tương lai
> đã đặt trước khi kết nối. Không cần tải .ics.
>
> Tạo lịch GradStudio riêng, chống trùng, mã hóa token,
> retry an toàn. Không ảnh hưởng thanh toán và R9.
>
> Trình kiến trúc và hướng dẫn tôi cấu hình Google
> Cloud trước khi code. Chờ duyệt trước khi test Google thật.
>
> Đọc AGENTS.md, ghi brief, commit contract trước,
> commit test đỏ trước code, AI-LOG sau.
> Chạy check, test, build, strict contract, kiểm responsive.
>
> Cập nhật localhost:5173 với đầy đủ chức năng.
> Commit/push #96, nhờ Hằng review. Chưa merge.

Follow-up after the architecture proposal:

> Mình chốt:
>
> 1. Dùng calendar.app.created, tạo lịch GradStudio
> riêng, không truy cập lịch cá nhân khác.
>
> 2. Ngắt kết nối thì giữ lịch và sự kiện đã tạo,
> dừng đồng bộ, xử lý token an toàn. Kết nối lại
> không tạo lịch hoặc sự kiện trùng.
> Kiểm tra việc revoke OAuth không làm ảnh hưởng
> Google Login cùng Google Cloud Project.
>
> 3. Đồng ý gỡ luồng Studio organizer, giao diện
> Superadmin kết nối và gửi lời mời cũ.
> Báo Hằng về việc đổi hướng.
>
> Tuy nhiên migration 014–016 đã chạy trên DB demo.
> Giữ lịch sử migration, bổ sung migration mới sau
> 017 nếu cần để chuyển đổi an toàn.
> Không reset DB, không xóa dữ liệu cũ tùy tiện.
> Giữ các test còn phù hợp và thay thế test nghiệp vụ
> cũ bằng regression tương ứng với phương án mới.
>
> Tận dụng worker, retry, mã hóa token và cơ chế
> chống trùng đã được review nếu còn phù hợp.
>
> Tiếp tục triển khai theo quy trình đã thống nhất.
