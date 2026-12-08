### 2026-12-06 20:28 — Vy — Isolate F7 gallery loading

Tool: Codex (GPT-6).

User request (Markdown line-break escapes omitted):

> Tiếp tục nhánh vy/f7-real-payments, không tạo nhánh/PR mới.
>
> Sửa nốt F7: trang chi tiết booking phải hiển thị lịch, giá, thanh toán và nhắc lịch độc lập với API gallery.
> Gallery tải lỗi thì chỉ phần ảnh báo lỗi và có Thử lại; không làm mất toàn bộ trang, không giả dữ liệu thành công.
> Điều kiện trả 70% vẫn do server quyết định.
>
> Đạt: F7 dùng được khi gallery chưa có; khi gallery hoạt động, luồng cũ vẫn đúng. Không gửi trùng yêu cầu hay thanh toán.
>
> Đọc AGENTS.md, kế hoạch §10 và contract trước.
> Ghi brief trước khi sửa, thực hiện rồi ghi AI-LOG bằng kết quả thật.
> Chỉ sửa F7 của Vy; không sửa code/contract Hằng, Yến.
> Nếu cần đổi phần dùng chung, trình rõ để tôi chốt trước.
> Không đổi test/seed/contract để kiểm tra qua, không thêm dependency.
> Giữ nguyên ví dụ booking mode=error và báo riêng điểm chưa đạt.
>
> Chạy check, test liên quan, build; kiểm giao diện 360/768/1280 và trạng thái tải/lỗi/thử lại với gallery có và không hoạt động.
> Làm hết task rồi báo kết quả, không tự merge.

The existing PA#4 standing brief applies. The intended change is limited to Vy's F7 API composition and booking-detail page. Reuse the existing gallery API adapter, AsyncView and request hooks without editing their shared implementations. A gallery failure must retain its actual error, never become an empty or successful gallery. Check ownership through the booking read before loading gallery. Remaining-payment creation still uses server-provided eligibility and the existing payment endpoint. Retain the previously reported Express mock-mode mismatch.
