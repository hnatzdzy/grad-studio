### 2026-12-09 17:12 — Hằng — Integrate customer PO36 with the existing conversation helpers

Triển khai PO36 phía khách theo contract đã commit, giữ history test đỏ trước source. Nhánh `hang/pa4-staff-gallery-api`; HEAD trước brief `2b18606`. Contract `76f1d7a`, bàn giao `e1e6467`, test đỏ `0cfa5ea`, hồ sơ baseline `2b18606`. Kiểm Git thực tế trước làm, không merge/rebase/reset/stash/đổi nhánh. `client/dist/` untracked phải giữ nguyên.

## Điều kiện phối hợp còn thiếu

Danh sách costumeExtras phải có một nguồn server-owned cho cả customer invalidation và booking creation của Yến. Hai tên đã chốt là `Thuê áo cử nhân`, `Thuê áo dài`; không cần hỏi lại nghiệp vụ. **Path/export/owner của nguồn chung chưa có phản hồi Vy trong context hiện tại.** Không coi câu hỏi đã soạn là được Vy duyệt. Trước khi wiring phân loại trang phục, đọc phản hồi mới nhất của Hằng/Vy; nếu chưa có, báo rõ dependency và chỉ làm phần mapper/comment độc lập ở dưới, chưa claim PO36 hoàn tất. Không tự thêm shared module, sửa helper Vy, duplicate danh sách ở nhiều service hoặc dựa vào prefix/body để né phối hợp. Nếu phản hồi chọn module mới do Hằng quản lý thì làm đúng path/export đã thống nhất và bàn giao Yến import cùng nguồn.

## Phạm vi implementation

1. `server/src/services/conversations-customer.js`: currentProposal mapper thêm `invalidationReason` chỉ khi status invalidated, đọc metadata persisted đã có. Với pending/accepted/declined field phải absent, không null. Dùng mapper này ở list/detail/write; không đưa metadata vào historical proposal/proposalAnswer messages hoặc sửa snapshot.
2. Trong sendMessage: giữ validation/auth/ownership và routing lock hiện tại. Sau khi lock và xác định receiving thread từ dữ liệu đã đọc lại dưới lock, chỉ bookingRequest mới gọi `invalidateProposalForRequest` trước append. Truyền context user/now và **cùng PoolClient q** cho helper, cùng nguồn costumeExtras đã phối hợp. Toàn bộ helper + append + readDetail trong một outer transaction; không gọi bằng pool để helper commit trước append.
3. Giữ routing booked/completed threads. Booking thắng trước thì request route sang open/new thread; source giữ agreement/history. Request thắng trước thì booking-side shared guard thấy invalidated. Không sửa routing để request lọt vào booked thread hoặc bỏ customer routing lock. Helper không tự route; ownership nhận và xử lý result vẫn ở customer service. Không viết lại helper's comparison/lock/invalidation SQL trong service.
4. Không thay nghiệp vụ đã chốt: so latest persisted customer request trước append, không so 09:00 requested với 13:00/14:00 proposed. Plain text không invalidate. No previous request bảo thủ; order-only và chỉ costume add/remove giữ trạng thái. Thay Trang điểm vẫn invalidate kể cả package includes makeup. Repeated requests không đổi invalidated metadata, history cũ giữ nguyên.
5. Chỉ sửa repository/controller của Hằng khi thật sự cần và giải thích diff. Không thay shared helpers/schema/migration, seed, mock, workflow, Admin endpoints/contracts hoặc API mới. `answer()` đã gọi helper answerProposal, không viết lại thứ tự lỗi. Không triển khai booking extras overlay thay Yến.
6. Được cập nhật **chỉ comment** ở `server/test/conversations-customer.test.js` đang nói PO36 chưa quyết: dẫn contract mới và file regression riêng. Không đổi assertion cũ, không thêm skip hoặc sửa test đỏ để pass. Nếu failure thật cần đổi test thì dừng phần đó và báo case/expected/lý do để review riêng. Không tích hợp F9 `0d5e3c1` trong lượt này.

## Kiểm tra và bằng chứng

- Baseline test đỏ: Claude chạy file mới 47 tests, 20 pass, 27 fail, không skip/cancel; Codex tự xác minh bản 41 tests trước bổ sung là 16 pass/25 fail. Không nhận kết quả của nhau là vừa chạy. Không đoán số test của lần chạy tiếp theo.
- Chỉ DB `127.0.0.1:55437/gradstudio_test`, container `gradstudio-hang-pg17-test`; tuần tự mọi suite/reset/seed, fake merchant/secrets, không in secret hay gọi gateway thật. Không chạy thêm agent.
- Sau khi wiring hoàn chỉnh và nguồn chung đã thống nhất: chạy targeted 47 tests trước, cùng customer tests cũ và helper PO36 nếu có thay đổi liên quan. Không cần lặp targeted sau full nếu không có failure mới. Full server suite một lần; dự kiến có 47 tests thêm trên baseline 397 nhưng báo số thực tế, không ép count. Kiểm trigger/function/extra fixture không còn sót.
- Chạy customer contract PA4 với runner hiện có, output ngoài repo và env như CI. Các bước Admin ở cuối vẫn thiếu endpoint nếu chưa tích hợp Yến; phân biệt dependency failure với PO36 example của customer. Không đổi checker/coverage/examples để fake green. PA3 snapshot phải không đổi.
- Chạy npm run check, diff checks, build không cần vì chưa đổi client. Nếu chỉ làm mapper trong lúc thiếu nguồn chung thì báo đúng phần kiểm đã chạy và các test còn đỏ, chưa full green và chưa đề xuất commit hoàn tất PO36.
- Race đã có: request production + shared booking guard/SQL setup, chưa production Admin end-to-end. Không nâng claim chỉ vì tests xanh.

## Hồ sơ và điểm dừng

Tự ghi AI-LOG theo clock Asia/Saigon; Request chỉ dẫn brief path/commit nhận được, không ghi ai soạn brief. Phân biệt baseline, kiểm tự chạy, Codex và GitHub. Ghi nguồn classification được ai bàn giao, path/export/hash nếu có; nếu chưa có thì ghi pending đúng thực tế. Không sửa root logs/brief hoặc logs:build.

Dừng trước stage/commit/push, báo source diff, targeted/full/contract results và failures thật. Tách source, comment test nếu có, và hồ sơ thành nhóm review phù hợp. Codex review rồi commit sau phê duyệt; không yêu cầu Hằng tự commit hoặc chép AI-LOG.
