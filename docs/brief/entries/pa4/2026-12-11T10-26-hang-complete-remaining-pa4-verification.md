### 2026-12-11 10:26 — Hằng — Complete the remaining PA#4 verification and readiness work

## Request and boundaries

Tôi giao bạn xử lý trong một lượt các việc PA#4 còn mở mà có thể làm độc lập, đồng thời chuẩn bị đầy đủ phần cần tôi kiểm tay hoặc cần phối hợp Vy/Yến. Đọc toàn bộ brief, lập checklist rồi làm tiếp các mục không phụ thuộc khi một mục bị chặn; không dừng cả lượt chỉ vì đang chờ Yến. Không giao lại những kiểm tra đã hoàn tất chỉ để tạo thêm số liệu.

Đọc CODEX.md ở workspace cha (ưu tiên bàn giao và quy tắc bắt buộc mới nhất), AGENTS.md, `docs/requires/PA4-rubric-express-back-end.md`, rubric milestones, `docs/team/KE-HOACH.md` §10, `docs/ai-log/README.md`, report tích hợp và các phần đính chính. Không gọi thêm agent, không tạo worktree hoặc reset/test song song.

Lượt này là verification, documentation và chuẩn bị quyết định. Tôi chưa cho phép push, Approve thêm, merge local/GitHub, đổi PR/base/Draft, submit, tạo tag hoặc gửi nội dung cho môn học. Không tự sửa tính năng, test/fixture, helper, contract, seed, checker/runner hoặc CI để làm xanh. Phát hiện lỗi thì lưu evidence, xác định owner và đề nghị cụ thể. Với shared/source của Vy/Yến, phối hợp ownership trước khi có thay đổi.

Tin gửi Vy/Yến trong lượt này **chỉ soạn để tôi gửi**; khi reply Vy phải tag @NhatVy177, reply Yến tag @liberosis121, cần cả hai thì tag cả hai, lịch sự/có cảm ơn. Không đăng nhắc lại khi đã có comment đúng nội dung. Không gửi cho người khác hoặc môn học.

## Baseline: preserve completed work

- Workspace `D:/BaiTapKi1Nam4/Web/Project/grad-studio`, branch `hang/pa4-staff-gallery-api`; trước commit brief này HEAD `34c1001fc063bc0eaa8ded2a82496ba3c03b87ce`. Tracked tree/index sạch, chỉ `client/dist/` untracked. Kiểm thực tế khi bắt đầu; brief phải commit trước khi giao bạn.
- Bốn nhánh đã tích hợp local: #77 `c0ce349` qua `39035d2`; #89 `8788605` qua `04e1268`; #90 `e63351b` qua `c03373b`; main `1ace55b` (#87) qua `5a9d40d`. Không merge lại.
- Hồ sơ đã commit: `26031cb` (BACKEND note), `808c12f` (report/evidence/Nu), `34c1001` (Claude AI-LOG). Đọc `checks/pa4-integration-20261211.md` tới cuối phần Correction, không dùng mô tả cũ đã bị rút lại làm kết luận.
- Published #84 snapshot vẫn OPEN/Draft ở `7d945ff`; local chưa push. #89/#90 đã có Approve của Codex theo tôi duyệt: review IDs `6291917880`, `6291918239`. Không đăng thêm Approve hoặc nhận thao tác đó là bạn đã làm.
- Targeted 10 server files 86/86; full suite **FAIL 679/680**; ba rerun file R7 Admin 21/21; PA4 **FAIL 174/175, 13/14 file**, binary `gallery.md:443`; root 224/224, PA3 162/162; Windows runner 6/7 do signal, không gán thành kết quả Ubuntu.
- Browser tích hợp: bell 9/9, guard 47/48 (Nu step lỗi runtime), catalogue-32 78/78, catalogue-16 77/77. Nu bổ sung sau đó đã kiểm đúng 26 HTML, exit 0, 0 errors/warnings, input hashes khớp, control 3 errors. Không chạy lại Nu các HTML nguyên byte hoặc đổi browser JSON cũ để cộng check Nu.
- Report/test/browser từng lượt có SHA và attribution riêng. Kết quả headless/AX/Nu không thay thế kiểm tay, screen reader, giao dịch sandbox hoặc CI trên local HEAD.

## 1. Check the live coordination state, without changing it

Đọc metadata, comment/review/inline threads mới của #77/#84 và các yêu cầu còn mở liên quan; phân trang và tránh search-only. Kiểm actual remote head trước kết luận. Snapshot 10:26: #77 `c0ce349`, #84 `7d945ff`, #89 `8788605`, #90 `e63351b`, main `1ace55b`, #88 OPEN head `9556f33`/base `7503ebf`; chưa có reply Yến mới sau comment sau đây.

Comment đã báo test: https://github.com/NhatVy177/grad-studio/pull/77#issuecomment-7608524281. Nếu Yến đã trả lời hoặc push fix, review phần mới bằng code/diff/evidence, kiểm không bỏ assertion/skip và có giữ mục tiêu chờ khóa qua deadline. Không tự merge hoặc sửa file để áp dụng. Bàn giao SHA/delta/test cần chạy và đề xuất bước tích hợp riêng. Nếu chưa có, ghi đang chờ; không ping lại hoặc rerun full suite liên tục.

Giữ kết luận test hiện tại đúng mức: assertion ở `R7-admin-payment-expiry.test.js:173` xảy ra trước release, timing là nghi vấn chưa chứng minh; không khẳng định đã loại trừ lỗi sản phẩm. Số đo đọc được từ raw chỉ là 14 margin `observed − deadline`, không phải offset PostgreSQL−Node của lần fail.

## 2. Accessibility, browser and interaction gaps on the current integration

Từ report cũ và diff main #87 chạm shared chrome, chọn matrix cần kiểm trên build hiện hành: khách F1/F3/F6/F9, Admin chat/booking và bell, staff/gallery ở các luồng giao thoa. Kiểm keyboard toàn tuyến, Tab/Shift+Tab, focus sau thành công/lỗi, thứ tự focus, focus visible/không dưới header, dialog/menu Escape và focus return, direct route/reload/Back, sign-in next/sai role, loading/error/retry/empty, cảnh báo/field errors, draft khi chuyển route và hành vi selection/payment conflict.

Chạy những scenarios còn thiếu trên cây đã tích hợp: guard `main`, `text-200`, `extra`; khách `decline`, `pending-leave` bằng harness cũ và output mới riêng. Không sửa predicates hoặc thay fixtures cho xanh. Ưu tiên đúng ca thiếu, không chạy lại toàn bộ các suite đã có evidence nếu không có thay đổi liên quan. Liệt kê từng check chưa chạy hoặc không áp dụng, giữ các failure có sẵn theo tên để tránh lẫn regression mới.

Kiểm 360/768/1280, text 200% và browser zoom thực sự theo khả năng môi trường; nêu rõ text enlargement khác browser zoom. Có thể kiểm geometry/AX/computed contrast tự động, nhưng báo đúng phương pháp và giới hạn (background/image/gradient/hover/disabled). Screenshot chỉ cho biết phần nhìn thấy, không chứng minh screen reader announcements.

Admin minor **F2/F3/F4** từ `checks/yen-legacy-extras-admin-focus-review-20261210.md` vẫn là việc mở: F2 log chỉ nói nơi focus, trạng thái gửi ở màn rộng; F3 focus sau send/create lỗi; F4 callback `onBooked` trong try. Đối chiếu source hiện hành và chứng cứ hiện có, phân loại mức độ/owner; không sửa source Yến hoặc biến nit thành lỗi sản phẩm khi chưa có trigger thật. Soạn một tin tổng hợp ngắn để tôi gửi Yến nếu còn cần phối hợp.

Chuẩn bị checklist kiểm tay ngắn, cụ thể từng route/control/kết quả mong đợi cho tôi: screen reader thông báo đề xuất/lỗi/alert, DevTools Accessibility pane, contrast khó đo tự động, cross-browser và thiết bị touch. Nếu có browser/AT khác sẵn và bạn thực sự chạy được, ghi tool/version và kết quả riêng; không cài hệ thống chỉ để đáp đủ danh sách. Không ghi tôi đã kiểm khi chưa nhận xác nhận.

## 3. Main flow, payment and reminder acceptance

Lập matrix G1–G11/F1–F11 cùng R1–R9/S1–S5: từng bước, role, API/route, điều kiện, evidence SHA/nguồn, còn thiếu gì. Dùng evidence đang có, bổ sung offline walk-through trên Express test cho khoảng trống thật (booking dùng chung, deposit/resource clash, shoot/upload/selection, remaining, final link/receive; sai owner/role và retry/reload ở các ranh giới). Các thay đổi trong DB chỉ qua API/fixture test hiện có có attribution rõ; không dựng state không hợp nghiệp vụ rồi nhận là luồng UI thật. Fixture-paid/offline gateway stub không phải sandbox settlement.

Không tự gọi VNPay/ZaloPay/SMTP thật, không đọc/in merchant secrets, không gửi e-mail người thật. Chuẩn bị **một gói thao tác sandbox cho người dùng**: local app/build SHA, preconditions, vai trò, cách ghi booking/payment IDs, provider, thời điểm, amount, kết quả gateway và trạng thái app/DB sau refresh; lưu ý mất return/retry/expiry/replay, selection lock và nhận ảnh. Không đòi tôi gửi credentials qua chat. ZaloPay QR và VNPay nhập thẻ đã có lời xác nhận của Vy nhưng thiếu SHA/IDs/final status; không suy ra VNPay QR hay whole flow đạt.

Bạn có thể hỏi tôi một lần các phần kiểm tay/sandbox cần tôi thực hiện và cách gửi kết quả đã bỏ dữ liệu nhạy cảm, rồi tiếp tục các phần độc lập. Nếu chưa có trả lời, giữ checklist chờ người làm, không suy elapsed time thành xác nhận và không chặn mọi việc khác. Không tự mở gateway order để thử lúc người dùng chưa thao tác.

R9/SMTP thuộc Yến: audit evidence/code/config hướng dẫn, nhắc lịch theo earliest milestone/APP_NOW, idempotency và persistence sau restart. Chỉ chạy local capture/mock Mailpit nếu đã có môi trường test cô lập và cách chạy rõ; không đổi cấu hình host, không install service hoặc gửi ra Internet. Thiếu thì ghi owner/evidence cần bổ sung, không nhận R9 đạt qua code đọc.

## 4. Binary checker evidence and decision packet

Chuẩn bị một hồ sơ ngắn trong `checks/` về binary `gallery.md:443`: source example/request/response headers/bytes được kiểm bởi test nào, log strict FAIL đúng SHA/run, README của checker cho phép gì và code strict thực hiện gì, hai kết quả mâu thuẫn ở đâu. Giữ nguyên checker/runner/API/contract/strict; không đề xuất tắt gate, đổi ảnh sang JSON hoặc tự cấp ngoại lệ.

Soạn sẵn nội dung để tôi/Vy gửi phía môn học, trỏ file/dòng/version/hash, cách tái hiện bằng test DB, expected/actual và câu hỏi xin xác nhận/correction chính thức. Không đăng/gửi. Nếu đã có quyết định thật mới của nhóm/môn học, trích đúng nguồn/phạm vi, không suy lời đề xuất cũ thành quyết định đã duyệt. Quyết định binary và merge vẫn mở nếu chưa có bằng chứng mới.

## 5. Performance, reproducibility and course evidence

Đọc tiêu chí thời gian/tài nguyên trong rubric PA4 thật. Benchmark #88 thuộc `7503ebf`, không phải cây có 680 tests. Full suite local gần 386 giây không phải benchmark 1 CPU/1 GiB. Audit nguồn SHA, commands, Node/PG, CPU/RAM/clock, test count và giới hạn, lập khoảng trống hiện hành; không chép số 265.770 giây của cây cũ thành số cây mới.

Không tối ưu hoặc đổi test/concurrency/runner để đạt ngưỡng. Vì full suite đang có failure đã giao Yến, chưa chạy lại full suite/benchmark chỉ để thử may mắn. Chuẩn bị lệnh/kế hoạch benchmark cô lập để dùng sau khi owner giải quyết; nếu có kiểm reproducibility nhẹ không đụng DB thì làm. Chưa tự tích hợp #88 hoặc gọi đây là benchmark mới.

Audit setup scripts, env.example, Node/PG versions, migration/seed/restart không seed và storage persistence theo evidence hiện hành. Bổ sung checks thật khi cần cho yêu cầu PA4, DB riêng tuần tự. Phân biệt cài locked dependencies `--ignore-scripts` với môi trường đang có node_modules; không phá working copy bằng reinstall tùy tiện.

## 6. Documentation, self-assessment and hand-in readiness

Audit tất cả 10 tiêu chí PA4 bằng file/test/commit/evidence cụ thể. Root `SELF_ASSESSMENT_REPORT.md` hiện còn PA#3: chuẩn bị **bản nháp PA4 riêng trong checks/**, đúng rubric, chưa thay root hoặc chốt điểm thay nhóm. Chỉ chấm provisional theo evidence nếu đủ cơ sở, còn thiếu ghi pending; không báo % hoàn thành hoặc tổng điểm tùy ý.

Rà consistency của README/FRONTEND/BACKEND với cây local và published: main #87, S4 đã tích hợp, Admin expiry đã sửa, local checks thật, các kết quả FAIL và manual gaps. Giữ đoạn lịch sử của người khác; chỉ thêm dated local note nếu cần, không viết lại theo trạng thái tương lai sau push. Không chạm docs/requires, docs/pa1, docs/pa2, AGENTS/rules hoặc source người khác.

Kiểm dossier entry/brief trỏ đúng commit thật, attribution ai chạy, test-before-code/contract history; lập checklist logs:build/logs:check cho lúc hand-in. Không rebuild root `AI-LOG.md`/`brief.md` trong lượt này. Nếu cần kiểm generated output, dùng bản export tạm, không đổi root logs hoặc tạo lịch sử giả.

Chuẩn bị checklist release để Vy/nhóm quyết định: final tree/CI đúng SHA, build `client/dist/` lúc được giao release riêng, working .git/history, exclude node_modules/.env/uploads, marking.env private handoff, migrations/demo accounts/contract commands, self-assessment và zip name đúng rubric. **Không rebuild/chạm `client/dist/`, tạo zip nộp chứa secrets, tạo marking.env, tag hoặc submit.** Không tạo thêm top-level folder. Với items thuộc người khác, nêu owner và soạn tin tổng hợp cho tôi gửi.

## 7. Push and CI: prepare, do not execute

Kiểm local/remote ancestry và số commit chưa publish thực tế, có remote commit ngoài scope không. Chuẩn bị nội dung cập nhật #84 và tin gửi Vy/Yến, nêu local failure 679/680, runner Windows, Nu bổ sung và binary còn đỏ, nguồn evidence đã commit, phạm vi các Approve. Không cập nhật PR hoặc push; lần đề xuất push trước **chưa được tôi duyệt**.

Nêu rõ hai đường tiếp: chờ Yến sửa rồi kiểm; hoặc xin tôi duyệt push Draft để lấy CI Ubuntu và publish evidence. Không tự chọn làm thay tôi. Merge GitHub và ngoại lệ binary là các quyết định riêng.

## Environment, verification and stop

Chỉ DB `127.0.0.1:55437/gradstudio_test`, container `gradstudio-hang-pg17-test`; không dùng cổng/DB khác. Kiểm session trước reset, không DB/test song song. Tôi đã cho phép mở Docker Desktop và container test để tiếp tục kiểm: chỉ khi cần và không có session khác, không đụng container người khác. Khi xong chỉ dừng những tài nguyên bạn đã khởi động; không tắt Docker nếu có công việc khác dùng.

Dùng wrapper/env test không vô tình nạp gateway/SMTP private, random test signing keys và uploads tạm. Build client ra output riêng. Nếu cần Java 17+ cho **HTML mới**, ưu tiên runtime đã có hoặc archive chính thức tạm với checksum/version, không installer/PATH hệ thống; không validate lại 26 HTML cũ chỉ để thêm một lần PASS. Không đưa runtime/dependencies vào repo.

Giữ nguyên byte/hash của `client/dist/` 99 file, evidence gốc/Nu trước và review payloads; lưu output mới vào thư mục riêng có tên theo clock. Kiểm hash đầu/cuối cùng thuật toán. Không giữ token/session/secret trong evidence; kiểm redact trước bàn giao, không in dữ liệu nhạy cảm ra console.

Tạo **một report tổng hợp** trong `checks/`, matrix done/open/blocked theo bằng chứng, owner, tác động, việc cần tôi thao tác và các quyết định cần duyệt. Tách kết quả cũ được đọc với checks mới thực sự chạy; ghi đầy đủ failures và chưa kiểm. Bàn giao các draft tin nhắn/checklist trong file cùng report, không đăng.

Bạn tự ghi Claude AI-LOG thực tế theo Asia/Saigon, Request chỉ trỏ brief này và commit chứa brief. Không viết/dự thảo Codex AI-LOG. Chạy `npm run check`, syntax cần thiết và whitespace đúng các file mới/sửa; raw evidence cần giữ byte thì liệt kê **exact paths** và lý do, không blanket exclude.

Bàn giao trong một lượt: findings theo mức độ, matrix còn mở, report/evidence/drafts, checks thực tế, nhóm file/English commit messages và đề xuất bước tiếp theo. Dừng trước stage, commit, push hoặc mọi thao tác GitHub. Mục cần người/owner mà chưa có kết quả vẫn ghi pending rõ; không nhận đã hoàn tất toàn bộ PA4 khi còn dependencies.
