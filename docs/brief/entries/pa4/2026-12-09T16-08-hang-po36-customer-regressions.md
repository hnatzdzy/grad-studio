### 2026-12-09 16:08 — Hằng — Add customer PO36 regressions before implementation

Sau khi contract PO36 và hồ sơ bàn giao vừa được review đã commit riêng, viết regression cho endpoint khách. Kiểm history để xác minh contract đã commit trước test; không làm trên contract còn uncommitted. Nhánh `hang/pa4-staff-gallery-api`; không đổi nhánh hoặc merge các nhánh Admin. Đọc `AGENTS.md`, `docs/api/conversations-customer.md`, `checks/po36-customer-admin-handoff-20261209.md` (bao gồm correction mục E), helper PO36 và tests hiện có trước khi viết.

## Phạm vi

- Chỉ thêm test customer PO36 và fixture riêng nếu thật sự cần, cùng AI-LOG. Chưa sửa production source, shared helpers/tests của Vy, seed chung, mock, workflow hoặc contract. Không sửa assertion cũ/skip để có baseline đẹp. Nếu test cũ cần sửa theo contract mới, báo tên test, lý do và proposed expected riêng để review.
- Test dùng HTTP thật tới production customer routes. Có thể dùng `proposeTime` hiện hữu hoặc SQL setup tối thiểu để chuẩn bị proposal; ghi rõ setup không phải Admin endpoint. Chưa có production Admin API trong cây này nên không gọi endpoint chưa tồn tại rồi nhận 404 là regression PO36.
- Dùng DB test duy nhất `127.0.0.1:55437/gradstudio_test`, fake secrets/merchant; không in secret, không gọi gateway thật. Seed/reset và suites chạy tuần tự. Không chạy thêm agent. Giữ nguyên `client/dist/`.

## Bằng chứng cần có

1. Pending và accepted: mỗi ca chỉ thay một yếu tố hợp lệ so với customer request cũ (ngày/giờ, package, headcount với package perPerson, shootType khi không chọn package, makeup add/remove). Chuẩn bị baseline phù hợp để không lẫn headcount change với package change. Request qua production validation và trả 201, proposal thành invalidated, reason chính xác, conversation Đang tư vấn.
2. Kiểm GET list/detail và response write đều map reason chỉ khi invalidated; trạng thái khác không có field, không trả null. Snapshot, proposalId, answered_at và lịch sử cũ giữ nguyên.
3. Equal request, extras order-only, costume add và costume removal đều giữ agreement. Phải có ca order-only độc lập và ca removal với costume đã ở request cũ. Dùng 09:00 requested và 13:00/14:00 proposed để bắt việc so sai mốc giờ; đừng so request trực tiếp với proposal milestones.
4. No previous request invalidates bảo thủ. Repeated requests sau invalidation append đúng một message mỗi lần nhưng không đổi invalidated_at/reason hoặc hồi sinh proposal. Plain text không invalidate/revive pending, accepted hoặc invalidated.
5. Answer current invalidated proposal bằng accepted/declined đều 409 đúng message, không thêm answer. Có control replaced-and-invalidated trả replaced message trước reason; non-invalidated already-answered vẫn giữ message cũ. Có thể setup trạng thái invalidated bằng SQL để test mapper/answer độc lập; báo rõ ca setup này có thể đã xanh trước khi nối sendMessage.
6. 400/401/403/404, bao gồm costumeExtras lạ trong HTTP body, không mutate thread/proposal/message. Kiểm snapshot DB, không chỉ status HTTP. Rollback sau append failure phải hoàn tác cả invalidation lẫn message; dùng constraint/failure injection cục bộ của test được cleanup, không sửa helper production chỉ để tạo lỗi.
7. Routing booked/completed: chỉ thread nhận request bị xét invalidation; source đã booked/completed giữ nguyên. Với booked thread không có open thread phải tạo mới đúng routing. Mỗi test kiểm rõ receiving conversationId.
8. Race hai thứ tự: request production endpoint với booking-side shared `withBookableProposal` dưới transaction/lock có kiểm soát. Nếu dùng adapter hoặc repository setup để insert booking, gắn nhãn đây chưa phải production Admin end-to-end. Booking thắng thì request route lại; request thắng thì guard từ chối và không insert booking. Không chỉ Promise.all rồi đoán đã phủ cả hai thứ tự. Nếu harness không thể điều khiển đáng tin cậy mà không sửa shared helper thì báo thiếu bằng chứng, không dựng claim pass.
9. Unknown non-costume extra: chỉ kiểm qua HTTP nếu fixture catalogue riêng có extra hợp lệ, không gửi extra không tồn tại rồi lấy 400 validation làm bằng chứng invalidation. Không sửa seed chung. Setup phải đọc được bằng production validation và cleanup tuần tự.

Chưa thêm source classification constant trong lượt test. Tests mô tả hành vi hai costume names từ contract, không tự thêm shared module hoặc duplicate production helper. Địa điểm một nguồn constant cho cả Hằng/Yến còn cần phối hợp Vy ở lượt implementation, không giả định đã được phép sửa shared ownership.

## Chạy và bàn giao

- Chạy targeted file mới một lần trên baseline source chưa sửa, ghi số đỏ/xanh và từng failure đúng assertion nghiệp vụ. Import/harness/env/404 do endpoint chưa có không được gọi là regression đỏ hợp lệ. Control có thể xanh; không ép mọi test đỏ.
- Không lặp full server suite/PA4 runner khi chưa đổi source. Chạy `npm run check`, diff check và xác minh source/contract/seed/shared files không đổi.
- Tự ghi AI-LOG theo clock Asia/Saigon; Request chỉ dẫn brief path và commit nhận được, ghi đúng checks tự chạy, baseline đọc lại và giới hạn race. Không sửa root logs/brief hoặc logs:build.
- Dừng trước stage/commit/push. Đề xuất commit test đỏ riêng với log riêng; sau review/commit mới nhận lượt implementation. Không yêu cầu Hằng tự stage/commit hoặc tự chép AI-LOG thay.
