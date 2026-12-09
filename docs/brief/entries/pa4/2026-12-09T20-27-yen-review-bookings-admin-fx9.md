### 2026-12-09 20:27 — Yến — Review of bookings Admin round-nine corrections

Tool: Claude Code, Claude Opus 5.5. Re-review of lane A (`yen/bookings-admin`) after Codex's FX9 turn, range `1960177..7ecfca6`, against the round-nine review `D:\Temp\gs-yen-review-out\vong-9\REVIEW-A.md`. The prompt as sent (with its `[sha]` placeholder unchanged) and the standing review constraint block from the personal plan are copied below unchanged.

```text
Codex đã sửa luồng A theo D:\Temp\gs-yen-review-out\vong-9\REVIEW-A.md, đầu nhánh hiện là [sha]. Đọc báo cáo của Codex trong AI-LOG lượt sửa, kiểm từng ý: đã sửa thật chưa (tự chạy lại ca đã nêu), ý Codex không nhận thì lý do có đúng không, sửa có làm hỏng gì khác không (npm test toàn bộ, contract-check của file luồng). Ghi kết quả vào D:\Temp\gs-yen-review-out\vong-9-lai\REVIEW-A.md cùng cách viết như lần trước, kèm cặp file log mới cho lượt này. Kết luận rõ luồng đã sẵn sàng mở PR chưa.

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
