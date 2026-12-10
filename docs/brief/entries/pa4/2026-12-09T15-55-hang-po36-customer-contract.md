### 2026-12-09 15:55 — Hằng — Define the customer PO36 contract before endpoint integration

Ưu tiên PO36 phía Hằng để phối hợp Yến. Lượt này chỉ chốt contract và hồ sơ bàn giao; chưa sửa production code, mock, tests hoặc shared helpers. Contract được review/commit riêng trước regression và implementation ở lượt sau.

## Điểm xuất phát và giới hạn

- Repo `grad-studio`, nhánh `hang/pa4-staff-gallery-api`, HEAD trước brief `94f0b37`. Kiểm Git thực tế. Tracked tree/index sạch ở lần kiểm gần nhất; `client/dist/` untracked, giữ nguyên.
- Draft PR thay #80 là #84: https://github.com/NhatVy177/grad-studio/pull/84, reviewer Vy. Không merge/push/sửa PR, không đóng #80. Việc tiếp tục PO36 không có nghĩa PR đã Ready.
- Codex vừa đọc GitHub run `48263380039`: gates SUCCESS, backend FAILURE; PA4 8/14 files, tổng 136/172 examples. Lỗi upload có thông báo UPLOAD_DIR chưa cấu hình; thiếu các endpoint Admin vẫn hiện trong report. Đây là kết quả GitHub, không phải kiểm tra Claude vừa chạy. Không sửa workflow để xử lý trong lượt contract này.
- Không chạy thêm agent, không tự triển khai tính năng thay owner. Không sửa file của Yến/Vy hoặc nhân bản helper để né ownership. Không coi tin nhắn soạn cho Hằng là đã gửi hay đã được Yến phản hồi.

## Đọc trước

`AGENTS.md`, `docs/design/po36-conversation-core.md`, migration 009, `server/src/services/conversation-core.js`, contract catalogue/customer/Admin, `server/src/services/conversations-customer.js`, repository/controller tương ứng, và tests customer/PO36 hiện có. Shared helper và schema invalidated đã có; endpoint khách chưa nối. Các đoạn open points trong customer contract đã cũ phải được đối chiếu với helper thật, không yêu cầu Vy viết lại helper.

## Quyết định nghiệp vụ phía Hằng

Hằng được quyền chốt chi tiết nghiệp vụ thường lệ rồi thông báo nhóm. Những quyết định dưới đây là phạm vi contract khách; phần Admin cần bàn giao Yến, chưa được nhận là Yến đã sửa hoặc phê duyệt DTO mới.

1. Sau routing, một bookingRequest hợp lệ tới hội thoại chưa có booking phải được so với bookingRequest khách mới nhất đã persisted trong chính hội thoại, trước khi append yêu cầu mới. Không so với giờ proposal của Admin. Giờ mong muốn 09:00 và giờ đã tư vấn 13:00/14:00 không tự làm yêu cầu chỉ đổi trang phục trở thành đổi giờ.
2. Dùng đúng hành vi helper: thay preferred instant/package/headcount, shootType khi không chọn package, hoặc extra không được phân loại trang phục thì invalidates proposal pending hoặc accepted. Đổi Trang điểm luôn invalidates, kể cả package đã gồm makeup. Không có request cũ thì bảo thủ invalidates. Extras là sets; đổi thứ tự, request tương đương và chỉ thêm/bớt trang phục giữ proposal.
3. Nguồn costumeExtras: allowlist tường minh do server quản lý gồm `Thuê áo cử nhân` và `Thuê áo dài`, khớp tên canonical catalogue hiện có. Catalogue public chỉ có name/description, chưa có flag classification; không thêm endpoint/field catalogue hoặc migration trong lượt này. Không nhận costumeExtras từ body, không suy từ prefix/mô tả, không coi mọi extra ngoài Trang điểm là trang phục. Allowlist phải nhận biết cả trang phục bị bỏ khỏi request cũ, không chỉ những tên có trong request mới.
4. Hợp đồng customer currentProposal: giữ proposalId và toàn bộ snapshot; status thêm `invalidated`. Khi status invalidated, trả `invalidationReason` bằng đúng `Khách đã gửi yêu cầu đổi giờ`; với trạng thái khác không có field này. Chỉ thêm metadata tối thiểu này, không thêm timestamp public nếu không cần. Không rewrite proposal/proposalAnswer messages cũ, không xóa lịch sử hoặc answered_at. Đánh dấu rõ đây là mapping customer cần Yến đồng bộ trong DTO Admin, chưa chỉnh file của Yến.
5. Khi invalidates: conversation chuyển Đang tư vấn, current proposal pointer vẫn trỏ proposal cũ đến khi Admin gửi proposal mới. Trả lời current invalidated proposal: 409 INVALID_STATUS với đúng reason trên. Giữ thứ tự error của answerProposal thực tế: auth/validation/ownership, booked/completed, proposal thuộc thread, replaced, invalidated, already answered. Đừng biến mọi lỗi cũ thành cùng reason. Request bị từ chối không append và không invalidates; plain text không thay agreement.
6. Khóa/transaction: helper invalidation và append request cùng transaction và conversation lock, tôn trọng routing lock/customer thread lock hiện có. Booking tạo trước thì request phải theo routing booked-thread và không phá agreement của thread nguồn; invalidation trước thì tạo booking từ proposal cũ phải bị từ chối. Không viết lại helper và không đặt append sau khi helper đã tự commit. Đây là yêu cầu để regression/implementation lượt sau, chưa claim endpoint đã làm.
7. Bàn giao booking extras cho Yến: nếu chỉ thay trang phục thì giữ accepted proposal snapshot/time/price/headcount/makeup, nhưng booking chọn costume subset từ request persisted mới nhất trong cùng hội thoại, giữ non-costume extras từ proposal. Yến đọc dưới cùng transaction/conversation lock của bước guard + tạo booking. Không copy toàn bộ request mới đè snapshot đã đồng ý, không mutate proposal để làm nó giống request. Ghi rõ nếu request/guard không bảo đảm tương thích thì không được âm thầm tạo booking từ dữ liệu lệch. Implementation và contract bookings-admin thuộc Yến; không sửa thay.

## File được sửa và cách kiểm

- Sửa `docs/api/conversations-customer.md`: thay open points đã giải quyết bằng quy tắc thật, DTO/status/error, Changes, và ví dụ HTTP nhất quán với thứ tự fresh-seed PA4. Không để đoạn cũ khẳng định chỉ có ba proposal statuses hoặc PO36 chưa có quyết định mâu thuẫn với phần mới. Nêu rõ production endpoint còn pending implementation.
- Có thể ghi tài liệu bàn giao mới trong `checks/` về PO36 customer/Admin, liệt kê mapping cần Yến đồng bộ, schema/helper đã có, source costumeExtras đã chốt và plan regression. Không sửa `docs/api/conversations-admin.md`, `bookings-admin.md`, shared design/helper/schema hoặc PO-DECISIONS thay owner.
- Giữ immutable PA3 snapshot/manifest, không đổi mock hoặc checker để match contract PA4 mới. Đọc các ví dụ customer hiện tại: request đổi package/time lúc proposal pending sẽ làm precondition/decline phía sau thay đổi. Thiết kế sequence hợp lệ và giải thích từng thay đổi expected do contract PO36, không sửa expected để ép implementation cũ qua.
- Cần ít nhất ví dụ invalidation với proposal ID seed thật và answer409 khi khả thi trong sequence. Không bịa generated ID, account hay endpoint; không thêm seed để tiện ví dụ. Các luồng accept/replacement/race cần ID đọc động đưa vào kế hoạch HTTP regression nếu checker tĩnh không biểu diễn được. Không bỏ coverage có sẵn để tránh vấn đề precondition.
- Kế hoạch regression cho lượt sau phải gồm pending/accepted, thay time/package/headcount/makeup, costume add/remove và order-only, repeated request, invalidated answer, rollback/400/403/404, plain text, reroute booked/completed, và hai thứ tự race với booking creation. Phân biệt helper adapter tests đã có với test production endpoint; chưa merge endpoint Yến thì chưa claim race production liên vai trò đã xanh.
- Chạy `npm run check`, diff check, contract-targets 4 tests và kiểm PA3 snapshot không đổi. Đây là contract-first nên production contract PO36 có thể chưa xanh; không reset DB/chạy full server để lặp kết quả không liên quan, không báo pass nếu chưa chạy.

## AI-LOG và điểm dừng

Tự ghi entry thật từ đồng hồ Asia/Saigon ở docs/ai-log/entries/pa4. Request chỉ dẫn đường dẫn brief và commit nhận được, không nêu ai soạn brief. Phân biệt checks tự chạy với GitHub/Codex/baseline. Không sửa root logs/brief hoặc logs:build.

Dừng trước stage/commit/push. Báo file/diff, quyết định contract, những mục cần gửi Yến, checks thật và nhóm commit đề xuất. Chưa viết regression/source để contract được commit riêng trước; sau review sẽ giao regression đỏ rồi mới implementation.
