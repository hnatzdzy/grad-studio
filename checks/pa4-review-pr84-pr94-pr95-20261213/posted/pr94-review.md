# PR #94 review

Posted under Hằng's account (TrucHang676) as review COMMENTED on commit `16230b7976ff57a102310e076f824ba5088a5d84`; id 6314274916; https://github.com/hnatzdzy/grad-studio/pull/94#pullrequestreview-6314274916

Body as sent:

@NhatVy177 @hnatzdzy Vy ơi, Hằng đã review #94 tại `16230b79`. Cảm ơn Vy đã ghi quy định rất sát bản chốt và tách rõ kết quả lịch sử với head mới nha!

**Phạm vi đã đọc**

- Toàn bộ 6 file, 4 commit theo đúng thứ tự: brief `a0ada4eb` → AGENTS §7 `52d0f680` → BACKEND/HARNESS/KE-HOACH `3614bf8e` → AI-LOG `16230b79`. Diff so với main `1ace55b6` chỉ có tài liệu: không đụng `.github`, checker, runner, server, client, mock hay `docs/api`.
- Đối chiếu với các comment chốt trên #84 (`7649420240`, `7649791542`, `7651085601`) và bản đánh giá đã đính chính `checks/pa4-non-json-gate-options-20261212.md` (Corrections, §7, §9A, §10).

**Đối chiếu nội dung quy định (AGENTS.md §7)**

- Giữ nguyên checker gốc, `--strict-values`, runner, workflow, branch protection; backend vẫn ghi FAIL; ngoại lệ chỉ ở quyết định merge. Đúng bản chốt.
- JPEG nhận diện bằng request và response mong đợi, không phụ thuộc số dòng. ICS chỉ được xét sau khi có PR, SHA, bằng chứng và review riêng. Đúng.
- Expected và actual cùng 200, chỉ được phép đúng ghi chú `the example shows no body, the answer has …`; mọi ví dụ, gates, build và server test khác phải đạt; cần log HTTP kiểm quyền, status, Content-Type, nội dung file thật trên đúng SHA và approve độc lập; đổi SHA thì kiểm lại; thiếu bằng chứng, lỗi khác hoặc hết hạn thì dừng. Đủ các điều kiện.
- Có hiệu lực khi vào main, hết hạn 22:00 ngày 16/12/2026 (UTC+7) hoặc khi có hướng dẫn môn học, tùy mốc nào đến trước, sau đó trở lại quy tắc CI xanh. Không có câu nào hứa điểm rubric hay coi CI đỏ là PASS.

**SHA và CI dẫn chiếu (đã đọc lại log và artifact)**

- `52d0f680` đúng là commit sửa AGENTS.md như HARNESS ghi. `1a01e62` là tổ tiên của `8074641c`.
- Run `48737320667` (PR, `1a01e62`) và push `48970972339` (`8074641c`): gates success, backend failure; log ghi server 680/680, 0 fail/skip; `PA#4 ALL FILES: 13/14 files passed`. Artifact `pa4-contract-results` của `48970972339`: 174/175 ví dụ, lỗi duy nhất `gallery.md:443`, `expected=200`, `status=200`, `problems=[]`, đúng một note. Khớp những gì BACKEND.md ghi, và BACKEND/HARNESS vẫn tách đúng `1a01e62` (log HTTP của Yến) với `8074641c`.
- CI của chính #94: push `48993386144` và PR `48993391038` trên `16230b79`, job `gates` success (Prettier, ESLint, contract PA#3 162/162, mock 224/224, build, server 279/279). Main chưa có job backend nên #94 không có lượt backend; #94 là PR tài liệu, không cần và không dùng ngoại lệ.
- Đã chạy `npm run check` trên bản sao `git archive` của `16230b79`: đạt.

**Góp ý (không chặn)**

1. KE-HOACH §6 tóm tắt hơi thiếu so với AGENTS §7 (comment ở dòng 228).
2. BACKEND.md dòng 421 ghi `8074641c` còn cần bằng chứng HTTP; sau khi #94 được đẩy lên, Vy đã đăng log HTTP cho đúng SHA này ở #84 `7655219248`. Khi ghép #94 vào #84, nên thêm link đó vào mục mới, vẫn ghi là chưa có approve độc lập.
3. Conflict `BACKEND.md` mục Not done khi ghép với #84: `git merge-tree` (chỉ đọc) cho thấy đúng như Vy báo, HARNESS tự ghép được. Đề xuất khi giải quyết: giữ nguyên ba khối của #84 (Current release notes 10/12, Local integration note 11/12, Historical owner snapshot) vì đó là bản ghi lịch sử có ngày; thêm đoạn "PA#4 strict contract … 12 December 2026" của #94 thành mục con có ngày ở đầu Not done; giữ câu cuối của #84 ("Cancelling is available through Yến's `POST /api/admin/bookings/{code}/cancel`"), không lấy câu cũ "waits for the cancel endpoint" của main. Các câu cũ như "No … approved marking exception is recorded here" trong khối 10/12 vẫn đúng tại thời điểm đó; chỉ cần mục mới trỏ sang AGENTS §7, không sửa lại bản ghi cũ.

**Kết luận:** Hằng không thấy lỗi chặn trong phạm vi tài liệu này. Nội dung khớp bản chốt của cả nhóm và CI của #94 xanh. Đây là review COMMENT; Hằng sẽ chốt riêng phần Approve và merge. Lưu ý thêm: quy định chỉ có hiệu lực sau khi #94 vào main, nên #84 và #95 vẫn chưa được xét theo ngoại lệ cho tới lúc đó. Cảm ơn Vy nhiều nha!

## Inline comment: docs/team/KE-HOACH.md:228 (RIGHT)

Góp ý nhỏ: bản tóm tắt tiếng Việt chưa nhắc ba điều kiện có trong AGENTS §7: (1) expected và actual đều 200, (2) log HTTP kiểm quyền, status, Content-Type và nội dung file trên đúng SHA, (3) mọi ví dụ, gates, build và server test khác đều đạt. Người chỉ đọc KE-HOACH có thể hiểu "lỗi duy nhất là JPEG" là đủ. Vy cân nhắc thêm một câu như "Status mong đợi và thực tế đều 200, có log HTTP trên đúng SHA và mọi kiểm tra khác đạt", hoặc ghi rõ AGENTS §7 là bản đầy đủ. Không chặn.

## Inline comment: BACKEND.md:421 (RIGHT)

Câu này đúng tại lúc viết. Sau đó Vy đã đăng log HTTP cho `8074641c` ở #84 (comment `7655219248`); đã chạy lại riêng trên bản sao `8074641c`: Linh và Tuấn 200 `image/jpeg`, 51139 byte, SHA-256 `f4cace54…c821f`, khớp `mock/data/previews/ph-GS-1020-001.jpg`; chưa đăng nhập 401, customer2 404, Thảo 403. Khi ghép vào #84, Vy có thể thêm link bằng chứng và giữ ý "chưa có approve độc lập" cho tới khi có.
