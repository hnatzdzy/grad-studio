### 2026-12-10 14:30 — Hằng — Align gallery and staff expiry checks with the approved payment-clock policy

Bạn sửa source gallery/staff của Hằng theo policy Vy đã chốt, sau khi các regression đỏ được commit riêng. Không sửa shared helper/payment source của Vy, source Yến, settlement receipt clock, F5 hoặc O1 của UI khách.

## Preconditions and baseline

- Branch `hang/pa4-staff-gallery-api`, HEAD trước các commit regression/hồ sơ/brief: `db108fc307b02c4a8a31c9ee01559c79178a97d4`. Tracked tree/index sạch, no MERGE_HEAD. `client/dist/` và năm file expiry audit untracked, các file khác không còn pending.
- **Trước khi giao lượt source này**, Codex phải được Hằng duyệt và commit riêng hai test files, audit records và brief. Commit test đỏ phải là ancestor của source fix; kiểm Git history/hash khi bắt đầu. Bạn không tự commit hoặc sửa source nếu test vẫn chưa được commit. Request của AI-LOG trỏ brief và commit chứa brief, không phải commit nguồn trước đó.
- Regression files đã review: `server/test/gallery-expiry-clock-regression.test.js` blob `9c85497b6e1ffd6e6b16694586d806cf6d8f4960`, fixture `server/test/fixtures/gallery-expiry-clock-regression.js` blob `1805572f7e38a6b958127d99ca57573725c55e29`. Claude đã chạy6tests/4pass/2HTTPfail; Codex review source/hash, không rerun DB. Case repository giả định giờ tương lai đã chuyển thành diagnostic, không đưa lại thành regression đỏ.
- Test đỏ đã được Codex commit riêng theo duyệt của Hằng tại **`264646233de83e0f1f9fc2961275d8cc8293b02a`**. Xác minh commit này là ancestor trước khi sửa source; không tạo lại hoặc nới các regression này.
- Records: `checks/expiry-clock-regression-audit-20261210.md`, AI-LOG10:50 và11:02. Đọc dated correction và Codex review trước, giữ lịch sử cũ.
- Published #84 vẫn `a8f6a80`, CI641/641/gatesgreen/PA4binary-only là cây đó; không chứa các red tests hay UI changes local mới. User chưa duyệt push lượt này. Lời Vy nhờ push là phối hợp owner, không thay user approval push/merge GitHub.

## Policy confirmed by Vy through Hằng

1. **Staff PATCH:** lấy lại giờ thực ngay sau khi giữ được khóa booking, trước lúc kiểm khoản chờ thanh toán và đổi trạng thái việc. Dùng `ctx.now()` cho hạn nghiệp vụ theo APP_NOW; dùng `new Date()` sau khóa cho hạn gateway.
2. **Gallery:** dùng chung `paymentExpired`/`gatewayDeadline` với payments. Read-only lấy giờ lúc kiểm dữ liệu; thao tác có chờ khóa lấy lại giờ sau khóa.
3. **Legacy VNPay:** cho phép fallback từ URL đã lưu phía server qua hàm xác thực URL hiện có. Case hồi quy là constructed pre-`3344ebe` shape; chưa xác nhận có trên deployed DB.
4. **Settlement:** giữ nguyên thời điểm nhận kết quả trước khóa để phân loại tiền đến hạn/muộn. Không đổi nó sang giờ sau lock hoặc thời điểm ghi DB.

Không cần xin lại quyền gọi các helper hiện có. Nếu phát hiện phải đổi source/chữ ký helper của Vy, dừng phần đó và nêu nhu cầu; không nhân bản helper để né ownership.

## Source scope and invariants

- Các file dự kiến: `server/src/repositories/gallery.js`, `server/src/services/gallery-state.js`, và call sites thuộc gallery/staff của Hằng khi cần. Đọc toàn bộ call sites trước khi đổi signature. Không đổi payment repositories/services, `gateway-deadline.js`, shared clock/app/db/test helpers, booking/Admin source, schema/migration hoặc seed source.
- Bỏ cơ chế quyết định gateway expiry riêng bằng implicit `CURRENT_TIMESTAMP` của transaction start. Tái sử dụng helper hiện có với business/actual clocks tách biệt và capture point đã duyệt. Có thể thêm tham số giờ thực trong module Hằng để truyền explicit clock, không sửa clock hệ thống hay tạo nguồn giờ thứ ba.
- Lock order hiện có giữ nguyên. Capture actual time sau **booking lock đã acquire** cho mọi đường Hằng có chờ khóa và dùng chung state, không chỉ sau BEGIN hoặc trước awaited lock. Kiểm staff status/editing/report và gallery selection/receive call paths để không sót cơ chế cũ; không mở rộng feature hoặc đổi rule của chúng.
- Chỉ pending attempts mới được phân loại expired; paid/failed vẫn terminal, late receipt không thành paid, seed/no-gateway theo business clock. Read-only gallery/staff không ghi trạng thái payment, receipt, URL hay backfill metadata. Migration010 vẫn là nơi sở hữu persisted backfill.
- Đọc đủ trường để helper nhận provider/stored gateway deadline/trusted URL, nhưng không public gateway payload hoặc secret qua DTO. Malformed/untrusted URL không được coi là gateway deadline.
- `remainingPayments`, resume/hold information và deadline dùng cho message phải nhất quán theo helper, gồm legacy URL-only attempt còn hạn/hết hạn. Kiểm cả `liveUntil`/`expiresAt`/hold notice, không chỉ đổi cờ expired trong khi vẫn hiển thị một hạn nghiệp vụ không phù hợp. Không giả tạo settled receipt hoặc sửa snapshot để đạt assertion.
- Giữ endpoints, status/error shapes và dữ liệu kinh doanh. Đối chiếu contract hiện có; nếu thực sự cần đổi contract observable ngoài policy đã mô tả, báo trước để tách contract commit, không âm thầm đổi cùng source.

## Regression and verification

1. Chạy hai regression đã commit trên source trước sửa nếu chưa có bằng chứng chạy đúng bytes/tree đó, ghi red2/green4 thật; không đổi hai assertion lỗi để chấp nhận409/pending. Không chạy lại chỉ để lặp một bằng chứng tương đương đã được xác minh mà không có lý do mới.
2. Sửa source rồi chạy file regression6cases, các existing gallery/staff expiry và boundary, R6/PO37/R8 clocks/backfill/deadline tests có liên quan. Preserve clock-wait HTTP proof và migration010 control. Kết quả phải cho thấy active attempt vẫn giữ lock, deadline qua trong lúc chờ khóa thì thả đúng, terminal paid vẫn khóa rule đã thanh toán; legacy before/afterbackfill và malformed/untrusted controls đúng policy.
3. Existing `gallery-gateway-expiry-boundary.test.js` cố định PostgreSQL transaction time. Sau đổi source, nếu fixture đó không còn đưa actual clock cho code thì refactor **test setup** của Hằng để truyền explicit approved clock. Giữ equality/before/after/paid/no-gateway assertions và giải thích diff; không thay expectation cho xanh hoặc đổi existing Vy tests.
4. Bổ sung control còn hạn sau lock-wait và legacy URL-only còn hạn nếu chưa có. Ưu tiên observable DB lock/clock synchronisation, bounded polls/explicit local clocks; không fixed sleep làm proof, không đổi giờ máy. Không gọi gateway thật để tạo fixture; phân biệt API-created URL với row đã mutate trong test.
5. Full server suite chạy tuần tự sau khi targeted pass, rồi full PA4 strict fresh resource runner và preserved PA3 runner để kiểm không phá tích hợp. PA4 còn binary gallery442 phải báo exit1, không tínhpass. Không skip/changechecker hoặc CI policy. Không rerun browser toàn bộ cho server-clock-only change trừ khi có observable UI behavior mới cần kiểm.
6. Nếu equality HTTP/actual DB-Node skew/selection or receive lock-wait chưa được exercise thì ghi riêng: source review/call-path coverage không thay test. Kiểm cleanup sessions/listeners sau reset/test và không để fixture migration state gây nhiễu suite sau.

## Environment, documentation and handover

- DB riêng `127.0.0.1:55437/gradstudio_test`, container `gradstudio-hang-pg17-test`. Dừng Express/kiểm sessions trước reset; không DB reset/test song song. No gateway/SMTP, no secret output, no dependencies/agents. UPLOAD_DIR/builds temp ngoài repo; `client/dist/` giữ nguyên.
- Cập nhật hẹp BACKEND.md phần Clocks/Not done: cơ chế đã dùng chung, capture point/read-only/legacy semantics, receipt-time rule không đổi; nêu test thực tế và giới hạn. Không gọi wholeprojectDone, không phủ nhận sandbox evidence cũ, không nhận CI641 cũ là CI của sourcefix mới.
- Tạo report source fix riêng, baseline red và aftergreen theo hash/tree, commands/results/limits. Audit cũ chỉ dated Update khi cần. Tự tạo AI-LOG thật theo clock Asia/Saigon, Request chỉ brief/commit, tool/model/check attribution đúng; no root logs/brief edits hoặc logs:build.
- Chạy npm run check và whitespace checks. Dừng trước stage/commit/push, bàn giao actual diff và đề xuất nhóm source, test adjustments/additions, records với English commit messages. User sẽ duyệt commit và push riêng; không tự gửi commit/comment cho Vy. Giữ F5/O1 và Yến legacy-extras/focus work ngoài scope.
