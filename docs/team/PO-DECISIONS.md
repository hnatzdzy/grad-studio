# Quyết định của Product Owner

> Nhóm mình là product owner của GradStudio cho cả lớp (brief, mục 6). Mọi câu trả lời đăng dưới bài *"GradStudio — questions for the product owners"* (#WAD2431) áp dụng cho **mọi nhóm**, kể cả nhóm mình. Ghi lại ở đây **trong ngày đăng**, kèm link bài/bình luận, để code và tài liệu có chỗ trích dẫn.
>
> Hạn trả lời: **2 ngày làm việc** kể từ câu hỏi. Mỗi tuần một người trực (xoay vòng Vy → Hằng → Yến).

| # | Ngày | Câu hỏi (nhóm hỏi) | Quyết định | Link | Người trả lời |
| --- | --- | --- | --- | --- | --- |
| 1 | 22/11/2026 | G11: Superadmin làm gì với tài khoản Admin (xem, tạo, sửa, khóa, xóa)? | Bắt buộc xem danh sách và tạo. Khóa/mở khóa là tùy chọn, không chấm; Admin bị khóa không đăng nhập được. Không sửa, không xóa. | chưa đăng | Vy |
| 2 | 22/11/2026 | G8: Một việc được giao có những trạng thái nào? | Ba trạng thái dùng chung cho mọi loại việc: `Chưa bắt đầu`, `Đang làm`, `Hoàn thành`. Nhân viên chỉ cập nhật việc của mình; trạng thái việc không tự đổi trạng thái booking. | chưa đăng | Vy |
| 3 | 22/11/2026 | G10: Booking bị hủy có trạng thái gì; tiền cọc xử lý thế nào? | `Đã hủy`, Admin và khách đều thấy. Chỉ Admin hủy, khi `Chờ cọc 30%` hoặc `Đã đặt lịch`; `Hoàn thành` không hủy được (409). Khách không tự hủy: nhắn Admin trong chat. Hủy thì nhả người và phòng, không gửi nhắc lịch (R7, R9). Không quản lý hoàn tiền, không có trạng thái hoàn tiền; hoàn cọc xử lý ngoài hệ thống. | chưa đăng | Vy |
| 4 | 22/11/2026 | G4: Khi nào hội thoại sang `Hoàn thành`? | Hệ thống tự chuyển khi booking gắn với hội thoại thành `Hoàn thành` (sau Nhận ảnh). `Chưa trả lời` → `Đang tư vấn` khi Admin trả lời lần đầu; → `Đã chốt lịch` khi khách đồng ý giờ. Từ đó đến Nhận ảnh vẫn là `Đã chốt lịch`. | chưa đăng | Vy |
| 5 | 22/11/2026 | G10: Admin đổi lịch đã chốt, khách có phải đồng ý lại? | Không bắt buộc. Admin đổi giờ với kiểm tra trùng ở giờ mới (R7); trùng thì từ chối kèm lý do. Trạng thái booking giữ nguyên, nhắc lịch tính lại, việc liên quan cập nhật. Thỏa thuận trong chat trước khi đổi là quy trình của studio, hệ thống không chặn. | chưa đăng | Vy |
| 6 | 22/11/2026 | G6: Admin có sửa giá hoặc giảm giá khi tạo booking? | Không. Giá lấy từ gói do máy chủ tính (R3). Extras không có giá riêng: giá booking bằng giá gói (GS-1024 là 1.800.000đ đã gồm make-up); extras chỉ ghi vào booking để Admin xếp người và trang phục. | chưa đăng | Vy |
| 7 | 22/11/2026 | G7, G9: Thanh toán thất bại thì xử lý thế nào, có thử lại? | Booking giữ nguyên trạng thái. Khách thấy thông báo rõ (ví dụ "Thanh toán không thành công, booking vẫn chờ cọc") và có nút thử lại; không giới hạn số lần thử. Khoản đã thanh toán thành công thì không thanh toán lại (409). | chưa đăng | Vy |
| 8 | 22/11/2026 | G7: Hai khách cùng chờ cọc một khung giờ, khách thứ hai vẫn bị trừ tiền thì sao? | Khách đầu cọc xong, hệ thống kiểm tra lại và giữ chỗ. Với khách sau, sau khi máy chủ xác nhận thanh toán, kiểm tra lại thấy giờ đã bị chiếm: booking vẫn `Chờ cọc 30%` và báo lý do (R4). Hệ thống ghi nhận khoản đã nhận, không tự hoàn tiền; Admin hoàn cọc ngoài hệ thống, hoặc hủy (`Đã hủy`) rồi tạo booking mới. | chưa đăng | Vy |
| 9 | 22/11/2026 | G9: Sau khi lưu danh sách ảnh, có được đổi lại? | Được đổi, miễn không vượt số ảnh của gói, cho đến khi trả xong 70%. Sau đó danh sách bị khóa; đổi sau khi đã trả bị từ chối (409). | chưa đăng | Vy |
| 10 | 22/11/2026 | G5, G10: Kiểm tra trùng có tính số lượng trang phục? | Không. Chỉ kiểm tra theo người và phòng (G5, R1). Thuê trang phục chỉ là extra ghi trong booking. | chưa đăng | Vy |
