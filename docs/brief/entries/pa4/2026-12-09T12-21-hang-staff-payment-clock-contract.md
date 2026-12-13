### 2026-12-09 12:21 — Hằng — Align staff payment deadlines before the regression tests

Nhánh `hang/pa4-staff-gallery-api`, mốc `dcb7b1a` trước commit brief này. Kiểm tra HEAD thực tế trước khi làm. Hai test R6 đã commit `0ae7c45`, gallery contract `e8f3d68`, audit và AI-LOG `dcb7b1a`. Không làm lại các việc đó.

Tôi giao bạn sửa riêng contract staff để chuẩn bị xử lý lỗi hạn cổng ở F8/F9. Chưa viết test, chưa sửa source, helper, seed hoặc mock. Chưa stage/commit/push/merge, giữ nguyên client/dist/.

## Phạm vi

- Đọc `docs/api/gallery.md` mục Live, expired and paid đã chốt, `docs/api/payments.md` và audit `checks/pa4-f9-payment-audit-20261209.md`.
- Sửa `docs/api/staff-jobs.md`: mục Remaining payments, đoạn giải thích khóa shoot/makeup và các mô tả/test plan còn nói mọi hạn chỉ dùng APP_NOW. Seed/legacy không liên kết cổng thật dùng business deadline. Attempt cổng thật dùng deadline cổng đã lưu và server kiểm tra hạn thật ngay khi đọc/kiểm tra mutation, không cần gọi endpoint payments hoặc bookings trước. Đúng deadline là hết hạn; không chờ callback. Đọc trạng thái không ghi lateReceipt; verified confirmation xử lý receipt theo payments.
- Sửa câu hiện vẫn nói payments cho mở thêm attempt khi pending. PO37 trên Express chặn tạo khoản mới cùng booking/type kể cả đổi cổng; dẫn contract `eb6aa4d` của Vy, ghi rõ dependency chưa tích hợp. Vẫn phải xét tất cả khoản lịch sử, không mặc định dữ liệu cũ chỉ có một pending. PA3 snapshot giữ nguyên.
- Giữ luật R5/F8, thứ tự lỗi, message, details, field, giá trị và HTTP examples. Không bỏ paid lock, no-op, kiểm tra quyền; expired pending không đồng nghĩa paid. Không sửa historical Changes, chỉ thêm dòng mới.
- Trong AI-LOG mới, mô tả ma trận regression dự kiến cho lượt sau: direct gallery GET và staff read/PATCH shoot/makeup khi business clock chưa tới hạn nhưng hạn thật đã qua; control chưa hết hạn, đúng deadline, paid vẫn paid, seed business clock và nhiều khoản lịch sử. Không gọi payments trước assertion để tránh che bug. Chỉ lập ma trận, chưa viết/chạy test DB trong lượt contract này.

## Kiểm tra và bàn giao

Chạy `npm run check`, diff check, `checks/contract-targets.test.mjs` và xác minh checksum PA3. Không cần chạy lại server suite/contract runner nếu HTTP examples không đổi; ghi rõ chưa chạy. Tự ghi file AI-LOG thật theo đồng hồ, không sửa root logs. Không nhận công review của Codex là Hằng hay Claude đã làm.

Đề xuất commit sau Codex review và Hằng duyệt:

1. Chỉ `docs/api/staff-jobs.md`: `Align staff payment holds with gateway deadlines and PO37`.
2. Entry AI-LOG mới: `Record the staff payment clock contract review` (có thể cùng brief regression kế tiếp do Codex soạn).

Sau khi contract được commit mới giao regression đỏ, commit test rồi sửa source. Hai test R6 PO37 hiện đỏ do chưa merge guard của Vy, không sửa để xanh. Hook 409 và merge nhánh Vy là nhánh công việc riêng; không tự sửa file Vy hoặc tự merge.
