### 2026-12-08 19:24 — Vy — Implement the shared PO36 proposal invalidation core

Tool: OpenAI Codex, GPT-6 family; exact deployment identifier not exposed.

> Làm phần schema/helper PO 36 của Vy trên nhánh riêng vy/po36-proposal-invalidation, không sửa nhánh PR #80.
>
> Đọc AGENTS.md, kế hoạch §10, PO-DECISIONS và contract PO 36 mới nhất của Hằng/Yến trước khi sửa.
>
> Theo quyết định đã chốt: thêm trạng thái proposal invalidated, giữ lịch sử đề xuất cũ. Đổi ngày/giờ/gói/số người hoặc nhu cầu trang điểm: vô hiệu hóa đề xuất pending hoặc accepted. Hội thoại chưa có booking về Đang tư vấn; giữ đề xuất hết hiệu lực để hiển thị lý do: “Khách đã gửi yêu cầu đổi giờ”. Chỉ thêm/bớt trang phục so với yêu cầu khách trước đó thì giữ lịch đã thỏa thuận; không so với giờ Admin đề xuất.
>
> Bổ sung migration và helper nguyên tử trong cùng transaction, khóa cùng dòng hội thoại với thao tác tạo booking. Nếu booking đã được tạo trước, không vô hiệu hóa lịch của nó. Đạt: giữ lịch sử; gọi lặp an toàn; rollback không để dữ liệu dở; hai thao tác chạy đồng thời không tạo booking bằng giờ đã hết hiệu lực. Kiểm cả pending, accepted và ngoại lệ trang phục.
>
> Không viết thay endpoint của Hằng/Yến. Ghi rõ cách gọi helper, khóa và lỗi trả về để hai bạn tích hợp. Nếu contract/chi tiết kỹ thuật còn thiếu thì báo đúng điểm thiếu, không tự đoán. Ghi brief trước; contract đổi thì commit trước code. Viết và commit test đỏ trước triển khai, giữ nguyên kỳ vọng. Không thêm dependency hoặc sửa test/seed để qua gate. Chạy check và test liên quan; ghi AI-LOG bằng kết quả thật. Commit, push và báo phần đạt/chưa đạt; chưa tạo PR, không tự merge.

The quote above preserves the user's requirements with line wrapping removed. Start from origin/main `6a0a1a1`, in a separate worktree and test database, without changing PR #80. Read the newest pushed customer/admin contracts and PR #77/#78/#80 comments: no PO36 technical contract is present. Vy confirmed in chat that Hằng has not sent it yet. Therefore define only Vy's internal helper contract, and explicitly leave public DTO mapping and endpoint integration unverified. Do not invent a public reason field or guess costume categories from names; accept server-owned explicit costume classification, conservatively invalidating other changed extras.

Commit the internal helper specification before tests/code. Add failing tests before migration/runtime implementation. Test actual PostgreSQL locking through isolated HTTP test adapters, with successful controls, rollback, idempotent invalidation, pending/accepted states and costume-only comparison against the latest customer request. Fix the shared lock's LEFT JOIN snapshot hazard by locking the conversation first and then reading its booking in a separate statement. Test both serialization orders against the booking guard; actual teammate endpoints remain untouched and need integration checks later. Record genuine results, run npm run check before every commit, commit and push. No PR or merge.
