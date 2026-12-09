### 2026-12-09 13:15 — Yến — F4 PO36 contract and tests

Tool: OpenAI Codex (gpt-6.1-sol)

Mình là Yến. Việc mới của luồng B: B3, PO 36 phía hội thoại Admin, phần contract + test. Vẫn worktree `D:\Temp\gs-yen-f4`, nhánh `yen/f4-conversations-admin`. PR #78 đang ở `97b54a5`, CI xanh, chờ Vy review lại: lượt này không push.

Đọc trước:

1. Trên `origin/main` (đã merge PR #82 của Vy): `docs/design/po36-conversation-core.md`, nhất là "Storage", "Request-side invalidation" và dòng của PR #78 trong bảng "Endpoint handoff reviewed on 9 December 2026". Đọc thêm `server/src/services/conversation-core.js` (`proposeTime`, `answerProposal`, `withConversationLock`, `invalidateProposalForRequest`) và `server/test/R2-PO36-proposal-invalidation.test.js`.
2. `docs/team/PO-DECISIONS.md` dòng 36.

Đã kiểm trên `main`:

- `proposeTime` không chặn khi đề xuất hiện tại là `invalidated`, nên Admin gửi đề xuất mới được mà không phải sửa hàm của Vy.
- Migration 009 thêm `proposals.status = 'invalidated'`, `invalidated_at`, `invalidation_reason` (luôn là `Khách đã gửi yêu cầu đổi giờ`).
- Hội thoại về `Đang tư vấn`; `current_proposal_id` vẫn trỏ vào đề xuất cũ cho tới khi Admin gửi đề xuất mới.
- `repositories/conversations-admin.js` hiện trả thẳng `p.status`, nên sau khi merge API sẽ lộ `invalidated` mà contract chưa nói.

Lượt này:

- Brief trước. Merge `origin/main` vào nhánh bằng merge commit (không rebase), chạy `npm test` toàn bộ thấy xanh rồi mới làm tiếp.
- Sửa `docs/api/conversations-admin.md`, commit riêng:
  - thêm giá trị `invalidated` cho `currentProposal.status` (và cho đề xuất trong lịch sử nếu DTO có trạng thái ở đó), kèm hai trường cho lý do và thời điểm. Đề xuất tên `invalidationReason`, `invalidatedAt` (+07:00), `null` khi chưa bị vô hiệu. Nếu thấy cách khác hợp hơn thì nêu lý do trong báo cáo trước khi commit;
  - bảng chuyển trạng thái thêm các dòng:
    - khách đổi yêu cầu (giờ, gói, số người, extras không phải trang phục): đề xuất `pending` hoặc `accepted` chuyển `invalidated`, hội thoại về `Đang tư vấn`;
    - chỉ đổi trang phục: giữ nguyên;
    - A1 khóa **Tạo booking** và nêu lý do;
    - Admin gửi đề xuất mới được (kể cả lại giờ cũ); đề xuất mới `pending`, khách phải đồng ý lại;
    - lịch sử tin và đề xuất cũ giữ nguyên;
  - ví dụ phải chạy được trên seed mới. Seed không có đề xuất bị vô hiệu thì ví dụ chỉ thêm hai trường `null`, ghi rõ trong báo cáo, không sửa seed. Thêm dòng `## Changes`.
- Test mới, file mới (không sửa test đã commit). Tên bắt đầu `R2 PO36` hoặc `F4 PO36`, gửi HTTP thật cho mọi kiểm, mỗi test có một yêu cầu phải thành công.
  - Đưa đề xuất về `invalidated` bằng `invalidateProposalForRequest` của Vy, trong `withConversationLock` với ctx của khách, cùng giao dịch với việc chèn message `bookingRequest` bằng SQL có tham số, giống adapter trong `R2-PO36-proposal-invalidation.test.js`.
  - Ghi rõ lý do là endpoint của Hằng chưa có trên `main`. Không sửa helper hay `conversation-core.js`.
  - Các ca:
    1. Đề xuất `accepted` (`conv-offer-accepted`) bị vô hiệu: GET chi tiết có status `invalidated`, đúng câu lý do, có thời điểm, hội thoại `Đang tư vấn`, `bookingCode` null, mọi tin cũ còn nguyên.
    2. Đề xuất `pending` (`conv-linh-pending`) bị vô hiệu: tương tự.
    3. Sau khi vô hiệu, POST đề xuất mới (một lần với giờ khác, một lần với đúng giờ cũ) được 201; `currentProposal` mới `pending`, đề xuất cũ vẫn trong lịch sử.
    4. Danh sách `GET /api/admin/conversations` cho thấy đúng trạng thái và trường mới của hội thoại đó.
    5. Chỉ đổi trang phục (`costumeExtras` do test truyền vào): đề xuất giữ nguyên status.
    6. S4 cho GET chi tiết của hội thoại đã vô hiệu: customer2, staff3, linh, superadmin bị 403, không token bị 401, không có gì đổi.
  - Kỳ vọng nào contract không nói thì đừng đoán: dừng và hỏi mình.
- Chạy file mới thấy đỏ đúng lý do (thiếu trường hoặc giá trị mới), test cũ vẫn xanh. Chạy `contract-check --only conversations-admin.md --strict-values` trên seed mới và `npm run check`.
- Ghi trong báo cáo: màn `/admin/hoi-thoai` (`ConversationsPage.jsx` chưa có nhãn cho `invalidated`) cần sửa gì để hiện lý do và khóa **Tạo booking**. Lượt này không sửa `client/`.
- Commit brief, merge, contract, AI-LOG. Để file test chưa commit, chờ Claude Code review vòng 8. Gửi mình: SHA, tên test, kết quả đỏ thật, tên trường đã chọn, chỗ nào tài liệu của Vy hay PO chưa rõ.

Ràng buộc chung giữ như mọi lượt:

- không sửa test, contract hay seed để cho qua;
- không sửa hàm dùng chung của Vy (`conversation-core.js`, `db.js`, `time.js`) hay `server/test/helpers/`;
- commit dưới tên mình, không dòng đồng tác giả; không rebase, amend, force push;
- test chỉ chạy trên `gradstudio_yen_f4_test`;
- tắt server Node đã mở; để nguyên Docker.
