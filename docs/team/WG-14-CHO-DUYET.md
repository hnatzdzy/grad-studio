# WG-14 — Các điểm Yến cần Vy chốt trước WG-15

Hai contract đã có 10 endpoint cho A1–A4. Các phương án dưới đây đang chờ ý kiến của Vy trên PR. Yến sẽ cập nhật contract theo kết luận trước khi triển khai mock.

| Cần quyết định | Yến đề xuất để Vy xem |
| --- | --- |
| Khi mock vừa chạy, Linh đã đồng ý chưa? | Dùng cùng dữ liệu khởi đầu cho giao diện và bộ ví dụ: Linh chưa đồng ý, chưa có GS-1024. Sắp ví dụ để Thảo đề xuất, Linh đồng ý, Thảo tạo đúng một booking, rồi mới chạy ví dụ thanh toán. Vy và Hằng chốt thứ tự file nào cần đổi vì hiện ví dụ booking chạy trước hội thoại. |
| Gói chụp được chốt ở đâu nếu yêu cầu ban đầu thiếu gói? | Gắn mã gói vào đề xuất mà Linh đồng ý. Khi tạo booking, server lấy gói và tính tiền từ đó. Hằng cần đọc được gói ở phía khách. |
| Nếu giờ vừa bị người khác giữ sau khi Linh đồng ý? | Khi tạo bị SLOT_CLASH và hội thoại chưa có booking, cho Thảo đề xuất giờ mới. Linh cần đồng ý với đề xuất mới trước khi Thảo tạo lại. |
| Hai phía dùng chung dữ liệu booking thế nào? | Chốt với Vy các trường cho tiền cọc, phần còn lại, extras và tên khách. Thống nhất cách hiển thị từng khoản khi chưa có giao dịch, đã thử lại hoặc đã thu tiền nhưng không giữ được chỗ. Giữ lịch sử từng lần thanh toán. |
| A1 lấy danh sách người và phòng ở đâu? | Vy xác nhận nguồn dữ liệu và chủ contract để A1 có thể chọn đúng tài nguyên khi gọi availability. |

**Yến phối hợp với Hằng** để khớp mã hội thoại, mã đề xuất và dữ liệu xác nhận ảnh đã chỉnh xong cho thao tác gắn link cuối. Sau khi chốt, Yến bổ sung dữ liệu mẫu cho GS-1022/1023, các trường hợp 400 và quy tắc khi đổi tài nguyên ở thao tác đổi giờ.

**Kết quả review đã ghi ở entry 28:** công cụ tìm thấy ví dụ cho 21/21 endpoint toàn repo. Trên mock hiện tại, 39/54 ví dụ trả đúng; 15 ví dụ mới trả 404 vì handler thuộc WG-15. PR này xin quyết định về contract. Sau khi sửa contract và bổ sung mock, Yến sẽ chạy lại toàn bộ ví dụ trên một mock mới để Vy duyệt merge.

[Contract booking](../api/bookings-admin.md) · [Contract hội thoại](../api/conversations-admin.md) · [Quyết định PO](PO-DECISIONS.md)
