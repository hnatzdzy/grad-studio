### 2026-12-09 13:58 — Yến — PO36 booking creation

Tool: OpenAI Codex (gpt-6.1-sol)

Việc mới của luồng A: A6-7, làm trọn PO 36 phía tạo booking trong một lượt (contract, test, code). Vẫn worktree `D:\Temp\gs-yen-bookings`, chưa push. Lượt này **không có review test trước khi commit**: Claude Code review cả luồng một lần sau khi bạn xong. Vì test đã commit thì không được sửa, bạn phải tự soát test kỹ ở bước 4.



Đọc trước trên `origin/main` (đã merge PR #82 của Vy): `docs/design/po36-conversation-core.md`, nhất là "Booking-side guard" và dòng của PR #77 trong bảng "Endpoint handoff reviewed on 9 December 2026"; `server/src/services/conversation-core.js` (`withBookableProposal`, `withConversationLock`, `invalidateProposalForRequest`); `server/test/R2-PO36-proposal-invalidation.test.js`; `docs/team/PO-DECISIONS.md` dòng 36.



Phần của mình:

- `POST /api/admin/bookings` tạo booking bên trong `withBookableProposal`, mọi đọc và ghi liên quan dùng `lockedCtx.db` và đề xuất đã khóa. Trong cùng callback vẫn kiểm nhân sự, giờ mở cửa, trùng lịch như hiện nay.
- Đề xuất `invalidated` thì 409 `INVALID_STATUS` `Khách đã gửi yêu cầu đổi giờ`, kiểm trước nhánh `NOT_AGREED`. Đề xuất chưa đồng ý vẫn 409 `NOT_AGREED` `Khách chưa đồng ý giờ đề xuất.`.
- Khách chỉ đổi trang phục: giờ đã chốt giữ nguyên, booking ghi `extras` của yêu cầu mới nhất (thêm hoặc bỏ trang phục), giá không đổi, không kiểm trùng theo trang phục.

Làm theo đúng thứ tự, mỗi bước một commit:

1. Brief. Merge `origin/main` vào nhánh bằng merge commit (không rebase), `npm test` toàn bộ thấy xanh rồi mới làm tiếp.
2. Sửa `docs/api/bookings-admin.md`: lỗi mới, câu báo, quy tắc `extras` khi chỉ đổi trang phục, dòng `## Changes`. Ví dụ chạy được trên seed mới.
3. Test mới, file mới, tên bắt đầu `R2 PO36`, HTTP thật cho mọi kiểm, mỗi test một yêu cầu phải thành công. Đưa đề xuất về `invalidated` bằng helper của Vy như adapter trong `R2-PO36-proposal-invalidation.test.js` (endpoint của Hằng chưa có trên `main`), ghi rõ lý do; không sửa helper. Các ca:
   1. Tạo từ hội thoại có đề xuất đã bị vô hiệu: 409 đúng câu, không có booking, hội thoại không đổi.
   2. Admin gửi đề xuất mới, khách đồng ý: tạo được 201.
   3. Vô hiệu và tạo cùng lúc, theo hai thứ tự như test của Vy: chỉ một trong hai kết quả hợp lệ, không có booking từ đề xuất đã vô hiệu.
   4. Chỉ thêm trang phục, rồi chỉ bỏ trang phục: vẫn tạo được với giờ cũ, giá cũ, `extras` đúng quy tắc trên.
   5. Thêm Trang điểm: đề xuất bị vô hiệu, tạo bị 409.
   6. S4: customer2, staff3, linh, superadmin gọi tạo booking bị 403, không có gì đổi.
4. **Tự soát test trước khi commit**, ghi từng mục và kết quả vào AI-LOG:
   - chạy file mới thấy đỏ đúng lý do, mọi test cũ vẫn xanh;
   - từng kỳ vọng khớp nguyên văn contract, PO 36 và helper của Vy (mã HTTP, `error.code`, câu báo, tên trường, số tiền, trạng thái);
   - không kỳ vọng nào sẽ sai khi code làm đúng; kỳ vọng nào contract không nói thì bỏ hoặc hỏi mình;
   - không mâu thuẫn với test đã commit nào chạm `POST /api/admin/bookings` (đọc test R2 cũ và `5ddacdc`, chạy toàn bộ);
   - còn nghi ngờ ở bất kỳ mục nào thì **dừng và hỏi mình, chưa commit**. Hết nghi ngờ mới commit test (đỏ).
5. Code để test xanh, không sửa test. Nếu màn tạo booking chưa hiện câu báo 409 của API thì sửa, commit giao diện riêng; đã hiện rồi thì không đổi.
6. Chạy `npm test`, `contract-check --only bookings-admin.md --strict-values` trên seed mới, `npm run check`, `npm run build`; checkout commit test thấy đỏ, đầu nhánh thấy xanh. Thử màn bằng Thảo trên 3001 với hội thoại có đề xuất bị vô hiệu: không tạo được booking và thấy đúng câu báo.
7. AI-LOG. Gửi mình: SHA từng commit, tên test, kết quả đỏ rồi xanh, bảng tự soát ở bước 4, chỗ tài liệu của Vy hay PO chưa rõ. Chưa push.
