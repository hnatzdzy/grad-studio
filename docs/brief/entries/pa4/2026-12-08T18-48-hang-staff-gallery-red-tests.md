### 2026-12-08 18:48 — Hằng — Write failing staff and gallery HTTP tests

Tool: Claude Code (record the actual model in the AI-LOG).

> Tiếp tục WG-27 và WG-25 trên hang/pa4-staff-gallery-api. Xác nhận contract PO 34/35 và dependency Multer đã commit trước khi viết test. Ghi commit thật trong AI-LOG. Lượt này chỉ viết/chạy test đỏ, không viết endpoint/stub, không sửa contract/seed/helper/test cũ.
>
> Hai nhận định lượt trước cần điều chỉnh để không tạo phụ thuộc giả: không có helper pending không chặn test rule 7. Tạo fixture payment bằng SQL có tham số trong file test hoặc helper riêng mới của resource do tôi sở hữu, không sửa helper chung của Vy hay file seed. Khoản nhận trễ nếu lưu Thất bại đúng PO 35 sẽ không được bookingFacts hiện tại tính là paid; chưa thể kết luận phải sửa remainingPaid. Không tự gán settled_at là thời điểm nhận xác minh khi chưa thống nhất nghĩa với Vy. Metadata đối soát sau hạn cần Vy phối hợp, nhưng không ngăn test failed/expired không mở quyền paid. Bổ sung Update có ngày giờ vào entry chuẩn bị 18:46, giữ lịch sử và sửa các nhận định chặn việc nói trên; không ép Vy thêm cột cụ thể.
>
> Viết R5-photo-choice.test.js, R6-steps.test.js, S5-upload.test.js và test resource staff-jobs/gallery cần thiết. Đọc toàn bộ endpoint trong staff-jobs.md (kể cả editing và editing/report), gallery.md, schema và helpers. Mọi hành vi chính phải qua HTTP thật vào app với PostgreSQL test; không thay bằng gọi service để được xanh. Chỉ dùng SQL/helper để chuẩn bị tiền điều kiện, tạo ảnh/file riêng hợp lệ và kiểm trạng thái sau request. Mở app một lần mỗi file, reseed giữa test thay đổi dữ liệu; UPLOAD_DIR tạm riêng, dọn đúng file do test tạo.
>
> R5: đọc gallery/ảnh đúng quyền, lưu lựa chọn hợp lệ; sai chủ, ảnh booking khác, ID không có, trùng ID theo contract; biên số ảnh 10/11, 30/31, 60/61 từ snapshot booking, thay catalogue không đổi limit; atomicity của lựa chọn và per-photo notes theo contract; khóa sau paid, không khóa khi pending/expired/failed. Fixture nhiều ảnh do test tạo, không sửa shared seed.
>
> R6: Nhận ảnh đúng quyền, đủ tiền và link cuối thì booking và hội thoại hoàn thành nguyên tử; thiếu tiền/link hoặc sai trạng thái trả lỗi đúng, không đổi dữ liệu. Dùng assertTransition/bookingFacts qua endpoint sau này, không tạo bản sao logic trong test. Nhóm riêng gọi POST /api/payments thật để kiểm trả 70% trước shoot/selection và ca đối chứng đủ điều kiện theo payments.md; nhóm này có thể còn đỏ khi endpoint Vy chưa có, không skip hay đổi assertion để che. Phân biệt rõ test gallery do tôi cần làm xanh và test tích hợp chờ payments.
>
> S5: multipart thật, JPEG/PNG đúng contract; file quá limit một byte; HTML giả JPEG; tên ../../index.js phải lưu tên server sinh trong UPLOAD_DIR; kiểm byte trả lại qua HTTP, MIME ảnh/nosniff/cache theo contract và đúng quyền. Request bị từ chối không để file hoặc row thừa. Có đối chứng upload thành công trong nhóm lỗi để không xanh vì route thiếu. Dùng giới hạn và field name của contract, không đoán từ brief.
>
> Staff resource: list/detail đúng assignment/role, update status và quyền; rule 7 cả makeup/shoot khi live, same-status và expiresAt theo contract, nhiều khoản pending, hết hạn đúng mốc qua mutable app clock; paid khóa, editing chỉ bắt đầu sau paid; upload trong pending được phép. Kiểm editing/detail/report theo contract, gồm read-only, progress và điều kiện report. Chỉ khóa trạng thái công việc theo đúng rule, không tự đồng bộ booking hoàn thành từ job status.
>
> Không bỏ ca hợp lệ để giảm số fail; mỗi nhóm từ chối cần đối chứng thành công. Không test CSS/markup, không thêm dependency. Chạy từng file mới để phân biệt missing route với lỗi fixture/setup/import; sửa lỗi test trong giai đoạn red trước khi giao commit. Không chạy full suite chỉ để thấy route chưa có. npm run check và git diff --check. Báo số fail từng file, lý do và test tích hợp còn phụ thuộc.
>
> Phần http example PO 34 mới còn thiếu phải được bổ sung và đồng bộ mock trong lượt riêng trước nghiệm thu; 161/161 mock hiện tại chỉ hồi quy ví dụ cũ. Không để việc này biến thành lý do bỏ test HTTP rule 7 trên Express. Lượt này không sửa mock/contract.
>
> Tự tạo AI-LOG bằng giờ thật trong docs/ai-log/entries/pa4/, ghi fixture đã tạo, lỗi đã gặp và kết quả thật. Không build log root hoặc tự commit/push. Cuối lượt đề xuất lệnh stage test từng nhóm luật/resource riêng và hồ sơ riêng; dừng trước code để tôi commit red tests.
