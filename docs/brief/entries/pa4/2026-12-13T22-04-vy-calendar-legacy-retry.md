### 2026-12-13 22:04 — Vy — Reconcile legacy Calendar jobs and classify 403 responses

- **Tool:** OpenAI Codex, GPT-6.
- **Request:**

> Tiếp tục PR #96, nhánh vy/google-calendar-invitations.
> Đọc review mới nhất của Hằng và AGENTS.md.
> Duyệt sửa cả hai nhận xét còn lại.
>
> 1. Migration 015
> - Xử lý dữ liệu cũ từ migration 014, kể cả sự kiện đã gửi rồi đổi giờ về pending.
> - Đối chiếu bằng event ID ổn định. Nếu không xác định được sự kiện đã từng gửi thì xử lý an toàn, tránh tự tạo lại sự kiện đã bị xóa trên Google.
> - Không mặc định revision > 1 là đã gửi.
> - Bổ sung migration mới nếu cần, giữ dữ liệu cũ.
> - Không reset, reseed hoặc xóa database hiện có.
>
> 2. Google Calendar trả 403
> - Phân loại theo error.errors[].reason.
> - rateLimitExceeded và userRateLimitExceeded được thử lại có exponential backoff và giới hạn số lần.
> - Lỗi quyền hoặc nguyên nhân không xác định vẫn chuyển attention.
> - Giữ nguyên xử lý invalid_grant, chống gửi trùng, giới hạn người nhận và phục hồi sau kết nối lại.
>
> Bổ sung regression cho cả hai vấn đề, gồm dữ liệu 014 chuyển lên schema mới, sự kiện bị xóa, 403 tạm thời, 403 thiếu quyền và retry thành công.
>
> Giữ nguyên ba lỗi focus F5 đã sửa.
> Không ảnh hưởng thanh toán, booking, R9 hoặc #95.
>
> Ghi brief trước, contract đổi thì commit riêng trước code. Commit test đỏ trước triển khai.
> AI-LOG kết quả thật. Chạy check, build, toàn bộ server tests, strict contract bằng checker gốc.
> Kiểm migration trên DB thử nghiệm riêng.
>
> Không thêm dependency, sửa seed, checker, workflow hoặc hạ kỳ vọng test.
> Mock Google, không gửi lời mời thật.
>
> Commit/push vào #96, theo dõi CI đến khi hoàn tất.
> Đăng kết quả lên PR và nhờ Hằng review lại.
> Giữ Draft, không tự merge.
> Báo phần đạt/chưa đạt và prompt cho bước tiếp theo.
