### 2026-12-14 01:45 — Vy — Calendar upgrade and recovery guide

- **Tool:** OpenAI Codex, GPT-6.
- **Request:**

> Tiếp tục PR #96, xử lý nhận xét tài liệu mới nhất
> của Hằng trên dcb5e35a.
>
> Cập nhật migration 014–016, retry 403 rate limit
> và hướng xử lý dữ liệu cũ chuyển sang attention.
>
> Rà khả năng tích hợp với main và #97.
> Không thay đổi nghiệp vụ đã đạt.
>
> Ghi brief, AI-LOG, chạy check, commit và push.
> Nhờ Hằng review lại. Không tự merge.

[Review on #96](https://github.com/hnatzdzy/grad-studio/pull/96#discussion_r4904912305). Check the guide against the existing migrations, worker and HTTP contract. Inspect potential conflicts without merging branches.
