### 2026-12-12 10:19 — Hằng — Kiểm tra và phản hồi PR #77, #91, #93, #84

Tôi giao bạn kiểm tra cập nhật mới nhất của PR #77, #91, #93 và #84, trả lời những comment cần phản hồi, và đăng review khi tôi thực sự được nhờ review. Đồng thời xác minh việc binary `gallery.md:443` đã có quyết định chưa, và giải thích phần việc của tôi còn phụ thuộc gì vào quyết định đó.

## Context và quyền thao tác

- Đọc `../CODEX.md`, ưu tiên quy tắc từ 11/12/2026, rồi `AGENTS.md`, `CLAUDE.md`. Các snapshot cũ phải đối chiếu với Git và GitHub hiện tại.
- Local lúc soạn brief: nhánh `hang/pa4-staff-gallery-api`, HEAD `b574e2607ca8e63c6d49baafe2ec7f0b402cad88`, tracked tree/index sạch. Published #84 là `1a01e62873d93edc6ba41e574c43bf34fecf96f9`. Không coi các commit hồ sơ local chưa push là nội dung đã có trên GitHub.
- Giữ nguyên `client/dist/` và 360 PNG evidence đang để local; lập danh sách/hash đầu và cuối, không stage hoặc xóa chúng.
- Tôi cho phép bạn đăng phản hồi tiếng Việt cần thiết trên bốn PR này; với yêu cầu review thực sự, đăng review dạng COMMENT sau khi kiểm code/diff/evidence. Không cần xin lại quyền đăng trong phạm vi này.
- Tag người đang trao đổi: Vy `@NhatVy177`, Yến `@liberosis121`; khi trả lời cả hai thì tag cả hai. Viết lịch sự, có lời cảm ơn, không có dòng ghi công AI/agent. Xưng hô tự nhiên như tôi đang trả lời đồng đội.
- Chưa cho phép Approve, Request changes, merge, chuyển Ready, đổi base/mô tả PR, resolve thread, push hoặc tích hợp nhánh vào cây làm việc. Không sửa source, test, contract, seed, checker, runner hay workflow trong lượt review này. Không chạy agent khác.
- Được fetch/read-only hoặc tạo bản sao riêng để review; không checkout đè cây của tôi, không rewrite history/global Git config. Nếu phát hiện lỗi, đưa bằng chứng và yêu cầu tác giả xử lý.

## Đọc yêu cầu đúng vai trò

Đọc description, issue comments, reviews và inline threads, kể cả nội dung đã edit; phân biệt tag để thông báo/phối hợp với lời nhờ review. Không mặc định mọi tag `@TrucHang676` là yêu cầu review. #92 trước đây nhờ Vy review, còn tôi phối hợp tích hợp; không lặp lại cách hiểu sai đó và không đăng gì lên #92 trong lượt này.

Với comment chỉ báo phạm vi và không cần trả lời, ghi nhận trong report, không tạo câu trả lời rỗng. Với câu hỏi/đề nghị còn mở, trả lời đúng việc, dẫn SHA/kết quả/URL thật. Đọc lại phản hồi của chính tôi trước để tránh đăng trùng. #84 là PR của tôi: không tự review/approve PR này.

## #77 — xác nhận việc tích hợp và phản hồi mới

- Snapshot head `b325a1f9656019d697e04914a8fa3f7b0d46c5ab`, vẫn Draft. Kiểm lại trước thao tác.
- Đọc comment của Vy `7626378208`: Vy đã review thay đổi đồng bộ `f3c80e8`, xác nhận `b325a1f` có trong published #84 `1a01e62`. Đối chiếu ancestry và hồ sơ đã có, không giao merge lại.
- Nếu cần trả lời việc Yến nhờ ghép/rerun, dẫn merge `365673bf554c496d4d64fb989c708949f2c963e1`, report R7 hiện có và kết quả 680/680 trên cây tích hợp đúng SHA; tag Yến/Vy, cảm ơn. Không nhận kết quả cũ là lượt bạn vừa chạy.
- Giữ kết quả FAIL 679/680 cũ trong lịch sử; lần xanh sau không chứng minh nguyên nhân lần FAIL. Không đọc lại toàn bộ hàng nghìn file hay chạy full suite nếu không có delta mới cần xác minh.

## #91 — review lại sau bản sửa

- Snapshot head `66302b995f31217bf4631d3d6a3528782840d943`, base #84 `1a01e62`, có review request cho tôi. Review COMMENT trước ở `ff3bdf2`: https://github.com/NhatVy177/grad-studio/pull/91#pullrequestreview-6296339061.
- Đọc comment `7626766461`, `7626930648`, diff từ head đã review tới head mới và toàn bộ phạm vi bị ảnh hưởng. Kiểm việc merge base `bd0f48d2`, contract `367464bb` trước code, test cancelled `802fbdac` trước source `82eaf46b`, nội dung docs và câu mời đánh giá booking đã hủy.
- Tôi đã chấp nhận phạm vi hẹp thêm import/card BookingReview trong `BookingDetailPage.jsx` ở trao đổi trước. Không mở rộng quyền này sang export lịch hoặc các thay đổi màn khách khác. Kiểm diff thực tế có đúng phạm vi không.
- Đọc CI run `48822202596` đúng SHA: Vy báo server 699/699, gates xanh, PA4 195/196 và 14/15 file, chỉ gallery binary đỏ. Phân biệt push CI, merge-result CI và benchmark local; xác minh base đã nằm trong head, không lặp finding thiếu base nếu đã sửa.
- Kiểm API ownership/privacy, trạng thái được đánh giá, duplicate/concurrency, field validation và UI loading/error/Retry/empty ở phần thay đổi. Đối chiếu evidence và test, không chỉ đọc tóm tắt.
- Đăng một review COMMENT cập nhật: góp ý cũ nào đã sửa, finding mới nếu có, giới hạn kiểm chứng và trạng thái CI. Không tự nâng thành Approve vì không có lỗi source chặn.

## #93 — review mới account menu và chuông khách

- Snapshot head `953a3c25dcc3f48e2f9fd64d96d64a15446ad577`, base #84 `1a01e62`, 56 file, có yêu cầu tôi review. Đọc toàn bộ diff và evidence liên quan.
- Phạm vi gồm PublicHeader/PublicLayout nhánh khách; CustomerAccountMenu, CustomerNotifications/context/CSS/API; contract notifications-customer; routes/controller/service/repository; migration 013; test và hồ sơ. Migration 012 được #91 sử dụng: kiểm khả năng cùng tồn tại, không coi hai PR đã được chạy chung.
- Kiểm auth/role/ownership, isolation Linh/An, dữ liệu public/SQL, đọc một/tất cả, tính bền vững PostgreSQL và reload; lỗi ghi read vẫn điều hướng đúng và cảnh báo không rò sang tài khoản khác. Kiểm trạng thái unread và request cũ khi đổi tài khoản/unmount.
- Kiểm keyboard Enter/Tab/Escape, ngoài popup, focus restoration có tôn trọng người dùng đã chuyển focus, nhãn/semantics, 360/768/1280 và chữ lớn. Header mới có thể ảnh hưởng chiều cao header mà F9 đo: đối chiếu `useBarSticks.js` và regression focus hiện có, không sửa hook của tôi hoặc source Admin.
- Đối chiếu thứ tự contract/test/API/UI và các lần fixture/token correction; giữ các lần FAIL trung gian đúng vị trí, không tính chúng vào acceptance.
- CI run `48831083026` đã hoàn tất, không còn chỉ là running như description: Codex đọc log thấy server 685/685, fail 0; gates SUCCESS; backend FAILURE ở `gallery.md:443`, 14/15 file. Xác minh thêm tổng ví dụ từ log trước khi dùng số. Browser 48/48/Nu là số tác giả báo cho tới khi bạn tự kiểm.
- Đăng review COMMENT, tag Vy, nêu finding có path/line và tác động hoặc kết luận không có lỗi chặn trong phạm vi đã kiểm; giữ giới hạn CI và kiểm tay.

## #84 và quyết định binary

- Đọc comment Vy `7626378887` review published `1a01e62`: source chưa thấy blocker mới nhưng giữ Draft/unmerged vì binary và kiểm tay còn mở. Trả lời phần cần xác nhận, không biến COMMENT này thành Approve.
- Comment `7628079191` báo trước export `.ics` trên nhánh riêng là thông báo phạm vi, không phải review/approve #84. Không đồng ý thay tôi cho sửa màn khách hay tích hợp tính năng mới. Nếu cần quyết định ownership thì soạn câu hỏi để tôi chốt, vẫn tiếp tục các việc độc lập.
- Tìm và đọc quyết định binary mới trong bốn PR và các issue/tài liệu được dẫn trực tiếp. Báo ai quyết, thời điểm, URL và phạm vi áp dụng. Phân biệt đề xuất nội bộ, ngoại lệ được duyệt và cập nhật checker chính thức; không thấy quyết định thì ghi chưa tìm thấy, không suy từ một lần CI xanh.
- Đặc biệt đối chiếu lịch sử #91: adapter từng cho 196/196, nhưng comment `7616022841` rút kết quả đó khỏi căn cứ approve và commit `e90ef2b8` đã gỡ adapter. Kết quả hiện tại phải theo checker gốc. Không tự phục hồi adapter, bypass binary, bỏ strict, đổi response ảnh hoặc contract để xanh.
- Giải thích ngắn cho tôi: code thuộc phạm vi tôi đã hoàn thành đến đâu; binary còn chặn full strict/required CI/merge cuối không; những việc nào vẫn làm độc lập được. Không nói toàn bộ task chỉ còn binary. Đối chiếu checklist hiện có: 10 lỗi F-D native ngày/giờ cần kiểm tay, accessibility thực tế và giao dịch sandbox/evidence còn mở tới khi có xác nhận thật. Không bịa phần trăm tiến độ.

## Kiểm tra, đăng và bàn giao

Ưu tiên read-only và check phù hợp delta. Nếu cần DB, chỉ dùng `127.0.0.1:55437/gradstudio_test`, container `gradstudio-hang-pg17-test`, chạy tuần tự; không dùng DB tác giả, không reset song song. Nếu Docker chưa chạy thì báo giới hạn, không tự bật Docker trong lượt này. Không gọi gateway/SMTP thật, không in secret. Không chạy full suite lặp để lấy xanh.

Ngay trước mỗi lần đăng, kiểm head và comment/review hiện tại. Head đổi thì đọc delta trước; đã có phản hồi tương đương thì không đăng trùng. Gắn review với SHA thật, dùng payload có nội dung rõ ràng. Nếu API lỗi, giữ payload và lỗi thực, không probe/spam hoặc khẳng định đã đăng khi chưa có URL. Sau đăng đọc lại tài khoản, SHA, nội dung và inline positions, báo URL thật.

Viết report tiếng Anh dưới `checks/`, có bảng từng PR: request thực tế, SHA/base, finding, kết quả tự chạy so với đọc của CI/tác giả, đã trả lời hay không và lý do/URL. Có mục riêng kết luận binary và checklist phần tôi còn mở. Nếu có nội dung vượt quyền, chỉ để draft.

Bạn tự ghi AI-LOG thực tế bằng tiếng Anh trong entry riêng theo giờ đọc từ đồng hồ; Request chỉ trỏ brief này và commit chứa nó. Ghi đúng ai chạy kiểm tra, lỗi và cách sửa nếu có. Không viết AI-LOG cho Codex. Chạy `npm run check`, kiểm whitespace cả file untracked; Markdown bị ignore không được gọi là đã format-check nếu chưa dùng cách kiểm riêng. Bàn giao nhóm file/message tiếng Anh và dừng trước stage, commit, push. Không sửa hồ sơ lịch sử hay evidence cũ để thay FAIL thành PASS.
