### 2026-12-16 14:36 — Vy — Answer Hằng's review of PR #106: who ran each check, H1/H2 and #105 evidence, Calendar limits

- **Tool:** Claude Code, Claude Opus 5.5.
- **Request:**

> Tiếp tục PR #106, nhánh vy/pa4-v4-followup.
>
> Đọc AGENTS.md và review mới nhất của Hằng
> trên f739259e.
>
> Sửa đủ ba nhận xét trước khi approve:
> - SAR, HARNESS ghi đúng người và công cụ thực hiện
>   kiểm thử, đối chiếu với AI-LOG.
> - Đính chính bằng chứng H1, H2 và các SHA kiểm #105.
> - BACKEND và SAR ghi đủ giới hạn Google Calendar
>   theo review #96. Tách bằng chứng kiểm tay cũ
>   khỏi kết quả chưa xác minh trên SHA cuối.
>
> Rà thêm các run CI còn thiếu và tên model
> không thống nhất giữa brief và AI-LOG.
> Chỉ đính chính khi có bằng chứng, dùng Update
> theo §8, không viết lại lịch sử.
>
> Giữ nguyên bằng chứng V6 cũ.
> Chưa chốt tổng điểm hoặc nhận V6 cuối đã đạt.
>
> Ghi brief trước, AI-LOG sau.
> Chạy check, kiểm link, diff và CI.
> Commit/push vào #106, trả lời review,
> nhờ Hằng kiểm lại và approve.
>
> Không sửa source, test, seed, checker hoặc workflow.
> Không tự merge.
>
> Báo kết quả và gửi prompt cho việc tiếp theo.
