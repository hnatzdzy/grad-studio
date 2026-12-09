### 2026-12-09 20:42 — Yến — Publish reviewed bookings admin work to draft PR

Tool: OpenAI Codex (gpt-6.1-sol)

Mình đồng ý push luồng A lên PR #77 đã mở, không mở PR mới. Vy đã yêu cầu push dù CI còn đỏ ở bước mock PA#3 (runner thay #80 nằm trong #84 của Hằng, chưa merge). Claude Code đã kiểm lại FX vòng 9 ở `7ecfca6`: mọi ý đã sửa, không có yêu cầu sửa trước push (`D:\Temp\gs-yen-review-out\vong-9-lai\REVIEW-A.md`).

- Kiểm đầu nhánh vẫn là `7ecfca6`; khác thì dừng và báo.
- Commit nguyên văn cặp log review của lượt kiểm lại trong `D:\Temp\gs-yen-review-out\vong-9-lai\A\` vào `docs/brief/entries/pa4/` và `docs/ai-log/entries/pa4/` (bỏ tiền tố `brief-` và `ai-log-`).
- Fetch rồi merge `origin/main` mới nhất vào nhánh bằng merge commit (không rebase). Xung đột thì giữ dòng của cả hai bên. **Không** merge `origin/hang/pa4-staff-gallery-api` vào nhánh này và chưa import `server/src/services/costume-extras.js`: file đó chỉ có trên #84 (`260cad4`); kéo nhánh của Hằng vào sẽ đưa cả #84 vào #77. Việc import để phần sau.
- Thêm brief và AI-LOG cho lượt này.
- Chạy lại **toàn bộ** điều kiện mở PR trong Ràng buộc chung trên commit cuối, rồi gửi mình bảng: lệnh, kết quả thật, đạt hay không. Ngoại lệ duy nhất là bước mock PA#3 của CI với runner cũ: chạy `node checks/run-mock-contract.mjs` như CI, ghi số đạt và danh sách ví dụ đỏ, xác nhận vẫn là 39 FAIL như ở `7ecfca6` (2 ở `bookings-admin.md`, 37 lan sang file sau trong cùng chuỗi mock). Danh sách khác đi thì dừng và báo. Mọi mục khác đạt mới push thường; một mục khác chưa đạt thì dừng và báo.
- Sau push, đọc CI thật: job nào đỏ, ở bước nào, có đúng như trên không. Không nói CI xanh khi chưa thấy.
- Sửa mô tả PR (tiếng Anh) cho đúng hiện trạng:
  - PO 39 và PO 36 phía tạo booking, thứ tự commit contract → test → code kèm SHA, các vòng review 6–9 và lượt kiểm lại FX 9, kết quả test và contract-check;
  - một test đã commit bị thay ở `0d75e5e` (danh sách cũng có `lateReceipt` để giữ test cũ `5ddacdc`; Yến duyệt; contract đổi trước ở `c3b18ce`);
  - test PO 36 `04bf24c` commit trước review, đã qua CR vòng 9-A; test hồi quy thứ tự lỗi và fallback ở `9506635`;
  - quy tắc `extras` khi chỉ đổi trang phục, theo thỏa thuận với Hằng 9/12. Mục "Still open before merge": thay ý chờ hash `costume-extras.js` bằng: Hằng đã nối `invalidateProposalForRequest` với `COSTUME_EXTRAS` vào `sendMessage` của #84 ở `260cad4` (cùng transaction, trước khi ghi yêu cầu); #77 phải merge cùng hoặc sau #84 ở commit đó; race giữa yêu cầu khách thật và tạo booking Admin thật còn phải kiểm sau khi ghép;
  - CI đỏ ở bước mock vì runner cũ; phụ thuộc #84 và cách ghép với #84 (theo Vy chốt).
- Viết **một bình luận mới** cho Vy bằng tiếng Việt (bình luận trả lời số FAIL đã có ở `7552302991`, không lặp lại): đã push những gì, đầu nhánh, CI đỏ ở đâu và vì sao, A-3 đã có phía Hằng ở `260cad4`. Mời Vy review. Giữ Draft.
- Trong cùng bình luận đó, thêm nguyên câu này (kết quả chạy thử ghép 9/12 tối, `D:\Temp\gs-yen-review-out\vong-int\REVIEW.md`): "Đã chạy thử ghép với #84 + main + #78 + #79: 27 ví dụ phụ thuộc Yến đều qua, còn đỏ chỉ do UPLOAD_DIR và gallery:442."
- Gửi mình link và SHA ngay sau khi push.
