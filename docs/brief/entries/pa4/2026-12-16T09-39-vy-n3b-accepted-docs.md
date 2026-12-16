### 2026-12-16 09:39 — Vy — Record N3b as an accepted PA#4 limitation in the Calendar sync documents

- **Tool:** Claude Code, Claude Opus 5.5.
- **Request:**

> Làm trên nhánh vy/google-calendar-invitations (PR #96). Chỉ sửa tài liệu.
>
> Bối cảnh: Hằng đã review #96 trên d027ba28f4bc1adfbaf812118fdb273eee363854 và
> chấp nhận N3b là giới hạn cho PA#4 (comment 7740221042). Vy cũng chấp nhận.
> Hằng nhờ sửa tài liệu cho thống nhất.
>
> Việc cần làm:
> 1. docs/api/calendar-sync.md và docs/team/google-calendar-sync.md: thay câu
>    "not yet accepted by the team" bằng giới hạn đã chấp nhận cho PA#4. Ghi ngày
>    15/12/2026 và chỉ hai người xác nhận là Vy và Hằng. Giữ rõ "chưa kiểm với
>    Google thật".
> 2. Cũng ở hai file đó: câu "đổi tài khoản thì lịch/event ở tài khoản cũ không
>    còn được cập nhật hoặc xóa" phải thêm ngoại lệ N3b, nêu cả cập nhật lẫn xóa.
> 3. Entry AI-LOG docs/ai-log/entries/pa4/2026-12-15T21-53-vy-merge-pr102.md đã
>    commit: giữ nguyên nội dung, chỉ thêm dòng Update có ngày giờ lấy từ date.
>
> Ràng buộc:
> - Không đổi server/, client/, test, seed, checker, runner, workflow.
> - Không đổi endpoint, field, status hay luật trong contract; chỉ đổi câu chữ N3b.
> - Thứ tự commit: brief nguyên văn prompt này, rồi commit contract riêng, rồi
>   commit hướng dẫn, rồi AI-LOG. Không amend, không force-push.
> - Không ghi secret. Không thêm Co-Authored-By.
>
> Cách kiểm xong: npm run check trước mỗi commit; git diff chỉ gồm hai file docs
> và các entry; chạy checker môn cho calendar-sync.md; chưa push, báo diff và
> lịch sử mới cho Vy kiểm. Sau khi push thì lấy SHA đầy đủ từ API và báo CI.
