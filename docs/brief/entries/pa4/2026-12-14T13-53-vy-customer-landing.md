### 2026-12-14 13:53 — Vy — Return customers to the homepage after sign-in

- **Tool:** OpenAI Codex, GPT-6.
- **Request:**

> Tiếp tục PR #98, nhánh vy/ui-polish.
>
> Điều chỉnh chuyển hướng sau đăng nhập của khách hàng:
> - Đăng nhập trực tiếp hoặc từ Trang chủ → Trang chủ.
> - Đăng ký tài khoản mới thành công → Trang chủ sau khi xác thực thành công.
> - Nếu có next hợp lệ thì ưu tiên quay lại trang trước đó, giữ nguyên đường dẫn và tham số.
> - Áp dụng cho cả đăng nhập mật khẩu và Google.
>
> Giữ nguyên chuyển hướng của Admin, Staff, Superadmin.
> Không thay đổi đường dẫn menu “Lịch chụp của tôi”, phân quyền, JWT hoặc cơ chế kiểm tra safeNext.
> Không cho phép chuyển hướng ra website bên ngoài.
>
> Kiểm tra cả đăng nhập, đăng ký, đăng xuất rồi đăng nhập lại, truy cập trang yêu cầu đăng nhập và next không hợp lệ.
>
> Đọc AGENTS.md, ghi brief trước, AI-LOG sau.
> Bổ sung regression trước khi sửa.
> Chạy check, build và kiểm tra liên quan.
>
> Commit riêng, push chung PR #98.
> Giữ Draft để tiếp tục gom các chỉnh sửa giao diện.
> Chưa yêu cầu review, không tự merge.
