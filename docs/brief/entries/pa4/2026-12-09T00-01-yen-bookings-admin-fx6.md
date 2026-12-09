### 2026-12-09 00:01 — Yến — Bookings admin fixes after review round 6, then the PO 39 code

Tool: Claude Code, Claude Opus 5.5. The standing constraint block of the first test brief (`2026-12-07T00-38-yen-bookings-admin-tests.md`) still applies.

```text
FX vòng 6 luồng A (yen/bookings-admin, D:\Temp\gs-yen-bookings). Đọc D:\Temp\gs-yen-review-out\vong-6\REVIEW.md mục luồng A. Commit nguyên văn hai file D:\Temp\gs-yen-review-out\vong-6\A\brief-2026-12-08T23-57-yen-review-bookings-admin-late-receipt.md và ai-log-...md vào docs/brief/entries/pa4/ và docs/ai-log/entries/pa4/ (một commit). Sau đó, trước khi commit server/test/PO39-late-receipt-admin.test.js:
1. (A-1) Bỏ dòng 149 `assert.ok(extra.length > 0, ...)`. Sau confirmLate, dùng SQL có tham số thêm một khóa canh ở mức gốc gateway_response và một khóa canh trong gateway_response.lateReceipt (chú thích lý do: không phụ thuộc cách F7 lưu dữ liệu thô), rồi kiểm cả khóa lẫn giá trị canh không xuất hiện trong phản hồi Admin. Giữ các kiểm còn lại.
2. (A-2) Thêm hai test HTTP thật, tên bắt đầu bằng R8 PO39: (a) GET /api/admin/bookings sau một receipt: không phần tử payments[] nào có khóa lateReceipt (ca này xanh ngay, ghi rõ trong AI-LOG là ca bảo vệ); (b) POST /api/admin/bookings/GS-1024/cancel sau một receipt: 200, booking Đã hủy, khoản trễ có đủ sáu trường đúng giá trị, cọc đã trả vẫn 0.
3. Chạy file mới thấy đỏ đúng lý do, npm test toàn bộ (test cũ xanh), npm run check. Commit test. Ghi AI-LOG.
4. (A-3) Commit riêng một test hồi quy mới (ví dụ server/test/bookings-admin-concurrency.test.js, theo cách của conversations-admin-concurrency.test.js: pool riêng, móc tạm dừng kết quả SELECT payments của GET chi tiết GS-1024, trong lúc đó xác nhận cọc qua F7 thật, rồi thả GET). GET đang chạy phải bằng lần đọc trước, GET sau phải thấy trạng thái mới. Thấy đỏ đúng lý do rồi mới commit. Không sửa helper.
5. Sau đó làm code PO 39 như kế hoạch; trong một commit code riêng, cho detail() và list() của services/bookings-admin.js đọc trong inTransaction với SET TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY, truyền client của giao dịch cho bookingRows; không đổi hàm dùng chung. Chạy lại npm test, contract-check --only bookings-admin.md cả --strict-values, npm run check. AI-LOG. Chưa push; gửi mình bảng kết quả để review vòng 7.
```
