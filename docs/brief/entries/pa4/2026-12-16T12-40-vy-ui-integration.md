### 2026-12-16 12:40 — Vy — Check the UI changes against the merged Calendar and catalogue contracts

- **Tool:** Codex, GPT-6.
- **Request:**

> Tiếp tục PR #98, nhánh vy/ui-polish.
> Đọc AGENTS.md và cập nhật main mới nhất
> bằng merge commit, không rebase.
>
> Rà toàn bộ thay đổi giao diện trên #98,
> bao gồm đăng nhập Google, autofill, lỗi biểu mẫu,
> header khách, chuyển hướng đăng nhập, biên nhận A5,
> thẻ yêu cầu khách và checkbox trang điểm.
>
> Kiểm tương thích với Google Calendar #96
> và contract catalogue sau #105.
> Rà lỗi tràn giao diện khi phóng chữ 200%.
>
> Giữ nguyên các giao diện đã duyệt.
> Nếu phát hiện lỗi thì báo phương án trước khi sửa.
>
> Ghi brief trước, AI-LOG sau.
> Chạy check, build, server tests, mock tests,
> strict contract và kiểm 360/768/1280, 200%.
> Không sửa checker, seed hoặc workflow.
>
> Cập nhật mô tả PR, commit/push, theo dõi CI.
> Nếu đủ điều kiện thì chuyển Ready và nhờ Hằng
> review, approve và merge theo AGENTS.md §7.
> Không tự merge.
>
> Báo kết quả và gửi prompt cho việc tiếp theo.
