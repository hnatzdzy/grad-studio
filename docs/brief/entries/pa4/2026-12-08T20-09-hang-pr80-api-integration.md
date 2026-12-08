### 2026-12-08 20:09 — Hằng — Integrate the PR 80 API handoff

Tool: Claude Code (record the actual model in the AI-LOG).

> Tôi tiếp tục PA#4 trên `hang/pa4-staff-gallery-api`. F8/F9 đã được review và commit: migration `775bc18`, source `03d2263`, AI-LOG `c17a0bf`. Regression report đỏ có trước source tại `3ade591`. Không giao lại phần implement đã xong. Kiểm Git thực tế và chỉ giữ `client/dist/` untracked, không add/xóa/ignore thư mục đó.
>
> Vy bàn giao toàn bộ `vy/shared-helper-regressions` qua PR #80: https://github.com/NhatVy177/grad-studio/pull/80#issuecomment-7516619470 . Codex kiểm lúc 20:09 ngày 08/12: PR vẫn OPEN/Draft, head `66c0b0244767893ac03b296aeb45e063087b117f`, chưa có phản hồi mới. Cần giữ toàn bộ nhánh bằng merge commit, không cherry-pick/squash/rebase. Không đóng PR, xóa nhánh, push, mở PR hoặc gửi bình luận trong lượt này.
>
> Quyền Git: bạn không tự commit/merge. Bước nhận nhánh local cần tôi cho phép riêng; brief này không thay quyền đó. Nếu chưa có merge đang dở hoặc merge đã được tôi xác nhận, chỉ đọc/preflight và báo sẵn sàng, không sửa source tích hợp. Khi tôi đã khởi tạo/cho phép bước merge, bạn xử lý conflict và kiểm tra nội dung; để Codex đề xuất/check/stage/commit khi tôi duyệt. Ghi rõ parent/hash thật và tình trạng merge trong AI-LOG. Không stash/reset hoặc bỏ thay đổi để làm sạch cây.
>
> Nguồn đã có object local ở `66c0b02`; trước khi nhận nhánh phải đối chiếu lại PR head để không dùng ref cũ. Nếu head thay đổi, đọc diff tăng thêm trước. Codex so sánh hai phía từ merge-base: chỉ `server/src/routes/index.js` có thay đổi ở cả hai nhánh; đây chưa phải kết quả merge thử. Resolve bằng giữ đầy đủ router: auth, availability, admin, catalogue, conversationsCustomer, gallery/previews/staffJobs của tôi và bookingsCustomer/payments/reminders của Vy. Giữ `staffJobsBodyErrors` đúng scope và auth gallery theo từng route để không chặn booking/payment bên Vy. Kiểm cả import và mount, không chọn nguyên ours/theirs.
>
> Giữ nguyên fixes của Vy cho URIError, reminder failed/unsent, runner PA3/PA4, CI, các API F7 và migration 008; giữ migration 100 cùng provenance report của tôi. Kiểm migrate trên DB test và danh sách schema_migrations có cả 008 lẫn 100, không sửa migration đã tồn tại. Không sửa shared helper, seed, dependencies hay contract chỉ để qua test.
>
> Sau merge, chạy baseline S4/R6 để ghi lỗi thực tế trước khi chỉnh test. Có hai lỗi test đã xác định bằng code, được đề xuất sửa trong lượt này sau khi tôi duyệt brief:
>
> 1. `server/test/S4-ownership.test.js`: chỉ đổi expected status của owner POST proposal-answers từ 200 thành 201 theo contract hiện hành và review đã đăng của tôi: https://github.com/NhatVy177/grad-studio/pull/80#discussion_r4840767814 . Giữ mọi assertion quyền sở hữu/DB và ca đối chứng, không sửa API đúng contract về 200.
> 2. `server/test/R6-steps.test.js`: helper `remainingRows()` hiện SELECT tất cả payment remaining rồi hai test mong rỗng, control mong length 1. Seed có `pay-9002` của GS-1022, nên 404 hiện che lỗi query. Chỉ scope query thành `WHERE type = 'remaining' AND booking_code = $1 ORDER BY id`, `['GS-1020']`; giữ ba assertion và seed. Ghi nhận đây là lỗi test do thiếu booking scope, không phải lỗi API.
>
> R6 còn cần cấu hình gateway test để control tạo payment không bị 503 khi thiếu sandbox credentials. Dùng `gatewayEnv` có sẵn từ `server/test/helpers/f7.js` của Vy, truyền qua option `env` của `startTestServer` như các test F7 hiện có; chỉ gọi helper, không sửa/nhân bản helper hay cấu hình secrets thật. VNPay tạo checkout URL có thể kiểm qua HTTP thật mà không gọi thanh toán ngoài. Nếu import helper gây side effect hoặc API test server không hỗ trợ thì báo đúng chỗ, không đoán. Không gọi sandbox thật hoặc fake HTTP success để ép xanh.
>
> Mọi sai lệch khác ngoài hai query/status correction và wiring cấu hình test ở trên phải báo bằng response/contract cụ thể, không tự nới test, bỏ ca, sửa seed hoặc đổi payment service của Vy. Merge commit chỉ gồm phần nhận nhánh và resolve conflict; các sửa test phải là commit riêng sau merge. Không lẫn lỗi đã được source mới sửa với test đỏ trước code: correction này có baseline thật, không dựng lại lịch sử đỏ.
>
> Chạy lần lượt trên DB `gradstudio_test` ở `127.0.0.1:55437` sau khi xác minh đích, không in secrets; không chạy hai suite/runner cùng reset DB:
> - Targeted S4, R6, staff-jobs (report regression phải chạy hết), R5, S5; rồi full server suite.
> - `npm run check`, root `npm test`, `node --test checks/contract-targets.test.mjs`.
> - Runner contract PA4 từ nhánh Vy: từng file catalogue/conversations-customer/gallery/staff-jobs/payments bằng `--only`, sau đó full runner, dùng cấu hình sandbox test theo tài liệu hiện có. Mỗi file fresh seed/fresh Express. Đừng gọi targeted pass là full pass. Nếu thiếu config, ghi rõ bước bị chặn và diagnostic nào thực sự chạy.
> - PA3 preserved snapshot/checksum và runner mock theo BACKEND.md; dùng một mock mới, port riêng đã kiểm tra, không dừng tiến trình của tôi.
>
> Contract/runner còn có hai góp ý trên PR: nếu checker không ghi JSON thì runner phải ghi FAIL và tiếp tục; output path local chưa ignore. Lượt này ghi lại trạng thái và ảnh hưởng, không tự mở rộng sửa runner/CI. Chọn output JSON trong thư mục tạm ngoài repo để tránh thêm artifact không duyệt. Không sửa checker gốc hoặc preserved snapshot để che failure. Nếu full contract đỏ vì availability wording/API của Yến/PO34 ví dụ hoặc lỗi khác, phân loại rõ file/endpoint/owner, giữ failures và không nhận toàn PA#4 xong.
>
> Tự ghi file AI-LOG thực tế cuối lượt, heading/tên lấy từ đồng hồ. Ghi baseline, query/status/env được sửa với lý do và quyền duyệt, check đã chạy vs bị chặn, hash merge nếu có và các parent, phần còn chờ. Không sửa nội dung lịch sử; cần đính chính thì thêm Update. Giữ PO36, mock/ví dụ HTTP PO34, BACKEND.md phần R5/R6/S5/uploads, browser smoke, race selection/payment và progress.editing Admin trong danh sách còn lại; không kéo tất cả vào lượt tích hợp này.

Git preparation (each action needs its stated approval):

- Branch: `hang/pa4-staff-gallery-api`.
- Brief only, proposed message: `Request the PR 80 API integration and scoped test corrections`.
- A later local merge, after separate approval, must retain both parents and the complete verified Vy head. Proposed message: `Merge the shared helper and payment handoff into the API branch`.
- Post-merge test correction, after review: only `server/test/S4-ownership.test.js` and `server/test/R6-steps.test.js`. Proposed message: `Align S4 status and scope R6 payment integration checks`.
- AI-LOG for integration stays in a separate records commit; propose its exact path and message from the actual turn. No AI co-author trailers.

```powershell
git add -- docs/brief/entries/pa4/2026-12-08T20-09-hang-pr80-api-integration.md
git commit -m "Request the PR 80 API integration and scoped test corrections"
```

Do not execute merge/push/PR operations from this command block. Codex will verify branch, index and `npm run check` before the approved brief commit.
