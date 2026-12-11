### 2026-12-11 09:31 — Hằng — Integrate reviewed PA#4 updates and verify the final local tree

## Request and authorization

Tôi giao bạn tích hợp local các bản đã review của #77, #89, #90 và main đã có #87, sau đó kiểm cây kết quả bằng test/evidence thật. Bạn được tạo các merge commit local theo quy trình dưới đây; quyền này chỉ áp dụng cho các SHA đã pin, trên `hang/pa4-staff-gallery-api`. Không triển khai thêm tính năng hoặc tự sửa source của Vy/Yến khi phát hiện lỗi.

Tôi chưa cho phép push, merge GitHub, sửa PR/base/Draft, đăng thêm comment/review hoặc quyết định ngoại lệ binary trong lượt này. Không Approve thêm PR. Bàn giao local để tôi và Codex review trước khi chốt hồ sơ và bước push #84.

Đọc CODEX.md ở workspace cha, AGENTS.md, brief `docs/brief/entries/pa4/2026-12-11T09-08-hang-follow-up-tagged-pr-comments.md` tại `2660b76` và report `checks/tagged-pr-followup-20261211.md` tại `43c44c8`. Không gọi agent khác, không tạo worktree hoặc chạy song song.

## Starting state and pinned targets

- Workspace: `D:/BaiTapKi1Nam4/Web/Project/grad-studio`.
- Local trước commit brief: branch `hang/pa4-staff-gallery-api`, HEAD `43c44c86a0efa2aac6fda24e47608202ee0dd800`; tracked tree/index sạch, chỉ `client/dist/` untracked. Brief này phải được commit trước khi giao bạn; kiểm HEAD và status thực tế lúc bắt đầu.
- Published #84 vẫn OPEN/Draft ở `7d945ffed266e9f2ed2a0d7e9045bf84a65113a7`, chưa có các commit local mới và fix Admin mới. Không nhầm CI published với kết quả local.
- #77 OPEN/Draft, head `c0ce3490ec1b26f3d506f0e7f2b992bc49dfd894`; source mới `8a4602e6e7e41cb893aa945370bf972d7f36b15e`, test-first `60f7b7b`. Phần cũ tới `7503ebf` đã tích hợp bằng `4c67cfd`; không làm lại.
- #89 OPEN, head `87886057023009a651cb46ef440052386754616f`, base `7d945ff`. Tôi đã duyệt nội dung; Approve thực tế: https://github.com/NhatVy177/grad-studio/pull/89#pullrequestreview-6291917880.
- #90 OPEN, head `e63351bf4419103bebc879144f4cb39c99ee8c36`, base `7d945ff`. Approve thực tế: https://github.com/NhatVy177/grad-studio/pull/90#pullrequestreview-6291918239.
- Main snapshot `1ace55b6a31abda883b072bff6515f0f76e6b971`, đã có #87. Delta sản phẩm từ main cũ `4239197` gồm AdminNotifications, Layout, StudioHeader và studio-chrome.css; không coi là docs-only.
- Codex đã đọc lại hai Approve: đúng tài khoản `TrucHang676`, trạng thái APPROVED và SHA nêu trên. Không viết lại thành Claude đã đăng hoặc có merge exception. Các COMMENT/reply trước và attribution được ghi ở report follow-up.

Kiểm lại remote metadata/head/base và ancestry trước thao tác. Tích hợp đúng SHA đã pin; nếu nhánh remote có commit mới ngoài scope này, ghi rõ và dừng phần phụ thuộc để tôi quyết định, không tự lấy tip mới. Fetch objects được phép, không đổi nhánh hoặc sửa cấu hình Git toàn cục. Giữ lịch sử published, không rebase/amend/force-push.

## Local merge sequence

Tích hợp theo thứ tự: #77 `c0ce349` → #89 `8788605` → #90 `e63351b` → main `1ace55b`. Trước mỗi bước, xác minh phần chưa có trong local và đọc delta thật; không merge lại SHA đã là ancestor. Không cherry-pick/squash hoặc tạo synthetic commit thay lịch sử thật.

Mỗi bước dùng `git merge --no-ff --no-commit <full-SHA>`, kiểm danh sách staged paths và diff trước khi chốt. Nếu sạch, chạy `npm run check` ngay trước **từng merge commit**, kiểm staged whitespace rồi commit dưới tên tác giả thật đang cấu hình (Truc Hang), message tiếng Anh mô tả nhánh vừa ghép; không AI co-author/sign-off. Đây là các merge commit được giao trong brief; các file report/docs mới của lượt này để chưa stage và chưa commit khi bàn giao. Chưa tạo các file hồ sơ lượt mới trước khi hoàn tất các merge, để tránh vô tình đưa chúng vào merge commit.

Nếu có conflict, check fail hoặc xuất hiện delta ngoài dự kiến, không tự giải bằng cách lấy nguyên ours/theirs, sửa helper/source người khác hoặc đổi test/contract để xanh. Giữ trạng thái và báo file/trigger/evidence; dừng trước commit bước lỗi. Không tự reset/stash/abort để xóa dấu vết. Report follow-up đã thử merge-tree sạch, nhưng đó không bảo đảm working copy và targets hiện tại còn giống nhau.

Sau mỗi merge, ghi parents/tree/hash thật và xác nhận blob/source của target được giữ. Các thay đổi O1/catalogue refresh, expiry gallery/staff, CSS form chữ lớn và focus #86 cũ phải được bảo toàn. Main #87 chạm shared header/layout; đọc kỹ giao thoa với CSS scroll-padding và header offset, không tự viết lại source nếu thấy regression.

## Test environment and final verification

Chỉ DB test `127.0.0.1:55437/gradstudio_test`, container `gradstudio-hang-pg17-test`. Kiểm URL host/port/database thực tế và process/session trước mọi seed/test; không in credentials. Được khởi động container test hiện có nếu Docker engine đã sẵn sàng và không có người/session khác dùng. Nếu Docker Desktop/engine chưa chạy hoặc DB chưa sẵn sàng, báo rõ phần nào chưa chạy; không thay bằng DB của Vy/Yến, deploy hay cổng khác và không ghi PASS. Không tự đổi cấu hình host để né vấn đề môi trường.

Gateway/SMTP thật không được gọi. Dùng env test rõ ràng, random signing keys, `APP_NOW` đúng fixture và `UPLOAD_DIR` tạm ngoài source; không để lệnh npm vô tình nạp merchant/SMTP private từ `server/.env`. Chạy tuần tự; dừng Express/browser trước reset; không có nhiều test runner cùng reset DB. Đọc helpers/scripts trước khi chạy vì runner contract có reseed.

Trên **cây đã có đủ các merge**, chạy một vòng kiểm có phạm vi rõ:

1. Targeted server tests: `R7-admin-payment-expiry.test.js`, `R7-change-cancel.test.js`, `R7-gateway-expiry.test.js`, `R8-clock-backfill.test.js`, `R8-provider-policy.test.js`, `gallery-expiry-clock-regression.test.js`, `gallery-expiry-clock-controls.test.js`, `gallery-gateway-expiry-boundary.test.js`, `gallery-staff-payment-expiry.test.js` và `S4-rubric-gaps.test.js`. Dùng `--test-concurrency=1`; kiểm tên file tồn tại sau merge. S4 phải được chạy cùng source Admin mới, không chỉ trích 308/308 của Vy trên cây riêng.
2. Full server suite **một lần** với DB riêng nói trên; giữ raw output/exit code, fail/cancel/skip/todo và SHA/tree nguồn. Đối chiếu count thực tế sau khi thêm cả 21 test Admin và 7 test S4, không ép khớp 673 hoặc 659 của các nhánh riêng. Root `npm test` và runner tests liên quan cũng chạy theo script thực tế. Không lặp full suite nếu không có thay đổi/failure cần xác minh.
3. PA#4 full strict qua `checks/run-server-contract.mjs --output <report-path>` trên fresh seed/Express riêng từng file. Giữ runner/checker/contract nguyên bản. Chạy PA#3 normal bằng runner hiện có để kiểm tương thích. Lưu JSON/log và số example/file thật; nếu vẫn chỉ binary `gallery.md:443`, ghi FAIL rõ ràng. Không viết toàn PA4/CI xanh, không tự chốt merge exception.
4. Client build ra thư mục tạm hoặc đường dẫn output riêng bằng Vite `--outDir` tuyệt đối, giữ `client/dist/` nguyên byte/hash. Kiểm regression các giao thoa thực tế của main #87: Admin bell đóng/mở/keyboard/focus và điều hướng qua menu/hash; header và request-form focus/notice khi chữ lớn; guard Admin proposal/create booking với response chờ. Ưu tiên harness có sẵn và output mới riêng, không ghi đè evidence cũ hoặc giảm assertion. Chọn các ca liên quan ở 360/768/1280 và chữ 200% theo phạm vi harness. Nếu cần mở rộng harness để ghi check mới, tách rõ khỏi source sản phẩm, giữ predicates cũ và báo delta. Không nhận headless AX là kiểm tay screen reader/contrast/cross-browser.
5. `npm run check`, whitespace đúng file mới/sửa và per-file hashes của `client/dist/` đầu/cuối. Dừng resources do bạn tạo; chỉ stop container nếu bạn đã khởi động và không có session khác dùng.

Nếu có lỗi mới ngoài binary, lưu red evidence, phân biệt lỗi thật với môi trường và báo owner; không tự sửa tính năng hoặc test/contract/checker. Nếu một điều kiện khiến test không thể chạy, hoàn tất các kiểm độc lập còn làm được rồi bàn giao rõ phần blocked, không dùng số liệu nhánh riêng thay kết quả tích hợp.

## Documentation and handover

Sau khi các merge đã chốt, thêm ghi chú tích hợp có ngày/giờ và SHA nguồn vào `BACKEND.md` để làm rõ: ghi chú Admin reschedule/cancel DB/Node/legacy tại các dòng 615/630 của bản #90 mô tả cây cũ `7d945ff`; cây local hiện đã có fix `8a4602e` qua #77. Nêu kết quả mới chỉ theo checks thật, local chưa push và #84 published còn ở SHA nào. Giữ đoạn lịch sử/câu chữ của người khác, dùng dated note để đính chính; không sửa nội dung seed/contract/source hoặc tự tuyên bố full sandbox/manual acceptance. File docs này chưa stage/commit khi bàn giao.

Bạn tự tạo report mới và evidence trong `checks/`, đặt tên theo clock Asia/Saigon thực tế; ghi các targets, từng merge commit/parents/tree, delta chính, lệnh/môi trường/kết quả/SHA nguồn, checks chưa chạy, binary, giới hạn và các quyết định còn mở. Ghi nhận hai Approve #89/#90 là thao tác Codex đã thực hiện theo tôi duyệt, không phải bạn thực hiện. Không làm thêm thay đổi GitHub trong lượt này.

Bạn tự ghi Claude AI-LOG thực tế, Request chỉ trỏ brief này và commit chứa brief. Ghi các merge commit thật, những checks bạn chạy và những kết quả chỉ đọc của Vy/Yến/CI, không viết Codex AI-LOG/draft và không sửa root logs/logs:build. Không sửa log lịch sử hoặc đổi SHA chứng cứ cũ để gán cho cây mới.

Bàn giao các merge hashes thật, findings theo mức độ, report/evidence/docs/AI-LOG còn chưa stage, đề xuất nhóm file và English commit messages. Chạy check cuối cho hồ sơ; ghi rõ local verification không phải CI của published #84. Dừng trước stage/commit các file hồ sơ mới và mọi push/merge GitHub. Tôi sẽ review cây tích hợp và hồ sơ rồi mới quyết định bước tiếp theo.
