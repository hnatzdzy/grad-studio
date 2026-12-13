### 2026-12-11 12:07 — Vy — Implement approved booking reviews

Tool: Codex, GPT-6.

Request (verbatim, line wrapping normalised):

> mình duyệt contract reviews.md. Tiếp tục nhánh vy/booking-reviews, triển khai API và giao diện review.
>
> Theo contract đã commit:
> - Chỉ chủ booking Hoàn thành được đánh giá một lần.
> - Lưu PostgreSQL; server xác định người đánh giá.
> - Triển khai gửi, xem lại và danh sách công khai.
> - Chặn gửi trùng, kể cả nhiều yêu cầu đồng thời.
> - Giữ kín các trường booking/tài khoản không công khai.
>
> Giữ nguyên toàn bộ Chi tiết booking. Chỉ thêm khối “Trải nghiệm của bạn” và modal theo hình 2 đã duyệt.
> Gửi thành công thì hiện đánh giá đã lưu; tải lại vẫn còn.
> Có tải/lỗi/thử lại, giữ nội dung nhập khi gửi lỗi.
> Không sửa catalogue của Hằng.
>
> Đọc AGENTS.md và contract trước. Ghi brief trước; viết và commit test đỏ rồi mới triển khai.
> Không thêm dependency, sửa seed hoặc hạ kỳ vọng test.
> Nếu cần đổi contract/phạm vi thì báo tôi trước.
>
> Chạy check, test liên quan, strict contract reviews.md, build và kiểm giao diện 360/768/1280.
> Chuẩn bị GS-1022 của An thành Hoàn thành qua API gửi link ảnh và Nhận ảnh hiện có, không sửa seed.
> Khởi động web, gửi link và tài khoản để tôi test review.
>
> Ghi AI-LOG bằng kết quả thật; commit và push.
> Báo phần đạt/chưa đạt. Chưa tạo PR, không tự merge.

Scope:

- Continue the existing isolated worktree/branch at `1d9a377`. Contract `dbcde73` is approved by this request; do not change endpoint behaviour or add catalogue work.
- Commit this brief before tests. Add HTTP/database regression tests, run against the unimplemented endpoints, record failures and commit tests before implementation. Use a separate disposable test database.
- Add a separate booking-review table/migration, routes/controllers/services/repository and API client/card/modal only. Preserve the existing booking-detail sections and Hằng's catalogue. No dependency, seed or course checker changes.
- Run the relevant checks, tests and the strict review contract; test the new UI at 360/768/1280 including errors, keyboard behaviour and persisted reads. Record actual results afterwards.
- Prepare a separate demo database by the existing seed command, then complete GS-1022 via final-link/receive HTTP. Leave the review unsubmitted for Vy to test. Start the actual app with its own ports/database; report URL and account. Commit/push without a PR or merge.
