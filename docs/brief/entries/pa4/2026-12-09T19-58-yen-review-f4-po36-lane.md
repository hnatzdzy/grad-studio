### 2026-12-09 19:58 — Yến — Review of F4 PO36 lane

Tool: Claude Code, Claude Opus 5.5. Round-nine review of lane B (`yen/f4-conversations-admin` at `166b198`, range `0d6e730..166b198`, plus the uncommitted two-line mock change). One session reviewed both lanes. The prompt as sent (with Yến's closing line) and the standing review constraint block from the personal plan are copied below unchanged.

```text
Review vòng 9, cả luồng [B `yen/f4-conversations-admin`, đầu nhánh `166b198` / A `yen/bookings-admin`, đầu nhánh `1960177`] sau PO 36. Đây là vòng review duy nhất trước khi push phần này. Ghi vào `D:\Temp\gs-yen-review-out\vong-9\REVIEW-<A/B>.md`, log trong `vong-9\<A/B>\`. Worktree [B `D:\Temp\gs-yen-cr-b`, 3212 / A `D:\Temp\gs-yen-cr-a`, 3211]; kiểm reflog trước khi tin HEAD. Phiên review luồng kia chạy cùng lúc: không dùng cổng 3001 khi cổng đó đang bận, mỗi lúc chỉ một server trên 3001.
Phạm vi: mọi commit từ SHA đã review lần trước [B: `0d6e730` (CR vòng 8-B) / A: `b68374a` (CR vòng 7)] tới đầu nhánh. Gồm FX của vòng trước, merge `main`, contract, test, code và giao diện PO 36.
Đọc PO 36 (`docs/team/PO-DECISIONS.md` dòng 36), `docs/design/po36-conversation-core.md` (cả bảng bàn giao 9/12) và `conversation-core.js` trên `origin/main`.
Bối cảnh mới (9/12 tối):

* Vy đã approve #78 ở `97b54a5` và #79. #78 sẽ merge ở `97b54a5`; PO 36 phía B đi PR mới.
* Vy muốn #77 được push dù CI còn đỏ ở bước mock PA#3.
* Runner thay #80 nằm trong PR #84 của Hằng (`hang/pa4-staff-gallery-api`), chưa merge. Runner đó kiểm mock theo bản contract PA#3 đóng băng `docs/api/mock/pa3/`.
* Hằng đồng ý: khi chỉ thêm hoặc bớt trang phục, booking lấy lựa chọn trang phục từ `bookingRequest` mới nhất đã lưu trong cùng hội thoại, đọc trong cùng khóa và transaction tạo booking; mọi snapshot khác theo đề xuất. `costumeExtras` là danh sách server của Hằng, đúng hai tên "Thuê áo cử nhân", "Thuê áo dài". Endpoint phía khách chưa nối.

Kiểm:

* FX vòng trước: từng ý đã sửa thật chưa (tự chạy lại ca đã nêu); ý không nhận thì lý do có đúng không.
* Contract PO 36: có đủ những chỗ PO và tài liệu của Vy đòi không: trạng thái và lý do, hội thoại về `Đang tư vấn`, khóa tạo booking, đề xuất lại kể cả giờ cũ, giữ lịch sử, ngoại lệ chỉ đổi trang phục. Tên trường và câu báo khớp helper không. `## Changes` có dòng. Chạy `contract-check --only <file> --strict-values` trên seed mới. Bước mock PA#3 chạy với cả runner cũ trên `main` lẫn runner của #84.
* Test PO 36: theo Mục kiểm khi review test (mục 7 file kế hoạch), kể cả ca hai thứ tự đồng thời và ca chỉ đổi trang phục, và không mâu thuẫn với test đã commit cũ.
* Code: theo Mục kiểm khi review code (mục 7), chỉ phần mới. Thêm:
   * dùng đúng helper của Vy, mọi đọc và ghi trong callback qua `lockedCtx.db`;
   * tự tái hiện hai thứ tự đồng thời bằng cách khác với test (khóa bảng như vòng 6) trên server của bạn;
   * S1, S4 cho endpoint đã đổi.
* Giao diện bằng trình duyệt: Thảo mở thẳng [B `/admin/hoi-thoai` / A route tạo booking và `/admin/booking/<mã>`], tải lại; ảnh 360, 768, 1280 vào `vong-9\anh\`; phóng chữ 200 %; mock PA#3 không lỗi.
* Merge: `git merge-tree` đầu nhánh với `origin/main` mới nhất và với `origin/hang/pa4-staff-gallery-api`; ghi file nào xung đột và cách giữ cả hai bên.
* [Chỉ luồng A]
   * Test `04bf24c` Codex đã commit mà chưa qua review. Đọc bảng tự soát trong AI-LOG A6-7 và kiểm lại từng mục. Thấy test sai thì ghi mức Chặn PR và nói rõ nên thêm test hồi quy hay phải thay test (thay test cần Yến duyệt). Không tự sửa.
   * Kiểm quy tắc `extras` theo thỏa thuận với Hằng. Code (`latestRequestExtras`) lấy toàn bộ `extras` của yêu cầu mới nhất. Xác nhận bằng đọc code và một ca HTTP rằng phần không phải trang phục luôn bằng snapshot đề xuất khi tạo được booking, vì mọi đổi khác đều vô hiệu đề xuất. Nếu tìm được ca lệch (ví dụ yêu cầu không có yêu cầu trước, đổi thứ tự, đề xuất gửi lại sau khi đổi trang phục) thì ghi Chặn PR.
   * Viết sẵn câu contract cần thêm vào `bookings-admin.md`: nguồn phân loại là danh sách server của Hằng, và phần `extras` không phải trang phục bằng snapshot đề xuất. Kèm dòng `## Changes`. Đặt vào "Yêu cầu sửa cho Codex".
   * Đọc bình luận 9/12 của Vy trên #77 và kiểm nhánh đã sẵn sàng push dù bước mock còn đỏ: đỏ chỉ ở bước mock và đúng các ví dụ `bookings-admin.md`, mọi bước khác xanh.
* [Chỉ luồng B]
   * Hai dòng chưa commit trong `mock/conversations-admin.mjs` (worktree Codex) và xung đột với test `mock/test/conversations-customer.test.mjs:213` của Hằng: tự tái hiện. Đánh giá hai cách: (a) phía khách cũng có `invalidationReason`, `invalidatedAt`; (b) thay phép so trong test cũ. Với mỗi cách, ghi bước nào phải làm, ai làm, contract nào đổi, và PA#3 mock contract (bản đóng băng) có còn 162/162 không.
   * Nhánh B sẽ lên PR mới sau khi #78 merge ở `97b54a5`. Kiểm `git diff 97b54a5..<đầu nhánh>` gọn cho PR đó.

Kết luận: luồng sẵn sàng push chưa (A: lên #77; B: PR mới); nếu chưa, "Yêu cầu sửa cho Codex" chỉ gồm những gì phải sửa trước khi push.

Review giúp tôi cả 2 luồng A & B. Đưa FX tương ứng nếu cần sửa

Ràng buộc chung cho lượt review này:

- Bạn chỉ review, không sửa code của Codex. Đọc trước `AGENTS.md`, brief chuẩn của server `docs/brief/entries/pa4/2026-12-04T15-31-vy-server-standing-brief.md`, `docs/team/KE-HOACH.md` §10, `server/README.md` và đề `docs/requires/PA4-rubric-express-back-end.md` (tiêu chí 1, 2, 6, 7, 10).
- Không chạy lệnh nào ghi vào worktree của Codex (`D:\Temp\gs-yen-bookings`, `D:\Temp\gs-yen-f4`, `D:\Temp\gs-yen-r9`): chỉ đọc file và `git log`/`git diff`/`git show`. Để chạy, dùng worktree review riêng của luồng ở chế độ detached tại SHA đang review (A `D:\Temp\gs-yen-cr-a`, 3211, `gradstudio_yen_cra(_test)`; B `D:\Temp\gs-yen-cr-b`, 3212, `gradstudio_yen_crb(_test)`; C `D:\Temp\gs-yen-cr-r9`, 3209, `gradstudio_yen_cr9(_test)`), `npm ci --ignore-scripts` trong `server/`, `server/.env` riêng không commit; kiểm reflog trước khi tin HEAD. Test chưa commit thì chép file test từ worktree của Codex sang worktree của bạn để chạy. Docker và container: dùng chung như Codex, tự mở nếu tắt, không xóa hay dừng container, không đụng database của luồng khác.
- Không commit, không push, không bình luận trên GitHub. Mọi kết quả ghi vào `D:\Temp\gs-yen-review-out\vong-<n>\`.
- Kiểm theo bằng chứng, tự chạy chứ không tin báo cáo của Codex: `npm test`, `contract-check --only <file>` (cả `--strict-values`) trên server mới seed, request HTTP tay cho từng ca sai của luật, S1 (chuỗi `' OR '1'='1`, `'; DROP TABLE users; --`, `{"$ne": null}` ở mọi trường và query), S4 (customer2, staff3, linh gọi endpoint Admin; mọi lần là 401, 403 hoặc 404 và không có gì đổi), và màn bằng trình duyệt của bạn khi luồng có giao diện (server của bạn trên 3001 chỉ khi 3001 đang trống, `npm run dev` ở `client/`, đăng nhập Thảo, mở thẳng route và tải lại). Tắt mọi server bạn mở khi xong.
- Với test và code: theo mục 7 của file kế hoạch (Mục kiểm khi review test, Mục kiểm khi review code) nếu prompt nói tới; luôn kiểm test mới không mâu thuẫn với test đã commit.
- `REVIEW.md` viết tiếng Việt cho tôi đọc:
  - SHA đã review của từng luồng, bảng đã chạy gì và kết quả thật;
  - từng phát hiện đánh số theo luồng (`A-1`, `B-2`…), mỗi phát hiện có mức (Chặn PR / Nên sửa / Ghi chú), file:dòng, bằng chứng (lệnh và kết quả), lý do theo contract, đề hoặc PO, cách sửa đề xuất;
  - cuối mỗi luồng có mục **"Yêu cầu sửa cho Codex"**: danh sách ngắn, chỉ những gì cần sửa, viết để dán thẳng cho Codex. Luồng không có gì cần sửa thì ghi "Không có yêu cầu sửa";
  - phần chưa kiểm được và lý do ghi riêng. Không bịa.
- Log của chính lượt review: mỗi luồng được review có một cặp file trong `D:\Temp\gs-yen-review-out\vong-<n>\<luồng>\`, cùng giờ lấy từ đồng hồ. Codex sẽ commit nguyên văn hai file này.
  - `brief-<giờ>-yen-<việc>.md`: đúng mẫu `docs/brief/entries/pa4/`, heading `### YYYY-MM-DD HH:MM — Yến — Review of <việc>`, dòng `Tool:` đúng model, chép nguyên văn prompt kèm khối ràng buộc.
  - `ai-log-<giờ>-yen-<việc>.md`: đúng mẫu entry AI-LOG, viết đầy đủ, tiếng Anh, Changed ghi "No code changed; findings in the review handed to Codex", Checks ghi đúng những gì đã chạy.
- Báo tôi: đường dẫn `REVIEW.md`, số phát hiện theo mức của từng luồng, luồng nào sẵn sàng mở PR.
```
