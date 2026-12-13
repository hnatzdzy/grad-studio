### 2026-12-11 00:20 — Hằng — Correct the PR #90 review publication record

## Request and scope

Tôi yêu cầu bạn đính chính hai điểm không nhất quán trong hồ sơ review PR #90. Bạn đối chiếu lịch sử thao tác thật của phiên review trước; không tạo thêm lần thử đăng để kiểm tra lại lỗi. Lượt này chỉ sửa hồ sơ local và ghi nhận công việc thực tế, chưa thử đăng lại review. Quyền COMMENT tôi đã cấp trước đây vẫn giữ nguyên; việc thử lại để sau khi hồ sơ được kiểm.

Đọc CODEX.md ở workspace cha, AGENTS.md và brief review gốc `docs/brief/entries/pa4/2026-12-11T00-06-hang-review-backend-docs-pr90.md` tại commit `75cce910ea7dafd460cd0d00cd054dbaed5308ab`. Không gọi thêm agent.

## Starting evidence

- Local branch `hang/pa4-staff-gallery-api`, HEAD `75cce910ea7dafd460cd0d00cd054dbaed5308ab` khi Codex kiểm trước khi viết brief này. Brief này phải được commit trước khi giao bạn; kiểm HEAD thực tế khi bắt đầu.
- Hồ sơ review đang untracked: `checks/pr90-backend-docs-review-20261211.md`, `checks/pr90-backend-docs-review-20261211/review.json`, `checks/pr90-backend-docs-review-20261211/review-body.md` và `docs/ai-log/entries/pa4/2026-12-11T00-09-hang-review-backend-docs-pr90.md`. Giữ các file này để đính chính, không xóa hoặc ghi đè hồ sơ bằng bản dựng lại từ trí nhớ.
- Codex đã đọc source của PR và hai log CI được trích: cả hai báo `gallery.md:443`; run `48599046029` có server 652/652, PA4 13/14 file và backend FAILURE. Đây là kết quả CI được đọc lại, không phải test Codex chạy mới. Không giao review lại toàn bộ PR hoặc chạy lại suite.
- Lần Codex đọc GitHub gần nhất: head `8bfd59cd6dbe5cc9d8ecb7390a428346689feaa3`, base `7d945ffed266e9f2ed2a0d7e9045bf84a65113a7`; chưa có review, inline review comment hoặc issue comment. Đây là snapshot, không bảo đảm trạng thái tương lai.
- Codex kiểm ba inline comment trong JSON, summary khớp `review-body.md` và Prettier của bốn file hồ sơ đạt. Không suy ra lỗi HTTP 500 đã được Codex tái hiện.

## Required corrections

1. Trong report, mục **Who** ghi “posted from Hằng's GitHub account” trong khi **Publication** ghi chưa đăng. Sửa mô tả hiện trạng để nói rõ đã review/chuẩn bị nội dung nhưng chưa đăng được, chưa có URL. Giữ đúng người/tool đã thực hiện. Không biến các lần thử thất bại thành thao tác đăng thành công.
2. Phần **Publication** liệt kê bốn lần gửi payload đầy đủ, một pending, một probe, một GraphQL và một REST cuối: cộng thành tám lần. Bàn giao và AI-LOG lại nói sáu lần. Bạn đối chiếu transcript/tool history thực tế để xác định các mục có trùng hay không, phân biệt số lần gọi tool với số HTTP request nếu có retry tự động. Ghi cách đếm và bằng chứng đủ để người đọc hiểu; không tự chọn sáu hoặc tám. Nếu lịch sử không còn đủ để xác định, ghi rõ không xác minh được tổng chính xác, giữ các lỗi đã có bằng chứng và bỏ khẳng định tổng chưa chứng minh khỏi mô tả hiện trạng.

Bạn tự đính chính AI-LOG của Claude bằng dòng **Update** có ngày giờ thực tế theo Asia/Saigon, tuân thủ AGENTS.md §8 và `docs/ai-log/README.md`: giữ nguyên nội dung lịch sử, không viết lại hoặc xóa entry cũ để che mâu thuẫn. Dòng đính chính phải chỉ rõ phát biểu cũ nào cần sửa và kết quả đối chiếu thật. Report cũng ghi rõ lý do đính chính. Không sửa hoặc dự thảo AI-LOG cho Codex.

Giữ nguyên findings và hai file payload review trong lượt này. Nếu phát hiện một sai sót khác ảnh hưởng nội dung chuẩn bị đăng, báo riêng cùng bằng chứng trước khi sửa payload. Không khẳng định đã có URL, không đoán nguyên nhân lỗi GitHub và không nhận kiểm tra của người khác là bạn tự chạy.

## Boundaries and verification

- Không đăng review/comment hoặc probe; không Approve, Request changes, merge, push hay sửa PR. Không sửa source sản phẩm, source của Vy/Yến, checker, runner, contract hoặc CI.
- Không checkout, reset, stash, amend hoặc rebase. Không chạy smoke, reseed, DB, gateway, SMTP hay browser. Không tạo worktree hoặc công việc song song.
- Giữ nguyên `client/dist/`; so danh sách/hash đầu và cuối bằng cùng cách tính. Không so aggregate hash khác thuật toán rồi kết luận file thay đổi. Không in secret hoặc private environment.
- Chạy Prettier cho file hồ sơ sửa, `npm run check` và kiểm whitespace cho đúng nội dung bàn giao. Lưu ý `git diff --check` thông thường không kiểm nội dung file untracked: dùng cách kiểm được các file đó mà không stage. Ghi đúng lệnh/kết quả bạn tự chạy.

## Handover and stop

Bàn giao diff/nội dung đính chính cụ thể, bằng chứng/cách đếm số lần thử đăng hoặc giới hạn không xác minh được, các file thay đổi và kết quả kiểm tra thực tế. Xác nhận hai file payload và `client/dist/` giữ nguyên. Bạn tự ghi nhận công việc thực tế của Claude; Request của phần ghi nhận lượt này chỉ trỏ brief này và commit chứa brief, không chép lại hội thoại.

Dừng trước stage, commit và push. Tôi sẽ kiểm hồ sơ trước khi duyệt commit hồ sơ; lượt này không bao gồm thử đăng lại review.
