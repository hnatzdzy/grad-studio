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
