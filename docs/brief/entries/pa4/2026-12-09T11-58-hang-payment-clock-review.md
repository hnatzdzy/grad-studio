### 2026-12-09 11:58 — Hằng — Clarify expiry on reads before committing the F9 audit

Trên nhánh `hang/pa4-staff-gallery-api`, kiểm tra HEAD thực tế (mốc review `a4469fe`). Codex đã đọc diff gallery, hai test mới, audit và AI-LOG 11:14. Hai chỉnh sửa test đạt yêu cầu; không sửa thêm test ở lượt này. Chưa stage/commit/push/merge, chưa sửa source.

Tôi giao bạn chỉnh nốt hai điểm hồ sơ trước khi commit:

1. `docs/api/gallery.md`, mục *Live, expired and paid*: câu mới chỉ nhắc thời gian thật khi server nhận verified result, chưa quy định rõ expiry khi đọc gallery hoặc kiểm tra khóa staff mà chưa có callback. Làm rõ hai trường hợp: pending seed/legacy không có liên kết cổng thật dùng business deadline; attempt của cổng thật dùng deadline đã lưu của cổng và server phải kiểm tra hạn thật ngay khi đọc/kiểm tra khóa, không chờ confirm, GET payment hay GET booking khác chạy trước. Không dùng browser clock. Khi một điều kiện expiry hợp lệ theo payments đã đạt thì khoản không còn live; tại đúng deadline là hết hạn. Phân biệt thao tác đọc xác định expiry với thao tác nhận verified result ghi lateReceipt. Không đổi field, value, message hoặc ví dụ HTTP. Không nêu tên cột DB như yêu cầu của public API.
2. Audit và AI-LOG 11:14 đang ghi Hằng trực tiếp review/caught hai lỗi test. Review đó do Codex thực hiện; brief cũng do Codex soạn, commit dưới danh tính Hằng theo phê duyệt. Chỉ thêm Follow-up/Update ghi rõ sự phân biệt này, không viết lại entry cũ. Không ghi Hằng đã tự chạy hay tự kiểm tra nội dung khi chưa có bằng chứng. Tự ghi AI-LOG mới thực tế cho lượt sửa này.

Lỗi source đã xác nhận bằng code: `gallery-state.js loadState()` lọc pending với `now < expires_at`, `paymentDto()` cũng chỉ dùng business now; `repositories/payments.js` kiểm tra thêm `gateway_expires_at <= CURRENT_TIMESTAMP`. Vì vậy mở trực tiếp gallery hoặc cập nhật staff có thể giữ khóa sai khi APP_NOW còn ở tháng 10. Chỉ ghi nhận ở lượt này. Lượt sau phải sửa clock contract staff trước, viết regression đỏ cho read gallery và staff hold khi hạn cổng đã qua nhưng business now chưa qua, commit test rồi mới sửa source. Có control chưa hết hạn, đúng deadline và paid vẫn paid. Không chạy endpoint payments trước assertion vì nó có thể expire row và che bug. Không chờ thời gian thật hoặc gọi sandbox thật; không tự sửa shared helper của Vy.

Chạy `npm run check`, diff check và contract-targets/checksum PA3 cho thay đổi tài liệu; không cần chạy lại DB tests chỉ vì sửa câu chữ. Báo đúng check đã chạy, giữ nguyên bằng chứng 19/23 và merged-tree 23/23 của lượt trước với nhãn lịch sử.

Sau review, Codex đề xuất Hằng duyệt ba commit trên cùng nhánh:

- Hai file R6 mới: `Test R6 remaining payment attempts, late receipts and PO37 live checkout refusal`.
- Chỉ gallery.md: `Clarify remaining payment eligibility and resuming live checkouts`.
- Audit, AI-LOG 10:58/11:14 và entry mới, brief 11:58 này: `Record the F9 payment review and checkout integration decisions`.

Brief 11:04 đã commit, không đưa lại vào nhóm file mới. Giữ nguyên client/dist. Chưa giao source F9 hoặc merge nhánh Vy ở lượt này.
