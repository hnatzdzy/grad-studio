### 2026-12-14 19:34 — Vy — Customer request history in Admin chat

```text
Sau khi #97 đã merge, chuyển base #98 sang main.
Merge main vào vy/ui-polish bằng merge commit khi cần.
Giữ các chỉnh sửa giao diện đã có.

Đọc comment Yến đồng ý thêm thẻ “Yêu cầu của khách”.
Trong mỗi tin bookingRequest, hiển thị từ m.request:
gói, loại chụp, ngày giờ mong muốn, số người nếu có
và toàn bộ dịch vụ thêm.
Giữ lời nhắn và thời gian gửi.
Gói null hiện “Chưa chọn gói”.
Tin cũ thiếu request vẫn hiện lời nhắn.

Kiểm hai yêu cầu khác nhau trong cùng hội thoại.
Chỉnh đề xuất bên phải không làm thay đổi các thẻ cũ.
Kiểm tên dịch vụ dài tại 360/768/1280 và chữ phóng 200%.

Ghi brief trước sửa, AI-LOG sau bằng kết quả thật.
Chạy check, build và kiểm tra liên quan.
Không sửa API, seed, checker hoặc workflow.
Commit/push vào #98, giữ Draft, chưa yêu cầu review.
```
