### 2026-12-07 13:36 — Vy — Add bulk Admin locking and correct the GET test transport

Tool: OpenAI Codex (GPT-6.1).

> Bạn giúp mình đổi riêng cách gửi ca này sang node:http, giữ nguyên kỳ vọng 400 nhé. Ở trang F11 có thể lựa chọn nhiều tài khoản một lúc để khóa hoặc mở tài khoản. Các tùy chọn khóa mở để trên đầu, bộ lọc dịch sang phải. Khi rê vào dòng tài khoản thì hiện thao tác mở hoặc khóa như ảnh tham khảo Gmail.

Continue vy/f11-superadmin-api. The user explicitly approves correcting only the new GET-with-body test transport, retaining its 400 assertion and leaving shared helpers and other tests unchanged. Add one contracted atomic bulk-status API for Admin targets only, accessible only to Superadmin, with identical authorization for single-row actions. Existing JWT middleware must refuse locked Admins immediately, including existing tokens. Add visible-only selection, a bulk toolbar, right-aligned desktop filters and hover/focus row actions with permanently reachable mobile controls. Update the F11 mock to serve the new contract as well. No account deletion, role mutation, dependencies, seed changes, PR or merge. Write/commit the contract and new failing status tests before implementation; check, record true results, commit and push.
