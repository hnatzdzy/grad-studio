### 2026-12-09 23:00 — Hằng — Integrate Admin bookings and verify real endpoint boundaries

Tôi duyệt cho bạn merge local #77 vào `hang/pa4-staff-gallery-api`, rồi kiểm tích hợp và dừng trước commit/push. Không merge PR trên GitHub, không đổi trạng thái Draft/review và không chạy thêm agent.

## Mốc cố định

- HEAD trước brief: `12d822ec1acc61762a91b838b50bb4fd8bc2180a`. Merge main `4239197` đã commit ở `975f73c`; PO36 phía khách ở `260cad4`, F9 và các bằng chứng đã commit. Không merge lại main.
- #77 (`yen/bookings-admin`) vừa kiểm là Draft, head **`89a992c317e854b927f7ec39cbc242dd5bb7f398`**. Đây là hậu duệ của `1f58a92`, đã merge cùng main `4239197` và thêm hồ sơ; so sánh GitHub không có thay đổi mới ở service/repository/contract bookings-admin giữa hai head này.
- Hồ sơ mới `docs/ai-log/entries/pa4/2026-12-09T22-46-yen-bookings-admin-vy-review.md` ghi hai regression legacy extras của Yến còn untracked, chưa nằm trong head trên. Không nhận chúng là test đã tích hợp hay đã xanh. Vy đã yêu cầu bảo vệ extras ngoài trang phục; source #77 chưa sửa/import danh sách chung.
- Nguồn chung do tôi sở hữu: `server/src/services/costume-extras.js`, export `COSTUME_EXTRAS`, có từ `260cad4`. Không tạo bản sao hoặc đổi helper/hook của Vy.

## Merge và giới hạn ownership

1. Kiểm branch/HEAD/index/MERGE_HEAD và công việc đang chạy. Nếu không đúng baseline hoặc có merge khác thì báo, không reset/abort/stash. Giữ nguyên `client/dist/`, không stage/delete/ignore.
2. Fetch, xác minh ancestry và merge đúng head `89a992c317e854b927f7ec39cbc242dd5bb7f398` bằng `--no-ff --no-commit`. Nếu remote tiến thêm, báo hash mới và delta; không tự thay target.
3. Giữ toàn bộ router hai bên, đặc biệt `/api/admin/bookings`, `/api/admin/conversations`, gallery trước bookings-customer và middleware scoped. Không chọn nguyên một bên khi resolve. Giữ script/dependency/lockfile hiện có và mock PA3 đóng băng.
4. Chỉ resolve merge và thêm kiểm tra/hồ sơ tích hợp thuộc phía tôi. Không tự sửa service/repository/test của Yến để xử lý legacy extras. Đọc và ghi rõ kết quả/bằng chứng cho Yến; không sao chép regression uncommitted từ máy/worktree của Yến. Nếu lỗi chặn fixture/test, báo đúng giới hạn, không dùng adapter thay endpoint rồi gọi là end-to-end.

## Kiểm tích hợp

- Viết test tích hợp mới ở file riêng, giữ nguyên 47 regression khách và test của Yến. PO36 phải đi qua route production: gửi đề xuất Admin, khách đồng ý, khách gửi bookingRequest và Admin tạo booking. Fixture SQL/helper chỉ dùng khi chuẩn bị hoặc điều khiển lock và phải ghi nhãn.
- Race PO36 có thứ tự được chứng minh bằng lock/barrier, không chỉ Promise.all hoặc sleep: request đổi thông tin commit trước thì tạo booking từ đề xuất cũ bị từ chối; tạo booking commit trước thì request được route đúng và booking/snapshot cũ không bị ghi đè. Kiểm response lẫn DB và dọn trigger/function/fixture trong finally.
- Control chỉ thêm/bớt từng loại áo cử nhân/áo dài vẫn giữ giờ, giá, số ảnh, số người và Trang điểm của đề xuất; đối chiếu extras sau tạo booking. Thay đổi Trang điểm qua endpoint khách phải invalidate. Legacy extras không qua invalidation là finding riêng theo review của Vy, không được suy ra là đã an toàn từ các control này.
- Kiểm selection/payment bằng production endpoints trên dữ liệu hợp lệ: lưu lựa chọn và xác nhận remaining payment cạnh tranh thì kết quả phải nhất quán với payment lock và snapshot; sau payment thành công không được sửa selection. Chỉ dùng callback ký giả theo cơ chế test hiện có, không gọi gateway. Phân biệt tạo attempt pending với xác nhận payment thành công. Nếu chưa điều khiển được thứ tự, ghi thiếu bằng chứng race thay vì chỉ gán nhãn cho hai request đồng thời.
- Bổ sung kiểm K12 qua **PUT /api/admin/bookings/{code}/final-link thật** rồi khách nhận ảnh/reload. Trạng thái đã trả tiền có thể chuẩn bị bằng helper nhưng phải ghi rõ; không gọi đó là thanh toán gateway. Không ghi đè artifacts cũ hoặc đổi nhãn paid-link helper cũ thành bằng chứng endpoint mới. Dùng report/artifact mới nếu có browser check.

## Gates và bàn giao

- Chỉ DB `127.0.0.1:55437/gradstudio_test`, container `gradstudio-hang-pg17-test`; mọi reset/test DB tuần tự, dừng Express trước reset. Không in secret, không gọi SMTP/gateway thật. UPLOAD_DIR và build ở temp tuyệt đối ngoài repo.
- Chạy targeted mới và regression PO36/expiry liên quan, full server suite, root npm run check/tests, contract-target checks và PA3 trên mock mới. Kiểm runner Windows SIGTERM theo baseline đã biết, không hạ assertion để xanh.
- Chạy full PA4 trên Express với UPLOAD_DIR đúng. Báo từng file/ví dụ còn đỏ; gallery binary-body mismatch là giới hạn checker đã biết, không xóa ví dụ hay đổi server để làm đẹp số liệu. Nếu workflow còn thiếu UPLOAD_DIR thì ghi owner Vy, không tự sửa.
- Chạy build/smoke liên quan khi merge hoặc harness thay đổi client. Không lặp toàn bộ W3C/browser nếu không có thay đổi ảnh hưởng; kết quả cũ phải ghi đúng người chạy và cây code.
- Tự ghi entry AI-LOG thực tế theo clock Asia/Saigon, Request chỉ trỏ brief này và commit chứa brief. AI-LOG mới và các test/harness/report tích hợp để **ngoài merge index**; index chỉ chứa file từ merge và resolution. Không sửa root logs/brief hoặc logs:build.
- Dừng trước commit/push. Bàn giao HEAD/MERGE_HEAD, merge index, thay đổi ngoài index, kết quả thực tế, legacy extras finding cho Yến, race/final-link evidence và các giới hạn. Đề xuất merge commit, test/harness và hồ sơ thành nhóm riêng để review.
