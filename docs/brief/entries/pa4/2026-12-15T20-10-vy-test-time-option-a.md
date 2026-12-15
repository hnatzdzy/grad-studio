### 2026-12-15 20:10 — Vy — Speed up `npm test` with option (a): hash the demo password once

- **Tool:** Claude Code, Claude Opus 5.5.
- **Request:**

> Duyệt tối ưu thời gian npm test theo phương án A trước.
>
> Chỉ tối ưu việc băm mật khẩu demo lặp lại trong test.
> Giữ nguyên bcrypt cost 10, bảo mật thật, dữ liệu seed
> và tính độc lập của từng test.
>
> Đo trước và sau trên cùng môi trường Node 22,
> PostgreSQL 17, 1 CPU, 1 GB RAM, DB trống, offline.
>
> Nếu chưa đạt dưới 240 giây thì đề xuất chi tiết
> phương án B, giữ kiểm tra lệnh npm run reminders thật
> và báo Yến trước khi sửa phần R9.
>
> Chưa thực hiện C và D.
> Không bỏ test, sửa assertion, giảm bcrypt cost,
> thay checker, workflow hoặc luật chấm.
>
> Đọc AGENTS.md và rubric PA#4.
> Ghi brief trước, AI-LOG sau bằng kết quả thật.
> Chạy check, toàn bộ server tests và kiểm seed.
>
> Commit riêng, push chung #100, giữ Draft.
> Báo thời gian trước/sau và ảnh hưởng rubric.
> Không tự merge.
