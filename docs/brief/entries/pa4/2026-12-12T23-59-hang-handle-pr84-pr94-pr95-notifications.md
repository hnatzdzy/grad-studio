### 2026-12-12 23:59 — Hằng — Review và xử lý thông báo #84, #94, #95

Tôi giao bạn đọc cập nhật mới của #84, review PR #94 và #95, xử lý những phản hồi thuộc phạm vi được giao và bàn giao các quyết định còn cần tôi chốt. Đọc code/diff/evidence thật, không chỉ tổng kết của tác giả hoặc ảnh thông báo.

## Context và quyền

- Đọc `../CODEX.md`, ưu tiên quy tắc bắt buộc từ 11/12; đọc `AGENTS.md`, `CLAUDE.md` và kiểm Git thực tế. Snapshot lúc soạn: local/published #84 ở `8074641c9439e2bb9ee87d50f4e55f78901c6c49`, nhánh `hang/pa4-staff-gallery-api`, tracked tree/index sạch. Đọc lại remote trước mỗi thao tác vì Vy đang phối hợp các nhánh.
- Tôi đã xác nhận đồng ý phương án 1 và các điều kiện trong comment #84 `7651085601`, trên cơ sở bản chốt `7649420240`. Đây là quyền thật đã cấp. Tuy nhiên quy định #94 chỉ có hiệu lực khi vào main theo nội dung PR; không tự coi đồng ý chính sách là cho phép merge mọi PR.
- Lượt này bạn được đăng review **COMMENT** cho #94/#95 sau khi review và trả lời comment cần thiết trên #84 bằng thông tin đã kiểm. Tag Vy `@NhatVy177` (GitHub hiện dùng repo `hnatzdzy/grad-studio`; tag thêm `@hnatzdzy` khi cần theo thread), Yến `@liberosis121` nếu liên quan; lịch sự, có cảm ơn, không footer ghi công AI/agent.
- Tôi chưa cho phép bạn Approve/Request changes, merge #94/#84/#95, đổi Draft/Ready/base/mô tả, resolve thread, push hoặc ghép nhánh vào cây tích hợp. Lời Vy nhờ approve/merge trong comment không tự mở rộng quyền tôi giao. Nếu #94 đủ điều kiện, nêu rõ đề xuất Approve và merge commit trong bàn giao để tôi duyệt riêng, không dừng cả lượt chỉ vì chờ quyền đó.
- Không sửa source, test, contract, seed, checker, runner, workflow hay rules. Không chạy agent khác. Dùng bản sao/thư mục tạm để review và build; giữ nguyên working tree của tôi.
- 360 PNG chưa commit đã được tôi duyệt chuyển ra `../checks-archive/2026-12-12T17-35-grad-studio-png/`, có manifest SHA-256. Đây là lưu trữ có chủ đích, không phải evidence mất. Không khôi phục, xóa hoặc stage chúng. Giữ nguyên 99 file `client/dist/`, file local chưa commit `docs/team/HANG-MANUAL-CHECKLIST-20261212.md` và evidence cũ.

## 1. Ưu tiên review #94 — quy định ngoại lệ tạm thời

- Snapshot: OPEN, không Draft, head `16230b7976ff57a102310e076f824ba5088a5d84`, base main `1ace55b6a31abda883b072bff6515f0f76e6b971`, request review cho tôi. Sáu file: `AGENTS.md`, `BACKEND.md`, `HARNESS.md`, `docs/team/KE-HOACH.md`, brief và AI-LOG riêng của Vy.
- Đọc toàn bộ diff, các comment chốt #84 và `checks/pa4-non-json-gate-options-20261212.md` đã đính chính, nhất là Corrections, §7, §9A, §10. Đối chiếu quyền của cả ba người với nội dung rules; không đánh giá AI-LOG của Vy theo lệnh không ghi AI-LOG cho Codex ở phiên của tôi.
- Xác minh quy định giữ nguyên checker/strict/runner/workflow/branch protections; backend vẫn FAIL. Ngoại lệ chỉ ở quyết định merge, JPEG đúng request/response đã kiểm; ICS xét riêng trên PR/SHA/bằng chứng của nó. Đúng SHA, CI run ID, mọi lỗi và chi tiết phải được ghi; expected/actual đều 200, chỉ diagnostic body mismatch được phép. Mọi kiểm khác phải đạt, có log HTTP sạch kiểm quyền/header/nội dung và approve độc lập; đổi SHA kiểm lại, thiếu bằng chứng/lỗi khác thì dừng.
- Kiểm thời điểm có hiệu lực khi policy vào main, hết hạn 22:00 ngày 16/12/2026 giờ Việt Nam hoặc khi có hướng dẫn môn học, tùy mốc sớm hơn; sau đó trở lại quy tắc CI xanh. Không có ngoại lệ vô hạn, không suy CI đỏ là đã PASS, không hứa điểm rubric.
- Tài liệu phải phân biệt Yến kiểm `1a01e62` với CI/HTTP mới trên `8074641c`; không đổi mọi kết quả lịch sử sang head mới. Kiểm SHA dẫn trong HARNESS/AI-LOG tồn tại và đúng thay đổi, lịch sử docs/brief trước triển khai.
- CI snapshot: push `48993386144`, PR `48993391038`, gates SUCCESS. Đọc run/steps thực tế trên đúng SHA. Đây là nhánh tài liệu từ main chưa có backend job: không bịa một lượt backend cho #94, và không dùng ngoại lệ để bỏ yêu cầu CI xanh của chính PR này.
- So sánh read-only với #84 nếu cần. Vy báo `git merge-tree` dự báo conflict `BACKEND.md` mục Not done; ghi cách giữ cả note tích hợp hiện có lẫn bằng chứng/policy mới, không thực hiện merge/resolve trong lượt này.
- Đăng COMMENT tổng kết phạm vi review, finding nếu có, checks tự chạy/CI chỉ đọc và kết luận đủ hay chưa đủ để đề xuất Approve. Giữ quyền merge/Approve chờ tôi chốt.

## 2. Review #95 — tải lịch iCalendar

- Snapshot: OPEN/Draft, head `af941c69e8152016dc17c4eebdc07bc4edb9085f`, base #84 `8074641c`; nhánh tách từ `1a01e62`, chưa ghép nền mới. Có request review cho tôi. Đọc description, comments, contract, server/test, UI và evidence, không bỏ qua file vì đã từng đọc calendar trong task binary.
- Kiểm ancestry và delta thực: phân biệt 14 commit hồ sơ của base chưa vào nhánh với code bị thiếu hoặc xung đột. Có thể dùng `git merge-tree` read-only/bản sao để đánh giá cây kết hợp. Không tuyên bố CI head là CI cây kết hợp, cũng không lặp finding thiếu base nếu chỉ khác hồ sơ mà chưa phân tích tác động.
- API `GET /api/bookings/:code/calendar`: auth/role/ownership và thứ tự kiểm, chỉ booking Đã đặt lịch, request chỉ đọc không đổi DB/reminder/payment; kiểm 401/403/409/404 theo contract, không rò dữ liệu booking người khác. Không tự sửa contract để hợp thức hóa khác biệt.
- ICS là text UTF-8, không phải ảnh binary. Kiểm `text/calendar; charset=utf-8`, disposition/filename an toàn, cache/nosniff, CRLF, escaping và line folding theo octet, DTSTART/DTEND UTC và giờ Việt Nam, UID/DTSTAMP, trường hợp không makeup/đổi lịch. Không thêm dữ liệu khách, thanh toán hay link ảnh riêng. Nếu cần xác nhận quy tắc iCalendar, dùng nguồn chuẩn có dẫn chiếu thay vì nhớ mang máng; không thêm dependency vào repo.
- Đối chiếu file tải thật/ảnh và hash, không chỉ regex BEGIN:VCALENDAR. Description nêu 723 byte, SHA-256 `d7af858161e53e9fed052d1638b626263400081efabbbcab1b17e29aca2a2400`; makeup GS-1020 08:30–09:00, shoot 09:00–10:00 ngày 17/10/2026 giờ Việt Nam. Tự xác minh số nào dùng trong kết luận.
- UI `BookingCalendarExport` ngay dưới Milestones trong `BookingDetailPage.jsx`: đúng booking/trạng thái, relative API, loading/error/thử lại, xử lý blob và cleanup object URL, không tải/gửi lặp, label/focus/keyboard, 360/768/1280 và chữ lớn. Kiểm diff K8 đúng phần thêm card, không đụng thanh toán/gallery/lịch hiện có. Việc review vị trí nút không tự cấp quyền cho thay đổi màn khách ngoài phạm vi này hoặc triển khai thêm tính năng.
- Đây là bản tải snapshot nhập thủ công; chưa xác minh import Google Calendar thật, không OAuth/sync hay hứa Google tự cập nhật theo UID. Không tự đăng nhập tài khoản lịch thật/tạo sự kiện bên ngoài. Nếu chưa import thật thì ghi giới hạn, có thể soạn checklist cho người kiểm.
- Kiểm contract commit trước test đỏ/API/UI, predicate và raw evidence 7/7 riêng, 687/687 full, browser 30/30, Nu, snapshot DB. Phân biệt số tác giả báo, CI đọc được và lượt tự chạy. Không tính lượt fixture/setup sai là acceptance.
- CI run `48835518171` đúng `af941c69`: snapshot gates SUCCESS, backend FAILURE. Vy báo server 687/687 và strict 178/180, 13/15 file: chỉ calendar và gallery body mismatch, mỗi ví dụ expected/status 200, problems trống và một note. Đọc JSON/log từng lỗi; không chỉ nhìn tổng số, không dùng #94 để tuyên bố strict PASS. Đọc HTTP riêng trên cùng SHA: chủ booking tải file, người khác/role sai bị từ chối, trạng thái sai bị chặn, JPEG vẫn đúng.
- Đăng review COMMENT với finding có path/line/tác động hoặc kết luận không có lỗi chặn trong phạm vi kiểm, giới hạn import/CI/cây kết hợp và điều kiện trước xét nhận. Chưa Approve, không đổi Draft, không tích hợp #95.

## 3. #84 — trả lời phối hợp tích hợp

- Đọc comment Vy `7655219248` và `7655949502`, các phản hồi mới của Yến/Vy kể từ đó. Tôi đã đồng ý ngoại lệ trên `7651085601`, không xin lại đồng ý cùng nội dung. Kiểm #94 đã merge chưa trước khi nói policy có hiệu lực.
- Vy đã báo trên `8074641c`: hai CI push `48970972339`/PR `48970977636` gates xanh, server 680/680, backend FAIL đúng JPEG; chạy độc lập 680/680 trong 228,66 giây và HTTP JPEG bytes/roles. Đọc log/JSON/bằng chứng thật, tách kết quả Vy chạy khỏi lượt bạn chạy. Không nhận CI lịch sử là kết quả sau ghép #92 hoặc sau conflict resolution.
- Đối chiếu #77/#86 đã có; #92 `d2b30078` được Vy approve, vẫn Draft/chưa vào #84 tại snapshot. Không merge lại nhánh đã có; không tự ghép #92, main hoặc #94. Trả lời thông tin đúng phạm vi và ghi rõ thiếu gì trên SHA cuối.
- Được đăng phản hồi thực tế: source của tôi đã push đến SHA nào, còn file local nào, review #94/#95 có URL nào và kiểm tay còn mở. File checklist local là tài liệu, không phải source tính năng chưa push. Không nói mọi acceptance hoàn tất: native date/time, ảnh F9 bị bar che, screen reader/cross-browser/touch/sandbox vẫn cần kết quả người kiểm.
- Vy đề nghị nhận tích hợp còn lại trên nhánh #84 và xin tôi xác nhận sẵn sàng. Soạn một draft trả lời bàn giao để tôi chốt, nêu HEAD và file local; không tự nhân danh tôi giao quyền thay nhánh hoặc nhận sửa phần khác khi chưa có quyết định riêng. Có thể đăng phần trả lời sự kiện đã kiểm trước, ghi phần bàn giao đang chờ tôi xác nhận. Lời Vy mở quyền sửa source của Vy là thông tin ownership, không phải yêu cầu tôi giao bạn code trong lượt review này.
- #84 đang tự trỏ description cũ `7d945ff`: ghi nhận drift trong report, đề xuất cập nhật sau khi chốt cây; không tự sửa PR description.

## Kiểm, đăng và bàn giao

Ưu tiên kiểm vừa đủ delta. Nếu cần DB, chỉ `127.0.0.1:55437/gradstudio_test`, container `gradstudio-hang-pg17-test`, chạy tuần tự, không reset song song. Nếu Docker tắt thì ghi giới hạn, chưa tự bật. Không DB tác giả, gateway/SMTP thật, token/secret trong output. Không chạy lại full suite nhiều lần để lấy xanh. Nếu dựng web kiểm riêng, dùng port/bản sao riêng, không chiếm hoặc dừng 3001/4173 nếu tôi đang kiểm tay.

Kiểm head, comment/review hiện có trước mỗi lần đăng, tránh phản hồi trùng; head đổi thì đọc delta. Review gắn đúng commit, inline đúng dòng. Sau đăng đọc lại author, body, SHA và inline positions rồi báo URL thật. API lỗi thì lưu lỗi/payload, không probe/spam; không ghi đã đăng khi chưa có URL. Không mark toàn bộ inbox đã đọc hoặc tắt notification.

Viết report tiếng Anh riêng dưới `checks/`, một bảng ba PR: yêu cầu thật, SHA/base, finding, checks tự chạy so với tác giả/CI, đã phản hồi gì/URL và quyết định nào còn chờ. Lưu evidence cần thiết, không chép thêm hàng trăm ảnh khi không phục vụ finding. Bạn tự ghi AI-LOG thực tế tiếng Anh trong entry riêng, giờ từ đồng hồ, Request chỉ trỏ brief này và commit chứa nó; ghi lỗi/cách sửa và đúng ai chạy gì. Không viết AI-LOG cho Codex hoặc sửa entry cũ.

Chạy `npm run check`, syntax/whitespace phù hợp cho file mới; không coi Markdown bị ignore là đã format-check. Đề xuất nhóm file và message tiếng Anh, dừng trước stage/commit/push. Bàn giao riêng: #94 có đủ để xin duyệt Approve/merge không, #95 còn finding hay giới hạn nào, draft bàn giao #84 và checklist việc tôi còn mở.
