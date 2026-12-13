### 2026-12-11 13:43 — Hằng — Correct the customer focus fix after code review

## Request and preserved work

Tôi giao bạn hoàn tất hai điểm review của bản sửa focus F9/F1 trước khi tôi duyệt commit source. Đọc CODEX.md ở workspace cha, AGENTS.md và brief gốc `docs/brief/entries/pa4/2026-12-11T12-31-hang-integrate-r7-sync-and-fix-customer-focus.md` tại `15f4af0`. Không gọi thêm agent.

Snapshot trước commit brief này: branch `hang/pa4-staff-gallery-api`, HEAD `365673bf554c496d4d64fb989c708949f2c963e1`. Ba file UI đang modified: `client/src/components/customer/gallery/useBarSticks.js`, `gallery.css` và `client/src/components/catalogue/catalogue.css`; report/evidence `checks/pa4-r7-sync-customer-focus-20261211*` cùng Claude AI-LOG `docs/ai-log/entries/pa4/2026-12-11T13-40-hang-integrate-r7-sync-and-fix-customer-focus.md` untracked. Không xóa hoặc ghi đè phần đã làm. Brief này phải được commit trước khi giao bạn.

Codex đã đọc TAP xác nhận full server mới **680/680**, không fail/cancel/skip/todo, 346.535 s; matrix **437/447** còn 10 F-D; targeted **55/86 → 86/86**, check names khớp. Đó là checks bạn đã chạy, Codex đọc lại, không phải Codex rerun. Giữ nguyên merge `365673b`, evidence cũ 679/680, matrix đỏ và toàn bộ kết quả đã bàn giao. Không cần rerun full server/DB vì các sửa tiếp dưới đây chỉ là UI/harness, trừ khi có lỗi mới chứng minh cần kiểm thêm.

## 1. Guard the F9 focus handler when the bar is hidden

Review tĩnh: `useBarSticks.js:23` trả null khi bar.offsetHeight bằng 0 nên không đổi state `sticks`; initial state là true. Effect mới ở dòng 68 chỉ kiểm `bar` và `sticks`. Tại desktop (CSS `min-width:80rem`, bar display:none), listener có thể vẫn hoạt động. Rectangle của bar ẩn có top 0; điều kiện dòng 83 `box.bottom > bar.getBoundingClientRect().top` có thể dẫn tới `scrollIntoView({block:'end'})` cho control đang hiển thị bình thường. Report/harness hiện chỉ xác nhận control nhìn thấy và property unset hoặc 0px, chưa chứng minh không có cuộn thừa. Codex chưa chạy browser để tái hiện riêng trigger này.

Bạn kiểm trigger thật trước khi kết luận, lưu before probe: mở F9 ở cấu hình bar ẩn (bao gồm 1280 px/text16), focus control đang nằm hoàn toàn giữa header và đáy viewport, kiểm scroll trước/sau và điều kiện handler thực tế. Kiểm cả resize từ mobile đang sticky sang desktop ẩn, và quay lại; kiểm bar static. Nếu tái hiện được, sửa tối thiểu để logic tránh đáy bar chỉ dùng bar đang thật sự hiện và đang dính. Không coi `sticks === true` là đủ chứng minh visibility. Nếu không tái hiện, giải thích bằng code/trạng thái/probe đủ để loại trừ điều kiện trên, không dùng 86/86 cũ làm câu trả lời.

Giữ khả năng đưa control dưới header vào vùng nhìn thấy khi cần; không đổi một lỗi thành việc bỏ guard header. Khi control đã hoàn toàn visible thì không ép cuộn; khi bị sticky bar/header che thì vẫn reveal. Đo/cleanup property, observer/listener đúng khi hide/static/unmount/route change; không tác động source/shared hooks của người khác hoặc global header. Không tự cuộn mouse/touch khi không cần.

Thêm check có mục tiêu cho visible control không bị cuộn thừa, hidden/static bar và resize transitions, trong harness mới hoặc phần bổ sung riêng. Giữ nguyên 447 matrix checks và 86 targeted checks/predicates cũ; không đổi chuẩn pass để che lỗi. Lưu before/after mới riêng, không sửa ảnh/JSON hoặc raw evidence đã bàn giao.

## 2. Replace the F1 magic-number threshold

`catalogue.css:406` dùng `clamp(0rem, (5 * var(--tap-size) + 2 * var(--space-4) - 100%) * 1000, var(--tap-size))` để giả lập thêm một hàng khi dots wrap. Tôi chưa duyệt ngoại lệ đối với “no magic numbers” trong AGENTS.md. Bạn thay hệ số 1000 bằng cách bố trí/điều kiện CSS dễ hiểu và đúng trạng thái thực tế, ưu tiên để normal layout dành chỗ cho nội dung hoặc một query có lý do rõ. Không chỉ đổi 1000 thành custom property để che công thức.

Giữ thiết kế ở các cấu hình vốn đúng, đủ chỗ cho dots và play/pause khi wrap; không che dòng hero cuối hoặc control, không bỏ control khỏi tab order, giảm target/text hoặc hide overflow để giấu lỗi. Giữ accessible names/current slide/autoplay/pause behavior. Nếu không có giải pháp nhỏ thỏa các ràng buộc, bàn giao phương án và trade-off cụ thể trước khi coi là xong; không tự cấp ngoại lệ.

## Checks, evidence and handover

Rerun targeted F9/F1 (giữ 86 checks, cộng check guard mới), matrix cùng 447 names, F9 acceptance ba phases và request/chat cleanup checks có liên quan. Không phải chạy lại mọi suite không liên quan hoặc full server. Nu chỉ cho HTML mới khi cần; Java 21.0.8 thực tế ở `C:/Program Files/Android/openjdk/jdk-21.0.8/bin/java.exe`. Build output riêng, DB test chỉ `127.0.0.1:55437/gradstudio_test` tuần tự nếu harness cần; quyền mở Docker/container test và các giới hạn gateway/SMTP vẫn như brief gốc. Không gateway thật hoặc secret trong evidence.

Giữ 10 F-D native date/time ở trạng thái cần người kiểm, không sửa Admin/source của Yến. Binary `gallery.md:443` vẫn FAIL theo kết quả strict cũ, không rerun/đổi checker cho xanh. Không push, Approve, merge thêm hoặc thao tác GitHub.

Giữ nguyên 99 file `client/dist/`, evidence trước và payload cũ byte/hash. Thư mục evidence đang 141 MB: chưa xóa/format lại ảnh để giảm size. Nếu đề xuất commit subset, cung cấp danh sách path cụ thể gồm trước/sau đại diện cho từng finding/config/transition, file nào được report tham chiếu phải có cách truy cập thật; manifest của file bị bỏ không thay thế chính ảnh đó. Tôi sẽ duyệt lựa chọn sau khi review.

Bạn bổ sung dated review/correction section trong report và dòng **Update** vào Claude AI-LOG hiện có, giữ nội dung lịch sử và Request lượt này chỉ trỏ brief cùng commit chứa brief. Không viết/dự thảo Codex AI-LOG. Ghi đúng code reviewer đã chỉ ra rủi ro gì, trigger bạn tự tái hiện được hay không, checks thực tế và kết quả còn đỏ.

Chạy `npm run check`, Prettier/syntax thích hợp và whitespace đúng file mới/sửa. Raw cần giữ byte thì liệt kê exact paths cho lần stage sau, không blanket exclude. Bàn giao diff nhỏ, source/evidence/report/AI-LOG mới, checks before/after và English commit groups. Dừng trước stage, commit, push; merge R7 đã xong, không tạo thêm merge commit trong lượt này.
