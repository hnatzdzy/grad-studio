### 2026-12-09 17:53 — Hằng — Fix the F9 tablet overflow and retain payment acceptance evidence

Làm sau khi merge hook/F9 source và hồ sơ đã được review, commit riêng. Kiểm HEAD/tree thực tế; không bắt đầu nếu MERGE_HEAD còn tồn tại hoặc có file chưa commit của người khác. Nhánh `hang/pa4-staff-gallery-api`, không push hoặc đổi PR/merge thêm. Không chạy thêm agent. Chưa làm PO36 trong lượt này.

## Bằng chứng và phạm vi

- Source F9 đã dùng dialog có sẵn, GET booking và hook `navigateOnConflict: false`; giữ pending resume và 409 draft/notes. Không sửa hook/dialog của Vy.
- Claude và Codex đều chạy harness simulated HTTP 47/49. Hai failures là cùng lỗi 768px overflow 8px, trước và sau 409. Codex đo computed `.cu` padding 24px và `.cu-g-bar` padding/negative margin 32px. Claude đã so build HEAD cũ thấy lỗi có từ trước; không nhận đây là regression mới do payment UI.
- Script gốc: `C:/Users/DELL/AppData/Local/Temp/claude/s/728197520720/scratchpad/f9/harness.mjs`; run-final.txt và shots cùng thư mục. Bản Codex tự chạy nằm ở `C:/Users/DELL/AppData/Local/Temp/gradstudio-f9-review-dc60759fb86d49aeac36e26b1eaae6e5/`. Không sửa/xóa artifact cũ để làm nó giống kết quả mới.

## Việc cần hoàn tất

1. Sửa đúng box model/cascade gây tràn ngang, ưu tiên CSS F9 scoped. Đọc computed styles/rules thật để xác định rule thắng, không đoán chỉ từ source. Không hide overflow trên html/body/wrapper, không magic pixel bù 8px, không !important, không đổi breakpoint chỉ để né failure. Dùng spacing tokens và giữ bar sticky/static, dialog, aside đúng ở 360/768/1280 và quanh breakpoint 767/768/769. Nếu cần customer.css của Hằng, giới hạn tác động và smoke các trang Hằng bị ảnh hưởng; không sửa CSS F7 của Vy.
2. Giữ nguyên toàn bộ kiểm tra chức năng đã có. Kiểm thêm chữ phóng 200%, pending với draft dirty (lưu vẫn được, resume không tạo POST), loading/Retry/cancel và invalid details. Harness hiện chỉ so count/note ban đầu từ fixture với sau 409; chưa chứng minh giữ một edit chưa lưu. Bổ sung ca mở payment từ selection đã lưu, giữ POST pending, đổi selection/note trên gallery khi dialog đã đóng, rồi trả 409 và assert chính những edit chưa lưu vẫn còn. Thêm ca booking fetch lỗi/Retry trong lúc có edit chưa lưu. Không hạ assertion, lọc bỏ widths hoặc coi expected-failure là pass.
3. Lưu harness Node/CDP độc lập vào repo, ví dụ `checks/f9-payment-ui.browser.mjs`, để lần sau chạy lại được. Không thêm package/test runner hoặc đổi CI. Không hard-code path scratchpad/user/profile hiện tại; nhận client/build/screenshot paths và port qua arguments/env hợp lý. Kiểm port trước chạy, không kill process có sẵn; cleanup chỉ tiến trình/profile do harness tạo, không delete client/dist/. Vẫn chặn API và gateway hosts trong simulated mode, ghi rõ fixture không phải Express thật.
4. Build ra thư mục tạm tuyệt đối ngoài repo, chạy lại harness trên build mới, giữ report và screenshot ở đường dẫn ổn định theo layout repo khi phù hợp. Ghi report `checks/f9-payment-ui-acceptance-20261209.md` với command/revision/phạm vi thật; không chỉ trỏ vào temp có thể bị xóa. Phân biệt screenshot mock fixtures với studio data thật.
5. Kiểm browser với Express thật trên DB riêng nếu môi trường cho phép: route gallery đọc thật, GET booking cho dialog, một VNPay pending tạo bằng fake merchant/server sandbox URL generation, lượt create thứ hai nhận PO37 409 thật, UI giữ page/draft/notes và resume chỉ GET payment. Intercept/chặn external navigation, không truy cập gateway thật và không gọi ZaloPay upstream thật. Dùng fixture/test helpers hiện có để chuẩn bị trạng thái eligible và saved selection; không sửa production seed/helper vì tiện kiểm. Báo rõ setup nào dùng SQL/helper, API/browser nào chạy thật. Kiểm API payload không chứng minh đã giao dịch gateway thành công.
6. Chỉ dùng `127.0.0.1:55437/gradstudio_test`, container `gradstudio-hang-pg17-test`. Tất cả DB reset/seed/run tuần tự, không chạy nếu còn tiến trình khác dùng cùng DB. Port/profile riêng, không lấy port đang bận bằng cách dừng server khác. Không in secrets. Nếu không thể làm real Express smoke vì môi trường, báo đúng blocker và giữ mục pending; không gọi simulated harness là Express acceptance.

## Checks, hồ sơ và điểm dừng

Chạy npm run check, diff checks và client build tạm. Không cần full server/PA4 runner chỉ vì CSS/browser harness; nếu thật sự thay server thì đã ra ngoài scope, phải báo trước. PO36 vẫn còn 24 đỏ do chưa nối helper; không đổi assertions hay claim full suite xanh.

Tự ghi AI-LOG mới từ đồng hồ Asia/Saigon; Request chỉ dẫn brief path và commit, ghi đúng kiểm mình chạy so với Claude/Codex/GitHub. Không sửa root logs/brief hoặc logs:build. Giữ client/dist/ không stage/delete/ignore.

Dừng trước stage/commit/push. Bàn giao CSS diff, harness/report/screenshot paths, check counts thật và các phần acceptance còn thiếu. Nếu W3C/Accessibility pane chưa kiểm thì ghi pending. Không nhận toàn bộ F9 hoặc toàn bộ PA4 đã Done chỉ từ harness xanh.
