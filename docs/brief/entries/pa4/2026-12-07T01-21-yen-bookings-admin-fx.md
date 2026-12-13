### 2026-12-07 01:21 — Yến — Bookings admin review fixes

Tool: OpenAI Codex (gpt-6.2-astra)

```text
FX vòng 1, luồng A \`yen/bookings-admin\` (worktree \`D:\Temp\gs-yen-bookings\`, DB \`gradstudio_yen_bk_test\`, cổng 3101). Ràng buộc chung của lượt trước vẫn áp dụng nguyên văn. Review của Claude Code: \`D:\Temp\gs-yen-review-out\vong-1\REVIEW\.md\`, mục "Luồng A" (A-1 → A-9). Đọc cả mục đó trước khi làm.\
\
Thứ tự commit của lượt này:\
1\. Brief của lượt (như mọi lượt).\
2\. Chép nguyên văn hai file log review, không sửa chữ nào, rồi commit riêng: \`D:\Temp\gs-yen-review-out\vong-1\A\brief-2026-12-07T01-15-yen-review-bookings-admin-tests.md\` → \`docs/brief/entries/pa4/2026-12-07T01-15-yen-review-bookings-admin-tests.md\`; \`D:\Temp\gs-yen-review-out\vong-1\A\ai-log-2026-12-07T01-15-yen-review-bookings-admin-tests.md\` → \`docs/ai-log/entries/pa4/2026-12-07T01-15-yen-review-bookings-admin-tests.md\`.\
3\. Commit contract riêng cho \`docs/api/bookings-admin.md\` (A-8), có dòng \`## Changes\` ghi lý do (máy chấm seed lại trước mỗi file contract):\
&#x20;  \- ví dụ tạo booking thành công lấy \`conv-offer-accepted\`: 201 GS-1025, \`customerId\` \`u-hoa\`, \`customerName\` \`Hoa\`, mốc 26/10/2026 13:00–14:00 (Mai) và 14:00–16:00 (Tuấn, Phòng B), cùng gói, giá, cọc, 30 ảnh; ví dụ lặp lại cũng dùng \`conv-offer-accepted\`;\
&#x20;  \- ví dụ danh sách bắt đầu bằng GS-1025;\
&#x20;  \- ví dụ GS-1022 cho \`progress.editing: null\`, sửa câu văn nói GS-1022 30/30 (schema PA#4 không lưu số ảnh đã chỉnh, nên số đó chưa biết);\
&#x20;  \- viết lại đoạn "Starting data and example order" theo seed PA#4 (\`conv-linh-1024\` đã nối GS-1024, GS-1021 có pay-9004 13:55–14:10 ngày 23/10 theo \`APP_NOW\`).\
&#x20;  Chạy \`contract-check --only bookings-admin.md\`: vẫn 404 vì chưa có route, chỉ để chắc file đọc được.\
4\. Sửa ba file test (vẫn chưa commit cho tới bước này):\
&#x20;  \- A-1 \`R7-change-cancel.test.js\`: nhánh \`remaining\` dùng \`{ status: 'Đã đặt lịch', photosChosen: true }\`, bỏ \`shootDone: true\`. Bỏ nhánh \`return\` sớm, để sau 14:10 đổi giờ thành công và \`pay-9004\` là \`Thất bại\` như các nhánh khác.\
&#x20;  \- A-2 \`bookings-admin.test.js\`: bỏ test \`schedule distinguishes an unknown resource from a valid move\`.\
&#x20;  \- A-3: ca \`blank conversation\` dùng \`''\` thay cho \`' '\`.\
&#x20;  \- A-4: ca mã booking sai trong path, ca đổi số mốc và ca đổi độ dài chỉ kiểm \`400\` + \`VALIDATION_FAILED\`, không kiểm tên khóa trong \`details.fields\`.\
&#x20;  \- A-5: thêm test \`R2 a conversation that already has a booking is refused with the contract message\`: POST \`conv-linh-1024\` → 409 \`INVALID_STATUS\` \`Hội thoại này đã có booking.\`, số booking vẫn 5; rồi POST \`conv-offer-accepted\` → 201.\
&#x20;  \- A-6, A-7: thêm \`staff3\` và \`customer2\` vào các vai bị từ chối; gộp test từ chối thành mỗi endpoint một test lặp qua các vai (một lần reseed), giữ kiểm "không có gì đổi" và yêu cầu thành công cuối test.\
&#x20;  Không thêm kỳ vọng nào contract không nói. Chạy \`npm test\` cả bộ: test mới đỏ chỉ vì 404 \`NOT_FOUND\`, test cũ xanh. Ghi thời gian từng file mới và cả bộ. \`npm run check\` ở gốc, rồi commit ba file test trong một commit (message nói đã thêm test gì).\
5\. AI-LOG của lượt. Rejected ghi những gì review bác (A-1, A-2, A-3, các khóa đoán ở A-4) và lý do. Went wrong ghi các kỳ vọng sai đó, ai bắt được (review của Claude Code), đã sửa thế nào. Thêm dòng \`- \*\*Update (2026-12-07):\*\* …\` vào entry \`2026-12-07T00-45-yen-bookings-admin-tests.md\`, nói các test nào đã đổi trước khi commit theo review vòng 1.\
\
Không đụng hàm chung, helper, seed. Mục "Ghi riêng để báo Vy" trong review không phải việc của bạn. Chưa push. Cuối lượt gửi: SHA từng commit, bảng tự kiểm, danh sách tên test, kết quả đỏ thật, thời gian.

```
