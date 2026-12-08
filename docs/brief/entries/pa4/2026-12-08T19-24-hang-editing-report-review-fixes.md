### 2026-12-08 19:24 — Hằng — Correct report retry version tracking

Tool: Claude Code (record the actual model in the AI-LOG).

> Review xác nhận hai vấn đề trước commit endpoint: test deadline query thiếu booking scope; report() chấp nhận current-1 sau due-date-only mutation, trái contract yêu cầu không có mutation sau report. Thiếu cột không phải lý do chấp nhận bug: kế hoạch cho tôi dải migration 100–199 để mở rộng resource của mình.
>
> Lượt này chỉ thêm regression test HTTP cho lỗi version, chưa sửa source. Test deadline hiện có chỉ sửa đúng query thành WHERE type = 'remaining' AND booking_code = $1, ['GS-1020']; giữ mọi assertion, fixture và kết quả cũ. Chỉ làm sửa query sau khi tôi đã duyệt scope này, không sửa test khác để code xanh. Khi thêm regression, test cần: báo cáo ở input version 2 → current 3; đổi duy nhất dueDate ở version 3 → current 4, report và link giữ nguyên; report với version 3 phải 409, không đổi thời gian/link/version; retry version 2 cũng stale; report current 4 cùng link vẫn idempotent. Kiểm cả retry cùng input ngay sau report vẫn 200 như contract cũ. Lấy version từ response thay vì phụ thuộc hardcoded nếu fixture khác.
>
> Nếu chưa có đủ trạng thái chuẩn bị, dùng HTTP editing/report đã có và fixture riêng để có selection/paid/all photos done, không sửa shared seed/helper. Chạy targeted staff-jobs, ghi rõ test deadline đã xanh và regression mới đỏ vì nhận 200 thay 409. Không sửa source/migration trong lượt này. Ba payments integration vẫn giữ nguyên.
>
> Tự tạo AI-LOG thực tế, ghi test được phép sửa bởi review của Hằng (chỉ scope query booking), test mới và kết quả. Không rewrite lịch sử, không tự commit/push. Sau khi tôi commit regression đỏ, lượt code tiếp sẽ thêm migration trong dải 100–199 chưa dùng để lưu provenance phiên bản report, cập nhật recordReport/clearReport và mọi đường ghi/xóa report, dùng dữ liệu persisted qua request/restart, không cache memory hoặc suy ra từ timestamp. Không sửa migration 006 của Vy. Không thay contract để hợp thức hóa nhận stale version.
>
> Các phần cần tích hợp còn lại phải giữ trong báo cáo: ba payments tests, PO36, mock/http examples PO34, browser smoke, BACKEND.md. progress.editing có thể là DTO tính từ selection_photos/editing_records; không yêu cầu thêm cột chỉ vì contract có object progress, cần đối chiếu phía Admin khi có endpoint.
