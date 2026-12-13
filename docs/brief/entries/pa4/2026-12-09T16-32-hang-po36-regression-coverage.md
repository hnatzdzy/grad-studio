### 2026-12-09 16:32 — Hằng — Complete the customer PO36 regression coverage

Review bổ sung trước khi commit test đỏ. Nhánh `hang/pa4-staff-gallery-api`, HEAD trước brief `9e7dfdf`. Đọc Git thực tế: file `server/test/R2-PO36-customer-endpoints.test.js` và AI-LOG `2026-12-09T16-27-hang-po36-customer-regressions.md` đang untracked, phải giữ lại để bổ sung, không ghi đè/xóa/reseed thay file. Brief này được commit riêng trước giao việc, không được stage hai file đang review vào commit brief.

Codex đã đọc toàn bộ test và tự chạy targeted tuần tự trên DB `127.0.0.1:55437/gradstudio_test`: 41 tests, 16 pass, 25 fail, 0 skip/cancel; các failure là status/reason/race nghiệp vụ. Sau chạy đã query và thấy 0 po36_test triggers, 0 functions và 0 fixture extras Thuê vest. Đây là kết quả Codex, không nhận là Claude vừa chạy. Report ngoài repo: `C:/Users/DELL/AppData/Local/Temp/gradstudio-po36-review-8182ba6690c245918234d4b73bd03d71.tap`.

## Chỉ bổ sung các ca còn thiếu

1. Pending và accepted, mỗi trạng thái một ca bỏ package từ `pkg-tot-nghiep-premium` về null. Giữ preferredStart/extras/headcount như baseline, gửi shootType hợp lệ bắt buộc khi packageId null. Assert proposal invalidated, reason, status và lịch sử/snapshot theo các ca change hiện có. Không dùng 400 validation làm regression.
2. Pending và accepted: thêm riêng `Thuê áo dài` vào request cũ và bỏ riêng `Thuê áo dài` đã có trong request cũ. Tổng bốn ca giữ proposal, dùng baseline hợp lệ, so với 09:00 requested và 13:00/14:00 proposed. Các test order-only hiện có không thay thế được những ca này: một implementation chỉ phân loại áo cử nhân sẽ vẫn qua order-only với áo dài. Giữ nguyên các ca áo cử nhân đã có.

Không sửa source, seed, shared helpers/tests của Vy, assertion cũ, contract, workflow, mock hoặc client. Không merge F9 hoặc nhánh Admin. Không chạy thêm agent. Chỉ dùng DB test trên, tuần tự các tác vụ reset, không gọi gateway/in secret, giữ client/dist/.

Chạy lại file targeted để ghi baseline thật sau bổ sung; phân biệt control xanh với test đỏ nghiệp vụ, không ép số test/failure dự kiến. Xác minh cleanup fixture/trigger sau chạy. Chạy npm run check và diff check; không lặp full server/PA4 runner.

Tự ghi AI-LOG mới theo clock thực tế, Request chỉ dẫn brief path và commit. Giữ entry 16:27, nếu cần correction thì append Update chứ không rewrite kết quả cũ. Ghi rõ kết quả mình chạy và kết quả review Codex. Dừng trước stage/commit/push để review và commit test đỏ trước source. Không yêu cầu Hằng tự commit hoặc chép log.
