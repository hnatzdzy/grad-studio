### 2026-12-08 15:24 — Vy — Repair shared validation and reminder replacement

Tool: OpenAI Codex, GPT-6 family; exact deployment identifier not exposed.

> Đọc AGENTS.md, kế hoạch §10 và PO-DECISIONS mới nhất.
>
> Sửa phần dùng chung của Vy:
> - error.js: URL không giải mã được trả 400 VALIDATION_FAILED.
> - reminder-schedule.js: thay cả nhắc Chưa gửi và Gửi lỗi khi đổi giờ/hủy; giữ nhắc Đã gửi.
> - Rà ví dụ GS-1024 trong reminders.md để chạy độc lập trên seed mới.
> - Bổ sung ca S4 customer2 trên /api/conversations vào file test S4.
> - Đo toàn bộ npm test với Node 22, 1 CPU, 1 GB; yêu cầu dưới 5 phút.
>
> Ghi brief trước khi sửa. Contract đổi thì commit trước code; viết và commit test đỏ trước triển khai, không hạ kỳ vọng test. Không thêm dependency hoặc sửa phần đồng đội. Chạy kiểm tra liên quan, ghi AI-LOG bằng kết quả thật. Làm hết rồi commit, push và báo phần đạt/chưa đạt. Chưa tạo PR, không tự merge.

Use the isolated branch `vy/shared-helper-regressions`, based on F7 commit `0246fd0` (PR #76 is still open), without altering the user's working copies or demo databases. Read the current repository AGENTS.md, plan §10 and PO decisions 30–36. Commit this brief before adding tests. Add real HTTP regression coverage for malformed route encodings and reminder visibility after rescheduling/cancellation, preserving sent history and idempotence. Commit the observed failing regressions before implementation. Unexpected application errors must still be 500 INTERNAL.

The existing reminders contract already uses GS-1020 on a fresh seed and explains GS-1024's verified-deposit prerequisite. Recheck its examples without changing them unless an actual contract defect is found; any necessary contract change precedes tests/code in its own commit. Keep the separate booking `mode=error` example unchanged.

Add customer2 ownership cases in `server/test/S4-ownership.test.js` with successful owner controls, exact contract denials and unchanged database assertions. Customer conversation endpoints are not registered on this base, and the fetched teammate branches do not provide that implementation. Record those tests as genuinely red pending Hằng's API; do not add stub routes, skip tests, weaken expectations or implement her feature.

Run all server tests, including the pending conversation cases, and all root tests using cached Node 22 in Docker with one CPU and 1 GiB memory. Use a new PostgreSQL 17 test container/database, report versions, limits, elapsed times, exit status and genuine failures. Record results in a new AI-LOG entry, commit each part after `npm run check`, and push the branch. Do not create a PR, merge, rewrite pushed history, add dependencies or change teammate feature code.
