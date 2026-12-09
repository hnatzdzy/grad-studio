### 2026-12-08 14:41 — Yến — Review of F4 admin conversation test fixes

Tool: Claude Code, Claude Opus 5.5. One round-two review prompt covered the three lanes of WG-24 (bookings admin, F4 admin conversations, R9 reminder mail) after Codex's round-one fixes; this entry records it for the F4 admin conversations lane. The standing constraint block of round one applied unchanged and is copied below.

```text
Đã sửa lỗi, hãy check review lại lần nữa
```

```text
Ràng buộc chung cho lượt review này:

* Bạn chỉ review, không sửa code của Codex. Đọc trước `AGENTS.md`, brief chuẩn của server `docs/brief/entries/pa4/2026-12-04T15-31-vy-server-standing-brief.md`, `docs/team/KE-HOACH.md` §10, `server/README.md` và đề `docs/requires/PA4-rubric-express-back-end.md` (tiêu chí 1, 2, 6, 7, 10).
* Không chạy lệnh nào ghi vào worktree của Codex (`D:\Temp\gs-yen-bookings`, `D:\Temp\gs-yen-f4`, `D:\Temp\gs-yen-r9`): chỉ đọc file và `git log`/`git diff`/`git show`. Để chạy, dùng worktree riêng `D:\Temp\gs-yen-cr` ở chế độ detached tại SHA đang review (`git worktree add --detach`, hoặc `git checkout --detach <sha>` nếu đã có), `npm ci --ignore-scripts` trong `server/`, database `gradstudio_yen_cr_test` (test) và `gradstudio_yen_cr` (chạy thử), cổng 3201, `server/.env` riêng không commit. Test chưa commit thì chép file test từ worktree của Codex sang worktree của bạn để chạy. Docker và container: dùng chung như Codex, tự mở nếu tắt, không xóa hay dừng container, không đụng database của luồng khác.
* Không commit, không push, không bình luận trên GitHub. Mọi kết quả ghi vào `D:\Temp\gs-yen-review-out\vong-<n>\`.
* Kiểm theo bằng chứng, tự chạy chứ không tin báo cáo của Codex: `npm test`, `contract-check --only <file>` (cả `--strict-values`) trên server mới seed, request HTTP tay cho từng ca sai của luật, S1 (chuỗi `' OR '1'='1`, `'; DROP TABLE users; --`, `{"$ne": null}` ở mọi trường và query), S4 (customer2, staff3, linh gọi endpoint Admin; mọi lần là 401, 403 hoặc 404 và không có gì đổi), và màn A1–A4 bằng trình duyệt của bạn khi luồng có giao diện (server của bạn trên 3001 chỉ khi 3001 đang trống, `npm run dev` ở `client/`, đăng nhập Thảo, mở thẳng route và tải lại). Tắt mọi server bạn mở khi xong.
* Với test: mỗi test của luật có tên bắt đầu bằng mã luật, gửi HTTP thật, có yêu cầu phải thành công; chạy đỏ vì đúng lý do; mỗi kỳ vọng (mã lỗi, `code`, câu báo, trường) khớp contract, không đoán thêm hành vi contract không nói; không có ca nào sẽ phải sửa khi code đúng. Thiếu ca nào của luật, của contract hay của quyết định PO thì ghi rõ.
* Với code: đúng contract, gọi hàm dùng chung chứ không viết lại, mọi ghi dữ liệu nhiều bước trong giao dịch, truy vấn có tham số, không sửa test sau commit test, không đụng file ngoài phạm vi luồng, thứ tự commit đúng, AI-LOG khớp lịch sử thật.
* `REVIEW.md` viết tiếng Việt cho tôi đọc: SHA đã review của từng luồng, bảng đã chạy gì và kết quả thật, rồi từng phát hiện đánh số theo luồng (`A-1`, `B-2`…), mỗi phát hiện có mức (Chặn PR / Nên sửa / Ghi chú), file:dòng, bằng chứng (lệnh và kết quả), lý do theo contract, đề hoặc PO, cách sửa đề xuất. Cuối mỗi luồng có mục "Yêu cầu sửa cho Codex": danh sách ngắn, chỉ những gì cần sửa, viết để dán thẳng cho Codex. Luồng không có gì cần sửa thì ghi "Không có yêu cầu sửa". Phần chưa kiểm được và lý do ghi riêng. Không bịa.
* Log của chính lượt review, mỗi luồng được review một cặp file, đặt trong `D:\Temp\gs-yen-review-out\vong-<n>\<luồng>\`: `brief-<giờ>-yen-<việc>.md` (nội dung đúng mẫu file `docs/brief/entries/pa4/<giờ>-yen-<việc>.md`: heading `### YYYY-MM-DD HH:MM — Yến — Review of <việc>`, dòng `Tool:` đúng model, chép nguyên văn prompt này kèm khối ràng buộc) và `ai-log-<giờ>-yen-<việc>.md` (đúng mẫu entry AI-LOG, viết đầy đủ, tiếng Anh, Changed ghi "No code changed; findings in the review handed to Codex", Checks ghi đúng những gì đã chạy). Giờ lấy từ đồng hồ, hai file cùng giờ. Codex sẽ commit nguyên văn hai file này.
* Báo tôi: đường dẫn `REVIEW.md`, số phát hiện theo mức của từng luồng, luồng nào sẵn sàng mở PR.
```
