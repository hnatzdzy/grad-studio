### 2026-12-12 16:34 — Hằng — Review lại hai bản sửa header khách trong PR #93

Tôi giao bạn review lại PR #93 sau khi Vy sửa hai finding của tôi, kiểm code/diff/evidence thật rồi đăng review COMMENT tiếng Việt, tag `@NhatVy177`, lịch sự và có cảm ơn. Quyền này tiếp tục phạm vi review #93 tôi đã giao; chưa cho phép Approve, Request changes, merge, push, resolve thread hoặc sửa PR. Không tự triển khai sửa tính năng.

## Đầu vào

- Đọc `../CODEX.md`, ưu tiên quy tắc bắt buộc từ 11/12, rồi `AGENTS.md`, `CLAUDE.md`; kiểm branch, HEAD, index và GitHub thực tế. Brief binary đang được commit riêng; không trộn quyết định binary vào kết luận sửa UI.
- Snapshot GitHub khi soạn: https://github.com/hnatzdzy/grad-studio/pull/93, head `36bfe80499bf604a9957a1ba89a8f059f8b5ed25`, base `1a01e62873d93edc6ba41e574c43bf34fecf96f9`, review request `TrucHang676`. Đường dẫn cũ `NhatVy177/grad-studio` hiện trả canonical URL `hnatzdzy/grad-studio`; xác minh repo identity khi dùng API, không nhầm repo khác.
- Đọc comment Vy `7645665267`, review trước `6310333105` và hai inline `4896657312`, `4896657316`. Hồ sơ local đã commit: `checks/pr-follow-up-20261212.md`, thư mục cùng tên và AI-LOG Claude lượt trước.
- Review delta từ `953a3c25` tới head hiện tại, đối chiếu đủ phần chịu ảnh hưởng. Vy nêu test đỏ `8b7dc787`, source `7bfc499d`, chỉnh điều kiện chờ Admin `4e260637`, evidence `36bfe804`, trong `checks/customer-header-review-20261212/`. Không mặc định mọi assertion giữ nguyên chỉ vì tác giả nói vậy.

## Nội dung cần xác minh

1. **Không dựng lại trang khi auth hoàn tất:** PublicLayout/header/main và trang K1–K3 giữ identity qua `/api/auth/me`; trang gói chỉ gọi request chi tiết một lần. Kiểm reload có/không token, đăng nhập/đăng xuất/đổi khách; phần notification khởi tạo đúng tài khoản mà không giữ read state hoặc warning của người trước. Đọc và thử lại probe cũ với control base nếu cần; không chỉ tin tổng 87/87.
2. **Popover và focus:** Tab/Shift+Tab ra ngoài đóng cả menu tài khoản và chuông, giữ focus ở đích mới; Escape bên trong đóng và trả focus đúng trigger. Kiểm chuyển giữa hai menu, click bên trong/bên ngoài, điều hướng, cleanup listeners và desktop/mobile. Không sửa bằng cách chặn Tab hoặc kéo focus ngược khi người dùng đã rời menu.
3. **Warning/read persistence:** lỗi ghi read vẫn điều hướng tới booking và hiện warning đúng khách; đọc một/tất cả, reload và đổi tài khoản không hồi quy. API/migration/contract được Vy nói giữ nguyên: kiểm diff thật; nếu đúng thì không chạy lại toàn suite backend vô cớ.
4. **F9 và header:** đối chiếu chiều cao header thật, popover overlay và `useBarSticks.js` hiện có. Đọc lượt relay DB 75/83 và lượt PostgreSQL trực tiếp 86/86, riêng F9 52/52, giữ rõ thất bại/giới hạn từng lượt. Kiểm ca 768×850 gọi `focus()` vào ảnh cuối làm một phần nhãn dưới bar: xác định control, nhãn và vùng nhìn thấy, cách tái hiện bằng bàn phím so với programmatic focus; báo ảnh hưởng thật, không bỏ qua chỉ vì checkbox còn hiện, cũng không tự kết luận lỗi mới nếu thiếu bằng chứng. Không sửa source/hook của tôi.
5. **Test trước/sau:** đọc predicate, JSON, ảnh/HTML và raw logs. Xác minh 24/39 ở commit đỏ, 87/87 sau sửa; chỉnh wait Admin phải chỉ chờ auth/account thật, không đổi expectation, bỏ ca hay retry toàn test để xanh. Browser cảm ứng giả lập không thay điện thoại thật; Nu không thay kiểm accessibility thực tế.

## CI và binary

Run `48937717568` trên head này hiện hiển thị gates/backend FAILURE. Vy báo jobs chưa chạy do billing/spending limit. Đọc run/job annotations để xác minh; phân biệt lỗi hạ tầng trước thực thi với test FAIL. Không gọi hai jobs là xanh, không suy nguyên nhân binary cho run chưa chạy, không dùng CI `953a3c25` làm kết quả của head mới. Nếu không đủ quyền đọc annotation thì ghi chưa xác minh.

Không retry workflow, đổi cấu hình billing, checker, strict hoặc workflow trong lượt này. Binary và lựa chọn gate có brief riêng, chưa được chốt. Kết luận rõ hai finding UI đã sửa hay chưa và CI đầu vào còn thiếu gì; không tự Approve từ việc local xanh hoặc từ lời đề xuất ngoại lệ của Vy.

## Môi trường và quyền đăng

Web tôi đang kiểm tay phải giữ nguyên: mock `localhost:3001`, preview `127.0.0.1:4173`, build tạm `gradstudio-manual-cdea4283`. Không dừng/restart/chiếm port, đổi trạng thái hoặc tài khoản trên phiên đó. Nếu cần browser/build/probe, dùng bản sao/thư mục tạm và port riêng, không chạm `client/dist/`.

DB duy nhất được phép là `127.0.0.1:55437/gradstudio_test`, container `gradstudio-hang-pg17-test`, không reset song song hoặc dùng DB Vy. Nếu Docker tắt thì ghi giới hạn, chưa tự bật trong lượt này. Không gateway/SMTP thật, không in secret. Giữ nguyên 99 file dist, 360 PNG local và evidence cũ, hash đầu/cuối. Không chạy agent khác.

Trước đăng kiểm lại head, review/comment hiện có để tránh trùng. Head đổi thì đọc delta. Đăng một review COMMENT cập nhật đúng SHA, nêu finding nào đã sửa, còn lỗi nào, kiểm tự chạy và kết quả chỉ đọc. Nếu cần inline thì gắn đúng dòng hiện tại. Không thêm dòng ghi công AI/agent. Sau đăng đọc lại author, SHA, body và vị trí inline; báo URL thật. Nếu API lỗi, lưu lỗi/payload, không probe hoặc spam.

Viết report tiếng Anh riêng dưới `checks/` và evidence cần thiết; không rewrite hồ sơ trước. Bạn tự ghi AI-LOG thực tế bằng tiếng Anh với giờ từ đồng hồ, Request chỉ trỏ brief này và commit chứa nó, ghi đúng ai chạy gì. Không viết AI-LOG cho Codex. Chạy `npm run check`, syntax/whitespace phù hợp, nhớ Markdown bị ignore. Đề xuất nhóm file và commit message tiếng Anh, rồi dừng trước stage/commit/push để tôi review.
