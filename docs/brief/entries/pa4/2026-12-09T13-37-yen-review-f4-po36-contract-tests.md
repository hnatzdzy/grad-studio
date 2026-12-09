### 2026-12-09 13:37 — Yến — Review of F4 PO36 contract and tests

Tool: Claude Code, Claude Opus 5.5. Round-eight review of lane B (`yen/f4-conversations-admin` at `0d6e730`: brief `2ec0761`, main merge `6b95bf1`, contract `e8ebdfb`, AI-LOG `0d6e730`) and the uncommitted `server/test/conversations-admin-po36.test.js`. The prompt and its standing constraint block are copied below unchanged.

```text
Review vòng 8, luồng B `yen/f4-conversations-admin` sau B3 contract PO 36 đã commit và test chưa commit. Ghi vào `D:\Temp\gs-yen-review-out\vong-8\REVIEW-<A/B>.md`, log trong `vong-8\<A/B>\`. Worktree [B `D:\Temp\gs-yen-cr-b`, 3212 / A `D:\Temp\gs-yen-cr-a`, 3211]; kiểm reflog trước khi tin HEAD.
Đọc PO 36 (`docs/team/PO-DECISIONS.md` dòng 36), `docs/design/po36-conversation-core.md` (cả bảng bàn giao 9/12) và `conversation-core.js` trên `main`.
Kiểm contract:

* đủ chỗ PO và tài liệu của Vy đòi: trạng thái và lý do, hội thoại về `Đang tư vấn`, khóa tạo booking, đề xuất lại kể cả giờ cũ, giữ lịch sử, ngoại lệ chỉ đổi trang phục;
* tên trường và câu báo khớp helper;
* `## Changes` có dòng;
* ví dụ chạy được trên seed mới (`contract-check --only <file> --strict-values`) và không làm đỏ bước mock PA#3 của CI.

Kiểm test theo Mục kiểm khi review test (mục 7 file kế hoạch). Nhất là:

* cách đưa đề xuất về `invalidated` có dùng đúng helper của Vy trong cùng giao dịch với chèn yêu cầu không;
* ca hai thứ tự đồng thời (luồng A);
* ca chỉ đổi trang phục;
* test mới có mâu thuẫn với test đã commit nào của luồng không: chạy toàn bộ và đọc các test cũ chạm cùng endpoint, như bài học `5ddacdc` ở vòng 6.

Kết luận: commit test được chưa.
```

```text
Ràng buộc chung cho lượt review này:

- Bạn chỉ review, không sửa code của Codex. Đọc trước `AGENTS.md`, brief chuẩn của server `docs/brief/entries/pa4/2026-12-04T15-31-vy-server-standing-brief.md`, `docs/team/KE-HOACH.md` §10, `server/README.md` và đề `docs/requires/PA4-rubric-express-back-end.md` (tiêu chí 1, 2, 6, 7, 10).
- Không chạy lệnh nào ghi vào worktree của Codex (`D:\Temp\gs-yen-bookings`, `D:\Temp\gs-yen-f4`, `D:\Temp\gs-yen-r9`): chỉ đọc file và `git log`/`git diff`/`git show`. Để chạy, dùng worktree review riêng của luồng ở chế độ detached tại SHA đang review (A `D:\Temp\gs-yen-cr-a`, 3211, `gradstudio_yen_cra(_test)`; B `D:\Temp\gs-yen-cr-b`, 3212, `gradstudio_yen_crb(_test)`; C `D:\Temp\gs-yen-cr-r9`, 3209, `gradstudio_yen_cr9(_test)`), `npm ci --ignore-scripts` trong `server/`, `server/.env` riêng không commit; kiểm reflog trước khi tin HEAD. Test chưa commit thì chép file test từ worktree của Codex sang worktree của bạn để chạy. Docker và container: dùng chung như Codex, tự mở nếu tắt, không xóa hay dừng container, không đụng database của luồng khác.
- Không commit, không push, không bình luận trên GitHub. Mọi kết quả ghi vào `D:\Temp\gs-yen-review-out\vong-<n>\`.
- Kiểm theo bằng chứng, tự chạy chứ không tin báo cáo của Codex: `npm test`, `contract-check --only <file>` (cả `--strict-values`) trên server mới seed, request HTTP tay cho từng ca sai của luật, S1 (chuỗi `' OR '1'='1`, `'; DROP TABLE users; --`, `{"$ne": null}` ở mọi trường và query), S4 (customer2, staff3, linh gọi endpoint Admin; mọi lần là 401, 403 hoặc 404 và không có gì đổi), và màn bằng trình duyệt của bạn khi luồng có giao diện (server của bạn trên 3001 chỉ khi 3001 đang trống, `npm run dev` ở `client/`, đăng nhập Thảo, mở thẳng route và tải lại). Tắt mọi server bạn mở khi xong.
- Với test và code: theo mục 7 của file kế hoạch (Mục kiểm khi review test, Mục kiểm khi review code) nếu prompt nói tới; luôn kiểm test mới không mâu thuẫn với test đã commit.
- `REVIEW.md` viết tiếng Việt cho tôi đọc:
  - SHA đã review của từng luồng, bảng đã chạy gì và kết quả thật;
  - từng phát hiện đánh số theo luồng (`A-1`, `B-2`…), mỗi phát hiện có mức (Chặn PR / Nên sửa / Ghi chú), file:dòng, bằng chứng (lệnh và kết quả), lý do theo contract, đề hoặc PO, cách sửa đề xuất;
  - cuối mỗi luồng có mục **"Yêu cầu sửa cho Codex"**: danh sách ngắn, chỉ những gì cần sửa, viết để dán thẳng cho Codex. Luồng không có gì cần sửa thì ghi "Không có yêu cầu sửa";
  - phần chưa kiểm được và lý do ghi riêng. Không bịa.
- Log của chính lượt review: mỗi luồng được review có một cặp file trong `D:\Temp\gs-yen-review-out\vong-<n>\<luồng>\`, cùng giờ lấy từ đồng hồ. Codex sẽ commit nguyên văn hai file này.
  - `brief-<giờ>-yen-<việc>.md`: đúng mẫu `docs/brief/entries/pa4/`, heading `### YYYY-MM-DD HH:MM — Yến — Review of <việc>`, dòng `Tool:` đúng model, chép nguyên văn prompt kèm khối ràng buộc.
  - `ai-log-<giờ>-yen-<việc>.md`: đúng mẫu entry AI-LOG, viết đầy đủ, tiếng Anh, Changed ghi "No code changed; findings in the review handed to Codex", Checks ghi đúng những gì đã chạy.
- Báo tôi: đường dẫn `REVIEW.md`, số phát hiện theo mức của từng luồng, luồng nào sẵn sàng mở PR.

```
