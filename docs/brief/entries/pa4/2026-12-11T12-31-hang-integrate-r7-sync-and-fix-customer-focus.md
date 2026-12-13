### 2026-12-11 12:31 — Hằng — Integrate the R7 clock synchronization and fix customer gallery and hero focus

## Request and permissions

Tôi giao bạn ghép bản ổn định test R7 mới của Yến vào cây tích hợp local, kiểm lại server, rồi sửa hai lỗi bàn phím thuộc phần tôi: F-C focus ảnh F9 bị thanh đáy che và F-E chấm hero F1 nằm ngoài màn hình khi chữ lớn. Giữ nguyên evidence đỏ và tạo kết quả sau sửa riêng, đối chiếu bằng cùng checks.

Bạn được tạo **một merge commit local** cho đúng head #77 đã pin bên dưới, theo quy trình check trước commit. Source UI của lượt này và hồ sơ mới phải để chưa stage/commit khi bàn giao. Tôi chưa cho phép push, merge GitHub, Approve, sửa PR/base/Draft hoặc đăng thêm phản hồi. Tin gửi Vy/Yến chỉ soạn để tôi gửi, tag đúng @NhatVy177/@liberosis121, lịch sự và có cảm ơn.

Đọc CODEX.md ở workspace cha, AGENTS.md, brief tổng hợp `docs/brief/entries/pa4/2026-12-11T10-26-hang-complete-remaining-pa4-verification.md` tại `01944cf` và ba report PA4 mới. Không gọi agent khác hoặc tạo worktree/song song.

## Baseline and scope already completed

- Workspace `D:/BaiTapKi1Nam4/Web/Project/grad-studio`, branch `hang/pa4-staff-gallery-api`. Trước commit brief này HEAD `dd0aa3840263cca1344058e20c4fa7a8753ce852`; tracked tree/index sạch, chỉ `client/dist/` untracked. Brief này phải được commit trước khi giao bạn; kiểm HEAD/status thực tế lúc bắt đầu.
- #77 cũ `c0ce349`, #89 `8788605`, #90 `e63351b` và main `1ace55b` đã tích hợp qua `39035d2`, `04e1268`, `c03373b`, `5a9d40d`. Không merge lại các phần này hoặc giao review lại toàn bộ.
- Hồ sơ verification mới đã commit: `59c7cd5cd6777bc152b0981d58c6ce1cbb48950a` (381 evidence files, giữ cả 45 ảnh failure), `be4b811fc73b7cdfeb43c0b3073843182fce545b` (ba report), `dd0aa38` (Claude AI-LOG).
- Report: `checks/pa4-remaining-verification-20261211.md`; red evidence: `checks/pa4-remaining-verification-20261211/`. Matrix 431/447: F-C 5 cấu hình, F-E 1, F-D 10 (native date/time ring, cần người). Full server cũ vẫn **FAIL 679/680** trên cây trước bản đồng bộ test mới. Không xóa/relabel các kết quả đó.
- Published #84 gần nhất vẫn OPEN/Draft tại `7d945ff`, local chưa push. Binary strict `gallery.md:443` vẫn FAIL, chưa có exception. Nu/guard/khách/F9 acceptance, offline walk-through và các manual gaps giữ attribution/SHA gốc.

## A. Integrate Yến's exact synchronization update

Target #77: **`b325a1f9656019d697e04914a8fa3f7b0d46c5ab`**. Delta từ `c0ce349`: brief `1801e56994f9dd11eedca863221f01886dcb6595`, test `f3c80e8bd60cdcc873649425efb5d243d5f63a73`, hồ sơ `b325a1f`. Chỉ test đồng bộ và ba file brief/AI-LOG thay đổi; product source vẫn `8a4602e`.

Đọc phản hồi mới: https://github.com/NhatVy177/grad-studio/pull/77#issuecomment-7609312726. Yến cho phép rõ việc chỉnh riêng đồng bộ của test đã commit trong brief của Yến; không dùng quyền đó để sửa test/shared fixtures khác. Đối chiếu diff/head thật trước merge, nhất là timeout đơn điệu, giữ độ chính xác microsecond của deadline, điều kiện cả Node/PostgreSQL qua deadline, bằng chứng request bị chặn trước hạn và assertions HTTP/payment không bị nới.

Codex đã đọc CI run `48709448723` đúng `b325a1f`: server 673/673, gates SUCCESS, backend FAIL chỉ `gallery.md:443`, 13/14 file. Đây là CI trên nhánh Yến, không thay kết quả cây tích hợp có 680 tests. Raw local probe/repetition của Yến nằm ignored theo AI-LOG; số 30/30 và old-source 0/3 là Yến báo, chưa được Codex chạy lại. Không nhận đã tái hiện đúng assertion fail 679/680 trên máy tôi chỉ từ probe của Yến.

Kiểm lại metadata/remote head trước thao tác. Nếu remote có SHA mới ngoài scope hoặc target đã có trong local, báo và xử lý theo ancestry, không tự đổi sang tip chưa pin. Fetch được phép, không checkout/reset/stash/rebase/amend. Trước khi sửa UI hoặc tạo hồ sơ mới, merge đúng full SHA bằng `--no-ff --no-commit`, kiểm staged paths/blobs/parents/tree; chạy `npm run check` và staged whitespace ngay trước merge commit. Author thật Truc Hang, message tiếng Anh, không AI co-author/sign-off. Nếu conflict/check fail/delta bất ngờ, giữ trạng thái và báo trước khi tự giải. Sau commit ghi hash thật; không đưa source UI hoặc report mới vào merge commit.

Chạy file R7 Admin sau sửa, rồi **full server một lần** với `--test-concurrency=1` trên cây có S4 và source tích hợp. Ghi count thực tế, mọi fail/cancel/skip/todo, duration/SHA/tree và clock logs nếu lỗi. Không ép count, không retry cả suite để lấy xanh; không sửa test/helper nếu fail. Có thể chạy lại targeted ca cụ thể để chẩn đoán, ghi đầy đủ số lượt và lý do. Nếu full suite xanh, đó là kết quả mới riêng; evidence FAIL 679/680 cũ vẫn giữ. Không cần lặp full PA3/PA4 vì chỉ thay đồng bộ test, trừ khi có delta ngoài dự kiến hoặc finding khiến thực sự cần; kết quả strict binary hiện có vẫn FAIL.

## B. Fix customer-owned F9 focus under the sticky bottom bar

Red evidence F-C: matrix `shell-matrix/results.json`, `shell-matrix.txt`, ảnh `016-linh-chon-anh-GS-1020-w768.png`, `032-linh-chon-anh-GS-1020-text200-w1280.png` và các failing stop liên quan. Focus checkbox hoặc nút xem lớn của ảnh bị `.cu-g-bar` che hoàn toàn khi Tab; đang trong viewport không có nghĩa là nhìn thấy.

Đọc source `client/src/components/customer/gallery/ChoosePhotosView.jsx`, `gallery.css`, logic `useBarSticks` hiện có và CSS scroll-padding của khách. Ưu tiên CSS nhỏ, scope trang chọn ảnh. Nếu cần đo chiều cao bar động hoặc thay JSX/logic trong component F9 của tôi, chỉ làm phần tối thiểu có chứng cứ; không đổi shared hook/helper của Vy/Yến, ScrollManager/shared header hoặc behavior thanh toán.

Giải pháp phải giữ focus nhìn thấy khi Tab **và Shift+Tab**, ở cả checkbox và zoom button, khi bar cao thay đổi do message/wrap/font, khi bar chuyển static vì quá cao và khi tới cuối grid. Không giả định một chiều cao px cố định cho mọi trạng thái, không dùng overflow hidden hoặc giảm kích thước chữ/tap targets để giấu lỗi. Nếu dùng observer/root style, cleanup khi route rời đi, không làm hỏng header offset của chat/request hoặc các trang khác. Không bỏ sticky/action, xóa control khỏi tab order hoặc tự scroll khi user đang chủ động tương tác khác để né test.

Giữ selection/draft, limit, dialog ảnh, payment lock/conflict/retry, API calls và label/semantics nguyên nghiệp vụ. Không sửa docs/api, mock, server hoặc thêm dependency.

## C. Fix customer-owned F1 hero dot focus at large text

F-E: `shell-matrix/stop-shots/001-public-text200-w360.png`, probe focus `.f1-hero-dot` “Ảnh 1” lệch trái khoảng -127px, bị clip toàn bộ ở text 200%/360px. Đọc `client/src/components/catalogue/HomeHero.jsx` và `catalogue.css` (dots/play/list layout), tái hiện từ đúng config trước sửa.

Ưu tiên CSS layout giữ dots/play trong vùng nhìn thấy khi text lớn/narrow, không đổi ảnh/nội dung hoặc thiết kế ngoài phạm vi cần thiết. Giữ tên accessible, current-slide indication, play/pause, keyboard/autoplay policy; không che control bằng display:none, bỏ tabindex hoặc shrink target để hết failure. Kiểm pause/play chỉ xuất hiện khi focus vẫn dùng được và không che dots. Không mở rộng sang refactor carousel/shared chrome.

F-D native date/time ring và Admin F2/F3/F4 chưa được giao sửa: giữ là open/needs manual đúng report, không sửa source Yến hoặc diễn giải headless thành kiểm tay. Nếu phát hiện lỗi khác, lưu và báo riêng trước khi mở rộng source.

## D. Verify the UI fix without weakening the baseline

Giữ nguyên 381 file evidence cũ và predicates/checks của `shell-matrix.browser.mjs`. Lưu before/after vào thư mục mới riêng; dùng red baseline committed nếu môi trường/source khớp, nêu rõ không phải rerun trước sửa khi chỉ đọc baseline. Rebuild client ra output tạm sau sửa, không chạm `client/dist/`.

- Rerun cùng matrix 19 routes × 7 configs và các flow checks. Đối chiếu 447 check names/predicates; nếu cần thêm check chỉ bổ sung có mục tiêu, không giảm/xóa/đổi chuẩn pass để né failure. Sáu nhóm check thuộc F-C/F-E cần được đối chiếu sau sửa; mười F-D vẫn có thể đỏ và phải report, không hứa matrix full PASS. Zoom emulation vẫn gọi đúng là emulation, không phải Ctrl+ zoom thật.
- Bổ sung targeted reverse-Tab/end-of-grid cho F9, thông báo bar wrap, font 16/32 và bar static; F1 360/768/1280, text200/narrow, pause/play + dots. Kiểm geometry cùng ảnh failure trước/sau, không dựa một điểm hit-test để kết luận toàn bộ control visible. Giữ điều kiện không tràn ngang, focus ring/target/name.
- Rerun F9 acceptance `unpaid`, `paid-link`, `final-link` (baseline 80/80, 38/38, 40/40), đặc biệt dialog close/focus, chọn ảnh/lưu, live payment/draft và receive. Dùng offline test/stub đã có, không gọi gateway thật.
- Kiểm regression request/chat scroll-padding ở chữ 32px khi root styles F9 có thay đổi và sau navigation ra/vào F9; dùng scenarios phù hợp từ harness có sẵn, không lặp mọi full browser suite nếu source không liên quan.
- Nu trên HTML mới thôi, lưu hashes/runtime/version thật. Java 21.0.8 **đã tìm thấy** ở `C:/Program Files/Android/openjdk/jdk-21.0.8/bin/java.exe`; kiểm lại version lúc chạy. Không dùng `openjdk/bin/java.exe` không tồn tại để kết luận máy chỉ có Java11. vnu.jar cũ hash `92b0cb70…` được dùng nếu xác minh khớp.
- Chạy syntax phù hợp, `npm run check`, build output riêng và staged/unstaged whitespace theo phạm vi thực tế. Test đỏ môi trường không biến thành sản phẩm PASS.

## Environment, evidence and handover

Chỉ DB test `127.0.0.1:55437/gradstudio_test`, container `gradstudio-hang-pg17-test`. Không dùng DB 5432 của Yến hoặc nguồn remote. Được mở Docker Desktop/container test khi cần và không có session khác; kiểm process/session trước mỗi reset, chạy tuần tự, chỉ dừng tài nguyên bạn tạo khi không có người khác dùng. Gateway/SMTP private không nạp vào server test; random JWT/signing keys, APP_NOW theo fixture, uploads tạm. Không secrets trong report/evidence.

Giữ toàn bộ `client/dist/` 99 file và evidence/payload cũ byte/hash; so đầu/cuối cùng thuật toán. Chỉ cleanup tài nguyên tạm bạn tạo. Không sửa root logs/logs:build, contract, fixtures shared hoặc snapshots cũ.

Tạo report mới theo clock Asia/Saigon, source UI diff nhỏ và giải thích cause chỉ theo evidence, merge hash/source tree, server TAP mới, before/after matrix/ảnh/Nu, check nào còn đỏ/chưa chạy và nhóm file/English commit messages. Snapshot thông tin “đang chờ Yến” trong report cũ giữ lịch sử; report mới ghi Yến đã xử lý tại `b325a1f` và kết quả cây tích hợp mới theo thực tế. Không chép số 673/673 từ CI Yến thành kết quả local 680 tests.

Bạn tự ghi Claude AI-LOG thực tế; Request chỉ trỏ brief này và commit chứa brief. Không viết/dự thảo Codex AI-LOG. Gợi ý chia commit UI F9, UI F1, harness/evidence/report và Claude AI-LOG; chưa stage/commit các nhóm đó. Chỉ merge commit ở mục A được giao tạo trong lượt này. Bàn giao để tôi/Codex review rồi dừng trước push và mọi thao tác GitHub.
