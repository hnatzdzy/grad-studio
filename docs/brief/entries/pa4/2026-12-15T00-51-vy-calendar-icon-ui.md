### 2026-12-15 00:51 — Vy — Google Calendar icon and confirmation dialog

- **Tool:** Claude Code, Claude Sonnet 5.5.
- **Request:**

> Tiếp tục PR #96, chỉnh riêng giao diện Google Calendar.
>
> - Bỏ khung Google Calendar lớn hiện tại.
> - Chỉ hiện icon lịch nhỏ cạnh “Xem bản đồ”,
>   đồng bộ phong cách giao diện GradStudio.
> - Có tooltip và huy hiệu trạng thái: chưa kết nối,
>   đang đồng bộ, đã đồng bộ, lỗi.
>
> Khi bấm icon:
> - Chưa kết nối: mở modal xác nhận, giải thích ngắn
>   về đồng bộ tự động và quyền riêng tư.
>   Có nút “Đồng ý và kết nối” và “Để sau”.
> - Đã kết nối: hiện modal trạng thái, cho phép
>   mở Google Calendar hoặc ngắt kết nối.
> - Lỗi: cho phép thử lại hoặc kết nối lại.
>
> Chỉ yêu cầu xác nhận kết nối khi chưa kết nối.
> Booking Chờ cọc vẫn hiện icon, ghi trong modal
> “Sẽ tự thêm sau khi đặt cọc thành công và lịch
> được xác nhận”.
>
> Giữ nguyên nghiệp vụ đồng bộ tự động.
> Không sửa server, API hoặc thêm dependency.
> Hỗ trợ bàn phím, Escape, focus và responsive.
>
> Đọc AGENTS.md, ghi brief trước, AI-LOG sau.
> Chạy check, build, test và kiểm 360/768/1280.
> Cập nhật localhost:5173 để tôi kiểm tra.
> Chưa commit/push đến khi tôi duyệt giao diện.

Client only. The brief file is written first but committed together with the work after Vy approves the screen (her instruction: no commit before approval).

Follow-up after Vy reviewed the first version on localhost:5173:

> Tiếp tục PR #96, chỉnh giao diện Google Calendar.
>
> 1. Thẻ booking tại Lịch chụp của tôi
> - Dùng logo Google Calendar và Google Maps chính thức,
>   kích thước 20–24px, lưu asset cục bộ đúng quy định.
> - Hai mục nằm ngang, căn giữa, ngăn cách bằng
>   đường dọc mảnh, không có khung viền.
> - Chữ màu nâu, đồng bộ nhận diện GradStudio.
> - Mobile thiếu chỗ thì xếp thành hai dòng.
>
> Nội dung theo trạng thái:
> - Chưa kết nối: “Kết nối Google Calendar”.
> - Đã đồng bộ: “Xem trên Google Calendar” kèm dấu tích.
> - Đang đồng bộ: “Đang đồng bộ…” kèm vòng xoay.
> - Lỗi: “Thử lại đồng bộ”.
>
> 2. Modal Google Calendar
> - Đưa tiêu đề và nút X lên cùng một hàng,
>   tiêu đề bên trái, nút X bên phải.
> - Bỏ khoảng trắng dư phía trên tiêu đề.
> - Căn chỉnh padding, khoảng cách và kích thước chữ
>   đồng nhất với modal thanh toán hiện có.
> - Đưa hai nút hành động về góc dưới bên phải,
>   “Để sau” bên trái, “Đồng ý và kết nối” bên phải.
> - Rút gọn nội dung giải thích, giữ đủ thông tin
>   về đồng bộ tự động và quyền riêng tư.
> - Áp dụng bố cục thống nhất cho tất cả modal Calendar.
>
> Giữ nguyên nghiệp vụ, API, phân quyền và hành vi focus.
> Không thêm dependency.
>
> Ghi brief, AI-LOG theo AGENTS.md.
> Chạy check, build, kiểm 360/768/1280 và zoom 200%.
> Cập nhật localhost:5173 để tôi xem trước.
> Chưa commit/push đến khi tôi duyệt giao diện.
