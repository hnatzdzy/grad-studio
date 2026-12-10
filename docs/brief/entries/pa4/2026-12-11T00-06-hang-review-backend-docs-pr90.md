### 2026-12-11 00:06 — Hằng — Review PR #90 and publish a Vietnamese comment for Vy

## Request and authorization

Bạn review PR https://github.com/NhatVy177/grad-studio/pull/90 bằng diff, code và bằng chứng thật, rồi đăng một GitHub review dạng **COMMENT**, viết tiếng Việt và tag **@NhatVy177** trong phần tổng kết. Hằng đã yêu cầu rõ việc đăng review; bạn được đăng kết quả review sau khi kiểm chứng, không cần hỏi lại quyền đăng. Không Approve, Request changes, merge, đổi base/Draft, sửa mô tả PR hoặc push code lên bất kỳ nhánh nào.

Đọc CODEX.md ở workspace cha và AGENTS.md trước. Không gọi thêm agent. Bạn không triển khai tính năng hoặc sửa tài liệu/source của Vy trong lượt review này. Không thêm dòng Created by agent, AI co-author hoặc sign-off vào review hay commit message.

## Pinned target and local state

- PR #90: Refresh backend documentation with verified integration and sandbox scope; tác giả NhatVy177; OPEN, không Draft khi Codex đọc metadata.
- Head: **8bfd59cd6dbe5cc9d8ecb7390a428346689feaa3**, nhánh vy/backend-docs-refresh.
- Base: hang/pa4-staff-gallery-api tại **7d945ffed266e9f2ed2a0d7e9045bf84a65113a7**.
- Ba commit của PR: f2d6be253a533bce1a669a52772b71fcd5de31e9, a6bdb340a0757b7ef30b4f478518fe86b1d9bb5c, 8bfd59cd6dbe5cc9d8ecb7390a428346689feaa3.
- Workspace chính: D:/BaiTapKi1Nam4/Web/Project/grad-studio, branch hang/pa4-staff-gallery-api, HEAD trước commit brief **79ea6c01d55063579bac24629389b3e061ed0857**. Tracked tree/index sạch, không MERGE_HEAD, chỉ client/dist/ untracked. Brief phải được Codex commit trước khi giao bạn.
- Local đã có các commit verification/CSS mới sau published base. Không gán kết quả của PR #90 hoặc CI trên 7d945ff cho CSS mới. Không coi tài liệu pin một SHA cũ có chủ đích là sai chỉ vì local đã tiến thêm.
- Không checkout PR, merge, reset, stash, amend hoặc rebase. Đọc qua gh/Git objects; nếu cần export target để kiểm tra, dùng thư mục tạm ngoài repo, không đổi working tree. Không tạo worktree hay agent song song.

Kiểm lại head/base và review/comment hiện có khi bắt đầu, rồi kiểm lại ngay trước khi đăng để tránh review nhầm SHA hoặc đăng trùng. Nếu head thay đổi, đọc đủ phần mới, cập nhật target/kết luận; nếu chưa thể hoàn tất review head mới thì báo rõ và dừng trước đăng kết luận cho bản cũ.

## Read all 13 changed files

- BACKEND.md.
- checks/backend-docs-20261210/: README.md, clock-tests.tap, contract-results.json, focused-tests.tap, pr84-review-tests.tap, root-tests.tap, smoke.json, smoke.mjs.
- docs/ai-log/entries/pa4/2026-12-10T23-12-vy-backend-docs-refresh.md và 2026-12-10T23-54-vy-backend-docs-pr.md.
- docs/brief/entries/pa4/2026-12-10T22-59-vy-backend-docs-refresh.md và 2026-12-10T23-51-vy-backend-docs-pr.md.

Lấy diff thật so với base, đọc full nội dung cần thiết tại target, không chỉ dựa mô tả PR/ảnh hoặc tóm tắt của Codex. Xác nhận danh sách file; nếu PR thay đổi thêm file phải review phần thêm trước khi kết luận.

## Questions the review must answer

1. **Phân biệt release và bằng chứng.** Đối chiếu main4239197, integration7d945ff, historical benchmark7503ebf/#88, S4aeffe7c cùng test riêng #89, và #87 chưa tích hợp. Kiểm ancestry khi câu chữ khẳng định đã có commit; không coi tài liệu nhắc một PR là đã merge PR đó. Kiểm các số 97/97, 224/224, 46/46, 652/652, 174/175 và 13/14 theo đúng transcript, SHA, môi trường và người chạy. Historical local-only wording được giữ thì dated owner note có đủ rõ, không mâu thuẫn với trạng thái hiện hành không?
2. **Phần thuộc Hằng.** Gallery/staff expiry phải dùng paymentExpired/gatewayDeadline, actual time sau khóa cho thao tác chờ khóa, read-time cho chỉ đọc; APP_NOW dùng hạn nghiệp vụ. Legacy VNPay fallback từ URL server đã xác thực, fixture chỉ mô phỏng shape cũ, không chứng minh có trên DB deploy. Settlement giữ received time trước khóa. #77 legacy extras và #86 focus guard đã ở published tree; không ghi còn thiếu chúng hoặc nhận browser evidence của Hằng là Vy/Claude tự chạy. Đọc code thật khi kiểm những mô tả này.
3. **Thanh toán/sandbox.** Phân biệt ZaloPay QR và VNPay nhập thẻ theo xác nhận người dùng, không suy ra VNPay QR, mọi nhánh gateway hay G1–G11 đạt. Kiểm trích dẫn trong brief có khớp câu kết luận. Thiếu tested SHA, payment/booking IDs và final app status phải còn là giới hạn; không yêu cầu hoặc in credentials. Hai đồng hồ và migration009/010 phải khớp code hiện hành.
4. **Setup và môi trường.** Đối chiếu package scripts, server/.env.example, cấu hình server, UPLOAD_DIR, auth, migrations và Vite proxy với lệnh trong BACKEND.md. Không đọc/in private .env. smoke.mjs reseed DB, kiểm suffix _test nhưng không pin host; cleanup dùng process group Linux. Kiểm README có nêu đúng giới hạn và các lệnh ứng dụng PowerShell có đúng không. Không chạy nguyên smoke.mjs trên Windows hoặc trên DB bất kỳ chỉ để làm review.
5. **CI và binary.** Lần Codex đọc metadata: run48599046029, gates149339781892 SUCCESS, backend149339782820 FAILURE. Bạn tự đọc log đúng head để xác định lỗi thật; không mặc định mọi backend FAIL đều binary chỉ vì run cũ như vậy. Ghi line gallery.md theo log thực tế, lưu ý mapping historical442/current443 thay vì kết luận sai do lệch một dòng. Không sửa checker/runner/API/contract, không bỏ strict hoặc chốt ngoại lệ thay môn học/nhóm. #84 và #90 chưa được phép merge trong lượt này.
6. **Ownership và hồ sơ.** Tài liệu có tách ghi chú cần Yến rà Admin reschedule/cancel DB/Node/legacy với lỗi HTTP đã tái hiện hay chưa? Có claim main hoặc integration đã đạt kiểm tay/browser/full sandbox ngoài bằng chứng không? Brief/AI-LOG có mô tả thực tế PR đã mở và đúng ai chạy không? Không nhận review/build/test của người khác làm kiểm tra mới của bạn.

## Verification scope

Đây là documentation/evidence review. Ưu tiên đọc source, manifests, raw transcripts, JSON và CI; không cần lặp full server/PA3/PA4/browser hoặc gọi gateway thật. Bạn có thể chạy syntax/format/lint cần thiết, ghi đúng cây và lệnh. Không chạy fixture/reseed hay script side effect nếu không cần để kết luận. Nếu thấy thiếu bằng chứng, nêu là chưa kiểm hoặc hỏi Vy trong review, không tự lấp bằng suy đoán.

Nếu thực sự cần DB để kiểm một finding, chỉ dùng 127.0.0.1:55437/gradstudio_test, container gradstudio-hang-pg17-test; kiểm process/session trước, chạy tuần tự, không đụng DB của Vy/deploy và không reset song song. Không gateway/SMTP/network sandbox thực. Không in token, secret, private environment hoặc dữ liệu nhạy cảm vào report/review. Giữ nguyên client/dist/ và so hash đầu/cuối; chỉ dọn tài nguyên tạm bạn tạo.

## Publish the review

- Viết tiếng Việt, lịch sự, rõ, có lời cảm ơn Vy. Mở đầu tag @NhatVy177 và nêu SHA đang review.
- Findings có mức độ, file/dòng tại head, trigger hoặc câu chữ sai, bằng chứng và đề nghị cụ thể. Phân biệt lỗi thật, thiếu bằng chứng và nit. Không gán finding theo các gợi ý trên nếu code/log không chứng minh.
- Tổng kết nêu kết luận trong phạm vi review, kiểm nào bạn tự chạy, kiểm nào chỉ đọc của Vy/CI/Hằng, giới hạn và trạng thái binary. Nếu không thấy lỗi chặn thì nói đúng phạm vi, không hứa CI xanh hay tự Approve.
- Có thể dùng inline comments cho finding có vị trí rõ và một review summary duy nhất; không đăng cùng một finding trùng cả inline lẫn nhiều comment. Không tạo thêm issue hoặc nhắn ở PR khác.
- Dùng gh pr review 90 --repo NhatVy177/grad-studio --comment --body-file <file UTF-8 thực> hoặc API tương đương. Nếu dùng inline review phải gắn đúng commit_id và diff lines. Không dùng string shell nội suy body nhiều dòng.
- Đăng xong đọc lại review qua API, xác nhận nội dung/tag/SHA/trạng thái COMMENTED và lưu URL/id. Nếu tool bị từ chối quyền, ghi rõ chưa đăng, giữ body đã soạn; không báo đăng thành công khi chỉ mới lưu file.

## Local handover

- Report mới trong checks/, tên theo ngày clock thực tế: pr90-backend-docs-review-YYYYMMDD.md. Ghi target/base, findings, file đã đọc, lệnh tự chạy, CI run/job, kết luận, giới hạn và URL review đã đăng. Không lưu toàn bộ log trùng hàng nghìn dòng nếu chỉ cần trỏ nguồn/đoạn bằng chứng.
- Bạn tự ghi Claude AI-LOG thực tế theo clock Asia/Saigon, Request chỉ trỏ brief này và commit chứa brief. Ghi việc đăng review và ai chạy kiểm tra đúng thực tế; không viết Codex AI-LOG/draft, không sửa root logs hoặc logs:build.
- Chạy npm run check và git diff --check cho hồ sơ của bạn. Dừng trước stage/commit/push code. Bàn giao report/AI-LOG, findings, review URL thật và gợi ý nhóm file/English commit message ASCII. Chỉ hành động đăng review nêu trên đã được duyệt; không push nhánh79ea6c0/brief mới lên #84.
