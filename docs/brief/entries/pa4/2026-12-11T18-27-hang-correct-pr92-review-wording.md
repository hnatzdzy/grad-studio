### 2026-12-11 18:27 — Hằng — Correct the PR #92 review wording and integration proposal

## Request

Tôi giao bạn chỉnh hồ sơ review #92 trước khi tôi duyệt commit và phản hồi Yến/Vy. Nội dung hai test không có lỗi chặn theo review hiện tại; lượt này sửa cách dẫn rubric và điều kiện phối hợp, không sửa test hoặc sản phẩm. Đọc CODEX.md, AGENTS.md và brief review gốc `docs/brief/entries/pa4/2026-12-11T18-06-hang-review-r9-admin-http-pr92.md` tại `359558e`.

Không gọi agent khác. Snapshot local trước commit brief: branch `hang/pa4-staff-gallery-api`, HEAD `359558e9b6d15a1b20561a693faf407dedd1f717`; tracked tree/index sạch. Ba file hồ sơ untracked: `checks/pr92-r9-admin-http-review-20261211.md`, `checks/pr92-r9-admin-http-review-20261211/reply-draft.md`, `docs/ai-log/entries/pa4/2026-12-11T18-21-hang-review-r9-admin-http-pr92.md`. Giữ 360 PNG local và `client/dist/` nguyên byte/hash. Brief này phải commit trước khi giao bạn; kiểm trạng thái thực tế lúc bắt đầu.

## Corrections

1. **Rubric đúng là tiêu chí 7 — Tests**, không phải criterion/mục 6. Tiêu chí 6 là S1–S5. Sửa dẫn chiếu trong report và draft; trong Claude AI-LOG giữ lịch sử, thêm dòng Update có clock Asia/Saigon nêu đính chính. Không viết/dự thảo Codex AI-LOG.
2. **Phân biệt coverage bổ sung với test-first của rule.** Không suy từ `c614acb` xanh ngay thành vi phạm đã xác minh hoặc điều kiện bắt buộc phải chốt trước khi nhận coverage. Ghi đây là hai test tích hợp bổ sung trên implementation đã có, không có source fix mới. R9 có commit test gốc `4b12534` trước implementation `530fed3`; Codex đã đối chiếu ancestry và file `server/src/services/reminder-mail.js` còn chưa có ở `4b12534`, chưa tự replay old commit. Đây là evidence lịch sử, không thay bằng lời đã chạy old tree.
   - Có thể đề xuất BACKEND.md dẫn cả commit gốc lẫn coverage mới để reviewer theo dõi, nhưng gọi đúng là đề xuất bổ sung traceability. Không khẳng định chỉ dẫn hai SHA là đủ bảo đảm điểm test-first, vì rubric còn yêu cầu HTTP/success control và replay đúng lý do. Nếu còn nghi vấn về cách chấm coverage thêm sau, nêu là câu hỏi cần xác nhận, không là lỗi đã chứng minh của Yến.
   - Không yêu cầu làm test đỏ giả, bỏ/nới assertion, đổi tên để tránh rule ID, hoặc sửa/rewrite lịch sử. Không cần rerun DB/full suite để sửa wording.
3. **Bỏ điều kiện tự đặt cho Ready và merge.** Report/draft đang nói Yến chuyển Ready khi nhóm chấp nhận binary rồi merge vào #84. Chưa có quyết định chấp nhận ngoại lệ hoặc quyền merge mới nào ở lượt này. Viết rõ: reviewer chính Yến nhờ là Vy; việc chuyển Ready thuộc tác giả/quy trình nhóm; tích hợp local, push, merge GitHub và xử lý binary là các quyết định riêng của tôi/nhóm, chưa thực hiện. Giữ CI backend FAIL thật, không suy “chấp nhận lỗi nền” là CI xanh hoặc được merge. Không biến một đề xuất không chặn thành điều kiện bắt buộc mới.
4. Hai góp ý readability (lý do hủy GS-1024 trong ca đổi giờ) và optional account channel vẫn ghi không chặn. Không yêu cầu sửa test đã commit hoặc tự thêm assertion trong lượt chỉnh hồ sơ này; nếu cần thay đổi test phải có owner xác nhận và kiểm đúng quy tắc repo. Giữ phân biệt CLI/SMTP receiver test local với Mailpit/human delivery.

Report thêm dated correction section chỉ rõ phát biểu nào được thay thế; draft chưa đăng có thể viết lại gọn. AI-LOG chỉ thêm Update đúng thực tế với Request trỏ brief này và commit chứa brief. Không xóa lịch sử hoặc ghi Codex đã chạy R9/old-source tests.

## Preserve the verified conclusions and stop

Head #92 lúc Codex kiểm vẫn `d2b300784afcca776de32928e439c11d7c8dc30e`, base `1a01e62`, đã chứa đầy đủ published #84. Hai test HTTP/SMTP, CI 682/682 và binary `gallery.md:443` vẫn giữ kết quả/phạm vi cũ. Không áp vấn đề base của #91 sang #92. Nếu đọc mới thấy head thay đổi, ghi riêng trước khi kết luận mới; không tự merge hoặc đăng review.

Draft phản hồi tiếng Việt tag @liberosis121 và @NhatVy177, lịch sự/có cảm ơn, chỉ phản ánh review thật và các mục không chặn đã hiệu chỉnh. Chưa đăng. Không Approve, Request changes, resolve thread, sửa PR/Draft hoặc push.

Chạy `npm run check` và kiểm whitespace cho cả ba file untracked (git diff thông thường không kiểm chúng); nếu dùng Prettier cho Markdown, ghi rõ repo có `*.md` trong `.prettierignore`, không nhận ignored check là format validation thực sự. Có thể dùng lệnh override ignore cho riêng hồ sơ nếu cần, không sửa config toàn repo.

Bàn giao đúng ba file hồ sơ đã đính chính, đoạn sửa cụ thể, checks tự chạy và đề xuất commit `Record the PR 92 Admin HTTP reminder coverage review`. Dừng trước stage/commit/push. Không source/test/helper/contract/checker/DB hoặc GitHub mutation trong lượt này.
