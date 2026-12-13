### 2026-12-10 00:50 — Hằng — Integrate the reviewed Admin PO36 branch and verify the combined flow

Tôi muốn bạn chuẩn bị tích hợp local PR #86 sau khi tôi duyệt riêng việc giao lượt này. Brief được commit không tự cấp quyền merge. Không merge GitHub PR, commit, push hay đổi Draft.

## Baseline and scope

- Branch `hang/pa4-staff-gallery-api`; HEAD trước các commit hồ sơ/brief là `afcc9ef133dbae75d7b8e3f82ee22893742b9755`. Các commit hồ sơ/brief tiếp theo trên nhánh là hợp lệ; kiểm HEAD thực tế, index và MERGE_HEAD trước khi làm. `client/dist/` untracked phải giữ nguyên.
- Target duy nhất: `8e4314fcc78940738216f7922379c59c6c66af72`, PR #86, `yen/f4-conversations-admin`. Xác minh remote; nếu head đổi thì báo delta, không tự đổi target. Không lấy thêm main, #77 hoặc nhánh khác.
- Review: `checks/pr86-admin-po36-review-20261210.md`, AI-LOG `docs/ai-log/entries/pa4/2026-12-10T00-46-hang-review-admin-po36-pr86.md`. Merge-base `4239197`; merge-tree trước hồ sơ là `f01b071`, không conflict, incoming 30 file. Đây là mô phỏng, chưa merge thật.
- Claude đã chạy trên cây mô phỏng: 123/124 targeted, chỉ lỗi assertion DTO cũ ở integration PO36; test Admin PO36 22/22; partial PA4 Admin8/customer19/bookings12 đều qua; PA3 162/162. Không nhận đó là kiểm tra vừa chạy trên cây mới.
- #77 đã tích hợp ở `89a992c`, nhưng legacy extras chưa sửa; không sửa source booking của Yến. Gallery binary checker vẫn chờ phía môn học; giữ nguyên API/example/strict gate. CI published `1efd15f` không phải CI sau #86.

## Implementation after separate authorisation

1. Xác minh không có trợ lý khác ghi working copy, không có merge dang dở hoặc thay đổi không thuộc lượt này. Không reset/stash/abort công việc khác. Merge target bằng `git merge --no-ff --no-commit 8e4314fcc78940738216f7922379c59c6c66af72`. Nếu conflict ngoài dự kiến hoặc incoming khác phạm vi đã review thì dừng để review; không chọn nguyên một phía.
2. Giữ 30 file incoming trong merge index, byte-identical target khi không có conflict. Không sửa source/contract/UI/test của Yến hoặc helper của Vy. Giữ mock PA3 đóng băng, mọi tích hợp Hằng đã có và cấu hình UPLOAD_DIR.
3. Sửa riêng `server/test/integration-po36-admin-customer.test.js` ngoài merge index: trong ca tạo đề xuất Admin mới sau invalidation, thay assertion absence của `invalidationReason` bằng hai assertion `invalidationReason === null` và `invalidatedAt === null`. Đây là Admin response theo contract đã commit của #86; không đổi assertion DTO khách hoặc nới các assertion hành vi còn lại. Không stage thay đổi test này vào merge commit.
4. Chạy tuần tự test integration PO36 và test Admin PO36 để kiểm thay đổi hẹp trước. Sau đó chạy full server suite, full PA4 runner (fresh seed/server từng resource, strict), PA3 preserved runner và client build ngoài repo. Ghi mọi lỗi thật; binary mismatch gallery có thể vẫn làm full PA4 exit1, không gọi đó là pass. Không chạy lại một suite đã qua nếu không có thay đổi/lỗi mới cần kiểm.
5. Kiểm browser trên cây tích hợp với Express thật: invalidation qua endpoint khách thật, vào A1 thấy reason và Tạo booking bị khóa; gửi đề xuất mới bằng form có catalogue thật, vẫn khóa đến khi khách đồng ý; sau đồng ý tạo booking thành công, reload giữ trạng thái. Dùng fixture riêng và không lẫn hai nhánh trước/sau booking. Kiểm direct route/reload, 360/768/1280, text200%, Tab và cuộn khung chat bằng bàn phím để đọc toàn bộ thẻ đề xuất. Lưu screenshot và kết quả phù hợp trong `checks/`, không chỉnh UI Yến nếu phát hiện lỗi; bàn giao finding theo ownership.
6. Nếu chạy Nu hoặc Accessibility thì mô tả đúng công cụ/cách kiểm. Không nhận screenshot hoặc CDP AX tree là người mở Accessibility pane; không claim test thủ công/gateway chưa chạy. Không dùng broad CSS exception hoặc sửa shared header để che lỗi.

## Environment and records

- Chỉ DB `127.0.0.1:55437/gradstudio_test`, container `gradstudio-hang-pg17-test`; không reset/test DB song song. Trước reset dừng Express và kiểm sessions; sau test kiểm cleanup. Không in secret, không gọi gateway/SMTP thật, không cài thêm dependency. Build/UPLOAD_DIR dùng absolute temp ngoài repo.
- Không chạy thêm agent, không đụng `client/dist/`, root AI-LOG.md/brief.md hoặc logs:build. Chỉ dọn tài nguyên bạn tạo.
- Tạo report integration riêng, không viết lại report review cũ. Tự ghi AI-LOG mới theo clock Asia/Saigon; Request chỉ trỏ brief và commit chứa brief. Tách kiểm tra vừa tự chạy khỏi bằng chứng cũ của Claude/Codex/Yến/GitHub.
- Chạy `npm run check`, staged whitespace check và kiểm riêng file mới ngoài index. Incoming whitespace kế thừa nếu có phải chỉ rõ file/dòng, không tự sửa file owner; không đổi repo/global config hoặc miễn toàn bộ kiểm tra.

## Stop and handover

Dừng trước commit. Bàn giao HEAD/MERGE_HEAD, danh sách incoming trong index, diff test ngoài index, report/artifacts/AI-LOG mới ngoài index, kết quả và giới hạn. Nếu phải dừng vì blocker, giữ trạng thái và báo rõ, không tự abort merge.

Đề xuất nhóm commit để Codex review rồi chờ tôi duyệt:

1. Merge index: `Merge the Admin PO36 conversation changes into the API branch`.
2. Chỉ test của Hằng: `Expect null invalidation metadata on a fresh Admin proposal`.
3. Hồ sơ và evidence: `Record the Admin PO36 integration and browser checks`.

Codex sẽ tự chạy check trước từng commit khi được duyệt; bạn không yêu cầu tôi tự chạy lệnh commit. Push và merge GitHub cần quyền riêng, không nằm trong lượt này.
