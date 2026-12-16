### 2026-12-15 15:01 — Hằng — PR #96 Calendar review fixes

## Tôi giao bạn

Tôi giao bạn sửa N1–N6 của PR #96 trên nhánh local riêng `hang/pr96-calendar-review-fixes`, trong `D:/BaiTapKi1Nam4/Web/Project/grad-studio`. Nhánh bắt đầu tại `6e8b8673d489c3c1c759248478c0094a61c43470`, là head PR lúc soạn brief; main lúc đó là `0f00df6194d020567e1b24fccb3cb9b9b7b97aa6`. Bạn triển khai, Codex đối chiếu source/diff/evidence sau khi bạn bàn giao. Không chạy agent khác.

Đọc CODEX.md ở workspace cha, AGENTS.md/CLAUDE.md và các hướng dẫn áp dụng trong thư mục bạn sửa. Kiểm branch, HEAD, index, working tree, head PR và phản hồi mới trước khi bắt đầu. Không tự đổi branch, merge main hoặc đưa code lên nhánh `vy/google-calendar-invitations`. Nếu Vy đã sửa trùng phần nào, đọc delta và báo để phối hợp; không chép đè hoặc làm lại máy móc.

Tôi cho phép bạn triển khai các sửa trong brief này trên nhánh riêng. Quyền này không bao gồm commit, push, đăng comment/review, mở PR, đổi Draft, resolve thread, Approve hoặc merge. Chưa có tin thông báo nhận phần sửa gửi cho Vy trong lượt chuẩn bị này; trước khi sửa source, xác nhận việc phối hợp đã được thông báo, hoặc soạn tin ngắn để tôi gửi, không tự gửi thay tôi. Bạn vẫn có thể đọc source, xác định patch và chuẩn bị contract/test trong lúc chờ phối hợp.

## Bằng chứng và phạm vi

- Report: `../review-pr96-6e8b8673/REPORT.md` và toàn bộ probe/evidence cùng thư mục.
- Review: https://github.com/hnatzdzy/grad-studio/pull/96#pullrequestreview-6346292124, gồm sáu inline N1–N6.
- Các hồ sơ `../review-pr96-6662ccd1/` và `../review-pr96-6662ccd1-proposal/` là lịch sử. Đề xuất trong đó chưa phải mọi chi tiết thiết kế đều đúng hoặc đã được tôi chốt.
- F1–F5 đã qua kiểm ở phạm vi đã báo; giữ guard generation/revision, confirm đúng khách và trình duyệt, project Calendar riêng, AES-GCM với client ID trong AAD, chống request trùng, focus và chặn redirect muộn.
- CI trên baseline: push `49468897085`, PR `49468906727`, server 764/764, strict 214/215, 18/19 file, Calendar 8/8; chỉ diagnostic JPEG. Đó không phải CI của bản sửa mới. Backend vẫn FAIL.

Không mở rộng sang Google Login, ZaloPay/biên nhận, nghiệp vụ thanh toán, R9, Admin booking, icon Google hay các tính năng khác. Shared helper ngoài phạm vi chỉ được đọc; nếu cần đổi thì báo dependency cụ thể trước. Giữ dữ liệu thật và lịch sử migration; không sửa 018/019 đã chạy để che thiếu sót schema.

## Nghiệp vụ tôi chọn cho lượt sửa này

Giữ đúng mục tiêu đồng bộ: booking bị hủy phải được dọn event khi quay lại lịch cũ, kể cả sau giờ; buổi đã qua không được tạo vào lịch mới. Không sửa contract thành cho phép giữ event hủy hoặc thêm buổi quá khứ chỉ để đóng finding. Tách thao tác tìm lịch, kiểm quyền và tạo lịch để đường xóa không tạo tài nguyên rỗng. Không gọi một booking là synced trên tài khoản hiện tại khi chưa có bằng chứng phù hợp.

Nếu cách biểu diễn trạng thái kết thúc cho booking quá khứ cần bổ sung contract/API, bạn đề xuất một phương án nhỏ, nhất quán và trình bày rõ trước khi triển khai phần dùng contract mới. Không để hàng đợi pending vô hạn, không dùng removed với nghĩa sai, và không tự dùng synced cho một event không tồn tại. Các phần độc lập còn lại tiếp tục được thực hiện trong phạm vi đã cho phép.

## N1 — Dọn booking đã hủy khi quay lại tài khoản cũ

Sửa `queueFuture` và các điểm gọi cần thiết để booking đã hủy có dòng đồng bộ được kiểm lại bất kể mốc cuối đã qua. Không tăng revision chỉ vì kết nối lại. Kiểm A synced → B synced → hủy và removed ở B → APP_NOW qua giờ → quay lại A: event A phải bị xóa. Giữ đối chứng hủy khi đang ngắt, quay lại trước giờ và hủy khi response cũ đang bay. Mọi kết quả ghi DB phải giữ chặn generation và revision.

## N2 — Không tạo event quá khứ từ dòng pending có sẵn

Không chỉ lọc các dòng do queueFuture đưa lại vào hàng đợi; worker phải kiểm thời điểm theo APP_NOW trước khi tạo lịch hoặc tạo event cho booking chưa hủy. Phân biệt tạo event mới với cập nhật/dọn event đã có, và xác định rõ trạng thái cuối theo contract. Kiểm synced ở A → ngắt → đổi giờ thành pending → APP_NOW qua hết buổi → nối B: không tạo lịch/event quá khứ. Kiểm biên bằng giờ kết thúc, nhiều mốc, qua nửa đêm và pending sinh trước khi kết nối lại.

## N3 — Lỗi đọc lịch không được tự biến thành lịch mới

Bỏ suy luận mọi 403 không phải rate limit nghĩa là lịch của tài khoản khác. 403 quyền/quota/không rõ phải đi theo chính sách lỗi tương ứng, không tự tạo lịch thay thế; lỗi thuần rate limit giữ retry/backoff hiện có. 404/410 cũng cần phân biệt đúng ngữ cảnh, không bỏ guard marker/quyền sở hữu.

Đối chiếu tài liệu Google chính thức về scope `calendar.app.created`, metadata lịch và quyền thực tế. GET calendar 200 không tự chứng minh lịch thuộc đúng tài khoản hiện tại. Chọn cơ chế kiểm lịch phù hợp với scope đang có, không xin thêm scope/dependency hoặc dùng email/Google subject chưa xác minh từ client. Nếu cần contract/schema mới, trình bày thiết kế và dependency trước. Nếu tài liệu chưa đủ chứng minh cách xác định chủ lịch, ghi rõ blocker cho phần đó và không giả lập kết quả thành đã xác nhận Google thật.

Thêm test riêng cho 403 quota/permission không tạo lịch thứ hai, rate limit không tạo trùng, lịch reader/writer/marker lạ bị xử lý an toàn và A → B → A dùng lại đúng lịch. Các fake về lịch chia sẻ phải ghi là giả định có kiểm soát; không gọi đó là hành vi Google đã xác minh. Không mở rộng quyền truy cập lịch của khách để vượt blocker.

## N4 — Xóa event không tạo lịch rỗng

Với booking đã hủy, tìm lịch phù hợp nếu có; không có lịch thì chốt đã không còn event theo contract mà không POST tạo calendar. Nếu có lịch cũ thì xóa đúng event, không xóa cả calendar hoặc dữ liệu không thuộc GradStudio. Kiểm trường hợp nối B mà chỉ có booking hủy, và kết hợp với N1 để tránh sửa N4 làm mất đường xóa trong A.

## N5 — Thành công phải đến từ response confirm

Sửa `CalendarResultNotice` và đường dùng query để `?google-calendar=connected` không tự hiển thị thành công hoặc thay trạng thái. Chỉ response confirm hợp lệ mới tạo thông báo thành công. Giữ denied/failed/confirm theo contract, xử lý confirm lỗi, replay và callback cũ/đổi phiên. Không xóa thông báo thành công thực sự sau confirm và không giật focus do query giả.

## N6 — Dọn token tạm hết hạn

Thêm cleanup consent hết hạn của mọi khách ở điểm chạy phù hợp, không phụ thuộc chính khách đó quay lại begin/confirm/disconnect. Cleanup phải chạy cả khi không có job đồng bộ; không đọc/in ciphertext vào log. Không revoke Google để dọn DB, không xóa consent còn hạn hoặc phá callback đang đổi code. Kiểm ranh giới hạn 10 phút, callback bị giữ qua expiry, người khác bắt đầu kết nối, confirm/cleanup đồng thời và trạng thái worker idle. Hướng dẫn nêu rõ quyền đã cấp ở Google có thể còn tới khi khách tự gỡ, dù token tạm đã bị xóa cục bộ.

## Thứ tự thực hiện và Git

1. Đọc source/probe, xác nhận phạm vi phối hợp, báo ngắn thiết kế dự kiến và contract có cần đổi không.
2. Nếu contract cần đổi, soạn thay đổi contract/hướng dẫn trước, dừng để tôi duyệt commit contract qua Codex. Không sửa code dùng contract mới trước commit đó. Nếu không cần đổi contract, sửa hành vi theo contract đã có.
3. Viết regression có trigger thật trên baseline; chạy đỏ, lưu tên assertion và kết quả. Giữ các assertion cũ, không sửa seed hay fixture hợp lệ để làm xanh.
4. Chuẩn bị nhóm test đỏ để Codex review/commit khi tôi duyệt; không tự stage/commit. Nếu cần tách nhiều mốc commit theo AGENTS.md, dừng đúng mốc và bàn giao nhóm file; không bỏ qua thứ tự để làm một diff khổng lồ.
5. Sau các mốc đã được commit phù hợp, triển khai patch nhỏ theo nhóm server/client, kiểm xanh và guard hồi quy. Mutation chỉ trong bản sao test, phục hồi và kiểm hash; không để mutation trong working tree bàn giao.
6. Claude tự ghi AI-LOG thực tế của phần triển khai theo AGENTS.md vào entry riêng, Request trỏ brief và commit thật. Đây là task triển khai mới; ngoại lệ không AI-LOG của các lượt review cũ không áp sang phần triển khai. Không viết AI-LOG cho Codex, không sửa lại entry cũ.

Tôi chưa cấp quyền bạn commit/push; mọi commit do Codex thực hiện sau khi tôi duyệt, chạy `npm run check` trước từng commit, stage đúng nhóm, không AI co-author/sign-off. Không tự dùng tài khoản của tôi để đăng hay đưa patch lên nhánh Vy. Bản sửa sẽ được bàn giao để review và phối hợp cách tích hợp sau, chưa phải PR #96 đã cập nhật.

## Kiểm chứng và môi trường

- Targeted regression N1–N6 đỏ/xanh, giữ các control A → A, A → B → A, generation/revision, confirm, backoff, invalid_grant, focus và redirect muộn. Dùng probe cũ làm đối chứng, ghi mọi thay đổi harness và lỗi setup riêng.
- `npm run check`, test gốc, test Calendar/upgrade phù hợp, build client ra thư mục tạm ngoài `client/dist`. Sau khi patch ổn, chạy full server suite và strict một lượt tuần tự; lỗi mới phải điều tra, không bỏ test hoặc giảm kỳ vọng. Không chạy full suite lại vô cớ khi không đổi patch.
- UI targeted cho N5/confirm và các control focus/redirect ở 360/768/1280, chữ 16/32px. Chữ lớn, deviceScaleFactor, AX/headless không phải zoom trình duyệt thật, kiểm tay hoặc trình đọc màn hình.
- Chỉ Google giả lập trong tiến trình; không OAuth/revoke/GIS/Google thật, không tạo project/test user, nhập secret hoặc gọi gateway/SMTP thật. Đọc tài liệu công khai được phép. Giới hạn semantics chưa kiểm thật phải ghi rõ, không gán kết quả của Vy trên bản trước cho patch này.
- DB duy nhất `127.0.0.1:55437/gradstudio_test`, container `gradstudio-hang-pg17-test`; kiểm phiên khác trước mỗi reseed/migration, chạy tuần tự. Không tự restart Docker/WSL, đổi DB hay chiếm/dừng tiến trình khác. Kiểm port/PID, chỉ đóng tiến trình bạn mở. Bàn giao schema, dữ liệu seed và số phiên cuối.
- Giữ byte/hash của evidence cũ ngoài repo, `checks-archive`, `client/dist` 99 file, checklist và hồ sơ #93 chưa commit. Không dùng `git clean`, reset, rebase, amend, force-push hoặc restore đè dữ liệu.
- Evidence/report mới để ngoài repo, thư mục riêng cho task; chỉ thêm test/harness thực sự cần vào đúng thư mục repo. Không stage cả checks hoặc toàn bộ untracked.

Checker/strict-values/runner/workflow/branch protection giữ nguyên. Backend vẫn FAIL nếu chỉ còn diagnostic JPEG; patch local không có CI mới cho tới khi có quyền publish. Ngoại lệ §7 hết hạn 22:00 ngày 16/12/2026 giờ Việt Nam hoặc khi có hướng dẫn môn học, tùy mốc sớm hơn; không sửa hoặc tự áp dụng ngoại lệ để tuyên bố đủ merge.

## Bàn giao

Báo từng N1–N6 đã sửa/đang chờ bằng chứng gì, source và test đổi, kết quả đỏ/xanh, guard cũ, contract/state mới cần duyệt và giới hạn Google thật. Tách rõ Claude chạy, Codex đối chiếu, Vy báo, CI chạy. Đề xuất nhóm commit/message tiếng Anh để tôi duyệt, rồi dừng trước stage/commit/push/comment/Approve/merge. Nếu bị chặn ở một phần thiết kế hoặc contract thì hoàn tất các phần độc lập đã có quyền, không tự mở rộng scope.
