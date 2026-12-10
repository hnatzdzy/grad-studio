### 2026-12-10 13:41 — Hằng — Correct invalidated proposal presentation and answer focus in customer chat

Bạn sửa riêng bốn finding F1–F4 đã tái hiện bằng UI thật trong `checks/customer-po36-ui-acceptance-20261210.md`. Đây là source UI khách của Hằng. Không sửa API/contract/server/shared helper, source Yến/Vy hoặc form request O1 trong lượt này.

## Baseline and evidence

- Branch `hang/pa4-staff-gallery-api`, HEAD trước các commit evidence/brief là `e4dae7d30f5edc417e17663eaf2419fbae1912ba`. Các commit hồ sơ và brief ngay sau đó là hợp lệ; đọc HEAD thật, bảo đảm index sạch/không MERGE_HEAD trước khi sửa. Không checkout/reset/stash/merge.
- Red browser evidence: `checks/customer-po36-ui/`, harness hash `47783fcbd709a8fb112ea629cd5492684fa4d9074b0d4b1e5b193c5a5eb0fcb0`, change75/85 (10fail), costume31/31, Nu14HTML0errors0warnings. Kết quả do Claude chạy, Codex chỉ review source/JSON/hash/syntax. Commit evidence trước fix để giữ bằng chứng đỏ.
- Giữ nguyên năm file expiry untracked và `client/dist/`, ghi hash đầu/cuối. Không chạy/commit các expiry regressions đỏ hoặc triển khai policy chờ Vy. Không nhận published CI641 ở a8f6a80 là kết quả có UI fix này.
- O1 quyết định hướng riêng: khi sửa form mở từ chat sau này, dùng latest customer bookingRequest, không dùng proposal snapshot để tự chọn gói; `packageId:null` phải giữ chưa chọn gói. **Không triển khai O1 hoặc đổi package query precedence trong lượt chat fix này.** Các observation O2–O4 cũng ngoài scope, trừ khi một lỗi trực tiếp cản kiểm F1–F4 thì báo.

## Required behaviour

1. **F1/F2, current invalidated proposal.** `MessageItem.jsx` phải phân biệt `invalidated` với pending/accepted/declined và superseded. Dùng chữ rõ ràng, ví dụ `Đề xuất không còn hiệu lực`, và hiện `currentProposal.invalidationReason` mà API đã trả trên đúng thẻ hiện hành. Không viết lại snapshot/message, không hardcode reason thay cho DB, không thêm field giả vào DTO/mock. Nếu proposalId còn là current thì không được nói có đề xuất mới khi chưa có.
2. **History after replacement.** Khi Admin đã gửi proposalId mới, thẻ cũ được đánh dấu thay thế theo ID như contract. Customer contract không public invalidation metadata cho mọi message lịch sử; không tự gán reason hiện tại lên một đề xuất cũ khác. Giữ timeline, proposalAnswer cũ, giá/gói/headcount/editedPhotos/items/extras theo snapshot. Không biến nút Đồng ý/Từ chối của invalidated/replaced/accepted thành answerable.
3. **F3, thread list.** `ThreadList.jsx:stateLine` có dòng đúng cho current invalidated proposal, không rơi vào `Chưa có đề xuất lịch`. Giữ booking/completed precedence, waiting marker chỉ pending và mọi state khác như hiện tại. Không thêm request detail cho mỗi list row hoặc dùng dữ liệu tự dựng.
4. **F4, focus after an answer.** Trong phạm vi customer components, sau accepted/declined thành công, chuyển focus tới heading/status ổn định của đúng proposal hoặc một điểm phù hợp trong cùng conversation, có tên đọc được. Sau 409/404 trả lời stale proposal, tải lại state như hiện tại và focus vào alert của đúng thao tác khi nó tồn tại; nếu thẻ bị thay/không còn thì fallback tới heading phù hợp trong conversation. Focus sau DOM commit, không setTimeout đoán thời gian; không giật focus khi user đã đổi thread/route/unmount, không giữ focus token cũ qua session khác. Giữ busy/double-submit/stale-response/version safeguards. Không sửa shared hook để làm việc này.
5. Reason/status/focus target phải đúng semantics/label, layout360/768/1280 và text32px, không middle-dot join, overflow hiding hoặc important. Chỉ thêm CSS riêng nếu cần và dùng token. Không claim screen-reader announcement chỉ vì thêm role hoặc tabIndex.

## Verification and artifacts

- Dùng harness đã commit làm regression, **giữ nguyên mười assertion fail cũ** và các assertion hành vi còn lại; không đổi expectation để chấp nhận nhãn sai hoặc bỏ focus check. Thêm assertion rõ cho stale-tab409 focus (trước đây chỉ observation), decline focus hoặc route-switch safety nếu cần để kiểm logic mới, ghi rõ counts tăng do thêm check.
- Giữ snapshot đỏ ở `results/` đã commit; output mới vào thư mục riêng qua `--out` cho change/costume. Không ghi đè baseline rồi mất evidence red-to-green. Nếu cần sửa selector harness do markup/focus target đổi hợp lệ, giải thích diff và không làm yếu mục đích assertion.
- Chạy hai UI scenarios tuần tự trên Express thật, fresh seed mỗi lần, khách vẫn thao tác đổi lịch/Đồng ý qua UI chứ không POST thay. Bổ sung kiểm keyboard ở Chrome fontpref32px cho thao tác focus đã sửa; `Thuê áo dài` có thể làm control nếu cần, không tạo booking sau costume-only khi legacy extras vẫn chờ Yến.
- Build temp ngoài repo. Local Nu/AX trên các customer state thực sự đổi; lưu version/hash, raw HTML/results/screenshots. Không chạy lại full Admin/F9 hoặc toàn bộ server/PA4/PA3 cho UI-only fix nếu không có lỗi mới cần kiểm.
- Nếu phát hiện source không thuộc Hằng cần đổi thì dừng phần đó, nêu finding/owner, không tự sửa. Không thêm dependency/agent. Giữ source/shared helper Vy/Yến, mock PA3, contract, schema, seed nguyên trạng.

## Environment and handover

- DB chỉ `127.0.0.1:55437/gradstudio_test`, container `gradstudio-hang-pg17-test`; trước reset dừng Express/kiểm sessions, không chạy DB reset/test song song. Không gateway/SMTP/secret output; browser profile/build/UPLOAD_DIR ngoài repo, dọn đúng tài nguyên bạn tạo.
- Tạo report fix riêng, ghi before/after counts, commands/hash/tree, findings còn mở, limits manual/screenreader và những thay đổi harness. Không viết lại report baseline, nếu cần chỉ dated Update.
- Tự tạo AI-LOG thật theo clock Asia/Saigon; Request chỉ trỏ brief này và commit chứa brief. Kiểm ai chạy phải ghi đúng; không sửa root logs/brief hoặc logs:build.
- Chạy npm run check và whitespace checks, giải thích raw HTML exceptions theo manifest byte thật. Dừng trước stage/commit/push; bàn giao diff và nhóm source, harness/evidence, AI-LOG với English messages để review. Không yêu cầu Hằng tự chạy commit; Codex sẽ làm khi được duyệt.
