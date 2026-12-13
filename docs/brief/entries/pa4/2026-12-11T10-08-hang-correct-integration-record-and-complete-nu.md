### 2026-12-11 10:08 — Hằng — Correct the integration record, report the flaky test and complete Nu validation

## Request and scope

Tôi giao bạn đính chính hồ sơ tích hợp sau review của Codex, báo cho Yến về test bị chập chờn và bổ sung Nu trên HTML đã lưu. Giữ nguyên source/test và bằng chứng đỏ của lượt tích hợp. Không push, merge, Approve hoặc sửa PR trong lượt này. Không chạy agent khác.

Đọc CODEX.md ở workspace cha, AGENTS.md và brief tích hợp `docs/brief/entries/pa4/2026-12-11T09-31-hang-integrate-reviewed-pa4-updates.md` tại `7169561`. Kiểm branch/HEAD/index thực tế trước khi làm. Snapshot lúc Codex viết brief: branch `hang/pa4-staff-gallery-api`, HEAD `5a9d40d3b45383ca476f46bcb4c01b1dad09cc44`, `BACKEND.md` modified; report/evidence `checks/pa4-integration-20261211*` và Claude AI-LOG `docs/ai-log/entries/pa4/2026-12-11T09-57-hang-integrate-reviewed-pa4-updates.md` untracked; `client/dist/` untracked. Brief này phải được commit trước khi giao bạn.

## Correct two descriptions

1. Report và ghi chú mới trong `BACKEND.md` đang kết luận nguyên nhân chắc chắn là clock resolution/race, report còn nói “not a product failure”. Sửa để phân biệt fact với nhận định: full suite thực tế **FAIL 679/680**, tại assertion `Node actual clock also passed before release`, `R7-admin-payment-expiry.test.js:173`, trong callback giữ khóa và trước khi nhả khóa. Ba rerun file đạt 21/21. Các điều đó ủng hộ giả thuyết timing ở phần chuẩn bị test, chưa chứng minh chắc nguyên nhân và không biến full suite thành PASS. Nếu giữ số đo margin/offset, dẫn raw evidence và cách đo thực tế; nếu không có raw có thể đối chiếu, ghi rõ là chẩn đoán của phiên trước chưa được Codex xác minh. Không bịa số đo hoặc tái hiện lỗi để lấp dữ liệu thiếu.
2. Report ghi “26 customer HTML” nhưng Codex đếm thực tế **18 HTML khách + 8 HTML guard Admin**, cộng 4 output công cụ, tổng **30 file raw có trailing whitespace**. Sửa đúng phân bố. Tạo danh sách chính xác 30 path trong report hoặc manifest riêng để lần kiểm staged chỉ exclude đúng các path đó. Bốn output là `client-build.txt`, `runner-tests.txt`, `customer-catalogue-16.txt`, `customer-catalogue-32.txt` trong thư mục evidence. Không sửa byte raw hoặc bật blanket exclusion.

Giữ lịch sử kết quả, thêm mục đính chính có clock Asia/Saigon. Bạn tự thêm dòng **Update** vào Claude AI-LOG hiện có, giữ nội dung lịch sử, ghi kết quả/nhận định được sửa và Request chỉ trỏ brief này cùng commit chứa brief. Không viết hoặc dự thảo Codex AI-LOG.

## Inform Yến, with evidence and the correct tag

Tôi cho phép bạn đăng **một issue comment** trên PR #77 về test chập chờn này, sau khi đọc comment/review mới để tránh đăng trùng. Tag **@liberosis121**; có thể tag thêm **@NhatVy177** vì Vy đang phối hợp review. Viết tiếng Việt lịch sự, dễ thương, có cảm ơn, không agent attribution/co-author/sign-off.

Nội dung cần có: source/test SHA đang kiểm; cây tích hợp `5a9d40d`; tên test và vị trí assertion; targeted 86/86, full suite 679/680 và ba rerun 21/21 với attribution đúng là các checks Claude chạy trong lượt tích hợp trước; lỗi xảy ra trước release, timing là nghi vấn cần Yến xác minh. Nhờ Yến kiểm sự đồng bộ giữa giờ Node và điều kiện chờ DB, giữ nguyên mục tiêu regression chờ khóa qua deadline. Không yêu cầu bỏ assertion/skip test hoặc sửa checker để xanh. Không hứa đã xác minh sản phẩm không có lỗi. Không tự sửa file test/shared fixture của Yến/Vy.

Các file evidence chưa publish: nếu dẫn commit/path local, ghi rõ **chưa push, người khác chưa đọc được trên GitHub**, không tạo link blob giả. Có thể trích ngắn lỗi/summary đã khử dữ liệu nhạy cảm để Yến hiểu ngay. Đăng qua UTF-8 body-file hoặc structured API, đọc lại xác nhận tài khoản/nội dung/tag và lưu URL thật. Nếu đã có phản hồi phù hợp mới hơn, ghi lại thay vì đăng lặp. Nếu lỗi tool, không spam/probe.

## Complete Nu on saved documents

Lỗi cũ là runtime Java được gọi không tương thích. Codex kiểm `java` đang trỏ Temurin 11.0.33; hai đường dẫn lịch sử `C:/Program Files/Android/openjdk/bin/java.exe` và `C:/Program Files/Android/Android Studio/jbr/bin/java.exe` không có. Không suy ra đã kiểm hết mọi runtime trên máy.

Tìm runtime Java 17+ đã có ở các vị trí tooling phù hợp trước. Nếu chưa có, được dùng archive runtime chính thức trong thư mục tạm để chạy checker: lấy từ nguồn nhà phát hành, xác minh checksum và version. Không cài installer/toàn cục, sửa PATH/JAVA_HOME hệ thống hoặc thêm dependency repo. Nếu không tải/xác minh/chạy được, báo hạn chế thật, không đánh dấu Nu PASS.

Dùng đúng `vnu.jar` đã dùng cho evidence cũ nếu còn, xác minh version/hash và gọi Java bằng đường dẫn tuyệt đối hoặc PATH chỉ trong process. Validate **26 HTML đã lưu** (18 khách, 8 guard), giữ file đầu vào và hash nguyên vẹn. Không cần DB, Docker, browser hoặc chạy lại full suite để kiểm HTML có sẵn. Không cần gateway/SMTP. Nếu checker hoặc config đòi network ngoài phạm vi, ghi rõ; không dùng dịch vụ công khai để upload dữ liệu tùy tiện.

Lưu kết quả bổ sung ở thư mục mới riêng trong `checks/pa4-integration-20261211/`, gồm danh sách input path/hash, runtime/checker version/hash, lệnh, exit code và errors/warnings từng file. Không sửa `results.json` cũ từ 47/48 thành 48/48 hoặc thêm check vào các lần 78/78, 77/77 đã chạy không Nu. Report tách lần Nu bổ sung khỏi browser evidence cũ. Nếu HTML có lỗi thật, lưu finding, không sửa HTML snapshot/source để làm xanh.

## Preserve and hand over

- Giữ toàn bộ 224 file evidence gốc byte/hash, payload review cũ và 99 file `client/dist/`. So danh sách/hash đầu-cuối bằng cùng thuật toán; file Nu/manifest mới phải tách rõ khỏi danh sách gốc.
- Không sửa sản phẩm, test, shared helper, contract, seed, checker, runner hoặc các merge commit. Không rebase/amend/reset/stash. Không tác động DB hay tự khởi động Docker trong lượt này.
- Binary `gallery.md:443` vẫn FAIL; server full suite vẫn FAIL theo lần chạy đã lưu. Nu bổ sung không thay thế test server hoặc CI published #84.
- Chạy Prettier cho hồ sơ chỉnh/bổ sung, `npm run check`, kiểm whitespace đúng các file mới/sửa, giữ đúng 30 raw exclusions. Không format lại evidence gốc hoặc root logs/logs:build.
- Bàn giao diff đính chính, Nu report/raw results, URL comment Yến hoặc lý do chưa đăng, findings và danh sách file/English commit messages. Dừng trước stage, commit và push; tôi sẽ review hồ sơ rồi quyết định bước tiếp theo. Bạn chỉ dọn runtime/thư mục tạm do bạn tạo khi đã lưu đủ evidence cần thiết.
