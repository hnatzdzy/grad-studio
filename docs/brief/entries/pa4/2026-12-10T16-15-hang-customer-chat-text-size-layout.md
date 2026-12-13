### 2026-12-10 16:15 — Hằng — Keep customer chat usable with enlarged browser text

Bạn sửa riêng finding F5: chat khách ở 360px với cỡ chữ Chrome 32px che nút trả lời và thông báo lỗi. Đây là source của Hằng. Đọc CODEX.md ở workspace cha và AGENTS.md trước; các snapshot cũ là lịch sử. Không chạy agent.

## Baseline and ownership

- Branch `hang/pa4-staff-gallery-api`, baseline HEAD `f0a56edfa3cef3185412142630d3f818f9a8cbaf`. Brief này sẽ là commit kế tiếp; đọc commit thật chứa brief và xác minh baseline là ancestor. Không checkout/reset/stash/merge; index phải sạch, không MERGE_HEAD trước khi sửa. Giữ nguyên `client/dist/`, ghi hash đầu/cuối.
- Published #84 ở f0a56ed: GitHub server650/650, gates xanh; PA4 13/14 file, một FAIL binary `gallery.md:443`, chưa có ngoại lệ merge được duyệt. Đây là GitHub chạy, Codex đọc log; không gọi đó là lượt test của bạn. Expiry đã hoàn tất, không giao lại.
- F1–F4 đã sửa trong ba customer components, commit439a347. Không triển khai lại hoặc thay semantics invalidation/focus đã chốt.
- Evidence hiện có: `checks/customer-po36-ui-fix-20261210.md`, `checks/customer-po36-ui/results-after-fix/`, harness `checks/customer-po36-ui/customer-po36-ui.browser.mjs` (SHA256 `4c8bb542d831866495fa5b20ba9ce93fdffeb993bb5ba94749c2fd5cbd231241`). Claude chạy change91/93, costume31/31, Nu14HTML0errors0warnings; Codex review source/JSON/hash, không chạy lại browser.
- Hai assertion đỏ ở change: keyboard Tab tới Đồng ý bị header che tại Chrome fontpref32px/360px; stale409 focus đúng alert nhưng bị nút Gửi của composer che. Ảnh `results-after-fix/change/keyboard/stale-text-200-360-409-focus.png`. Không phải lỗi request hoặc focus target.
- File dự kiến chính: `client/src/components/customer/customer.css`, selectors `.cu-pane-head`, `.cu-composer`, scroll containers liên quan. Chỉ sửa customer markup nếu cần và giải thích vì sao CSS chưa đủ. Không sửa `studio-chrome.css`, shared components/hooks, API/server/mock/contract/schema/seed, source Yến/Vy. Nếu cần shared source thì báo ownership và dừng phần đó, tiếp tục phần độc lập.

## Required behaviour

1. Tại 360/768/1280px, Chrome cỡ chữ thật16px và32px, toàn bộ chat phải đọc và thao tác được bằng bàn phím. Nội dung dài có thể cuộn; điểm Tab, nút Đồng ý/Từ chối và alert sau409 phải vào vùng nhìn, không bị header/composer hoặc phần tử khác che. Không yêu cầu mọi nội dung nằm đồng thời trên màn hình.
2. Chọn cách bố cục đơn giản trong customer CSS: có thể để header/composer về luồng thường hoặc bố trí scroll phù hợp khi thiếu không gian. Không mặc định breakpoint48rem sẽ giải quyết mọi viewport; kiểm ở cả768/1280 với32px. Tuân thủ mobile-first/min-width, token, không fixed layout widths, không `!important`, không che overflow để giấu lỗi, không thu nhỏ chữ hoặc thay cỡ chữ thật bằng root-font/zoom giả.
3. Giữ tên và thứ tự thao tác, landmarks/labels, lịch sử chat, lý do vô hiệu trên đúng thẻ, disabled states và focus sau trả lời của F1–F4. Không thêm timer hoặc buộc focus để né lỗi hình học. Không thay busy/version/session guards, không ép click nút disabled.
4. Giữ khả năng đọc/soạn/gửi tin và mở Chi tiết trên viewport nhỏ. Sau reload, direct URL và đổi state, chat vẫn cuộn được, không cuộn ngang. Không đổi UI nghiệp vụ hoặc form request O1; O1 để lượt riêng. Focus Admin và legacy extras của Yến cũng ngoài scope.

## Verification and evidence

- Dùng harness hiện có, giữ nguyên tất cả93 assertion change và31 costume, đặc biệt hai assertion F5 đỏ cùng phép đo viewport/occlusion. Không giảm cỡ chữ/đổi chiều cao viewport/bỏ điểm Tab/đổi expectation để xanh. Nếu markup hợp lệ buộc đổi selector, nêu diff và giữ ý nghĩa kiểm tra.
- Chạy change vàcostume tuần tự trên Express thật, fresh seed mỗi scenario theo README. Khách đổi lịch và trả lời bằng UI thật, harness chỉ GET inspection; không POST thay khách, không mock đáp án. Output mới vào `checks/customer-po36-ui/results-after-layout/` bằng `--out`, không ghi đè `results/` hoặc `results-after-fix/`.
- Mục tiêu tối thiểu change93/93, costume31/31; nếu thêm assertion thì nêu counts mới và chứng minh93/31 cũ còn đủ. Bổ sung lượt Đồng ý thành công bằng bàn phím ở Chrome32px/360px (kịch bản phụ seed riêng nếu cần), kiểm focus đúng thẻ và không bị che. Không bỏ stale409 để thay bằng ca thành công. Kiểm layout 360/768/1280 ở16/32px, có ảnh và đo scroll/focus/occlusion ở state invalidated/pending/accepted/booked; Tab/Shift+Tab, PageDown và gửi tin ở32px.
- Build ra thư mục tạm ngoài repo, bảo toàn dist. Nu local cho HTML customer thực sự đổi: lưu rawHTML/version/hash/manifest, ghi rõ0errors/0warnings nếu có bằng chứng. AX qua CDP có thể dùng để xác minh landmarks/names; không coi đó là người kiểm DevTools hoặc screenreader.
- Không chạy full server/PA3/PA4/Admin/F9 cho sửa CSS riêng nếu không có lỗi mới cần điều tra. Chạy npm run check và git diff --check; rawHTML whitespace giữ byte và giải thích đúng file/dòng, không sửa evidence để làm sạch checker.

## Environment and handover

- DB chỉ `127.0.0.1:55437/gradstudio_test`, container `gradstudio-hang-pg17-test`; dừng Express và kiểm sessions trước reset. Không reset/chạy test DB song song, không gateway thật/SMTP, không in secret/token. Dùng build/uploads/Chrome profiles tạm ngoài repo; dọn đúng tài nguyên bạn tạo.
- Tạo `checks/customer-chat-text-size-layout-20261210.md`, ghi source diff, before/after counts, commands, source/harness hashes, seed và môi trường thật, lần harness lỗi nếu có, giới hạn còn mở. Giữ report cũ, chỉ thêm dated Update nếu cần.
- Bạn tự ghi AI-LOG theo clock Asia/Saigon vào entry riêng. Request chỉ trỏ đường dẫn brief này và commit chứa brief; Changed/Checks ghi thật, phân biệt Claude tự chạy với Codex review và GitHub CI. Không sửa root logs/brief, không logs:build.
- Dừng trước stage/commit/push. Bàn giao diff thật và nhóm file source, harness/evidence, AI-LOG cùng commit message tiếng Anh; Codex review và tự commit khi Hằng duyệt. Không nhờ Hằng tự chạy commit. Không AI co-author/sign-off.
