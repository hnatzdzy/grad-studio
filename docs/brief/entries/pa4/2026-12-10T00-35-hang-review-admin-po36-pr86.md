### 2026-12-10 00:35 — Hằng — Review Admin PO36 PR #86 before integration

Tôi muốn bạn review PR #86 bằng code, diff và bằng chứng thực tế trong lúc chờ phối hợp lỗi binary checker với Vy. Lượt này chỉ review và ghi hồ sơ; không triển khai tính năng, sửa source của Yến, merge, commit hay push.

## Baseline

- Nhánh làm việc: `hang/pa4-staff-gallery-api`; HEAD trước commit brief: `6b678ab66b5f871fd33322fcace45e37dedf692f`. Tracked tree và index sạch; chỉ `client/dist/` untracked. Giữ nguyên thư mục đó.
- PR #84 vẫn Open/Draft, remote HEAD `1efd15f5926cfdcb08dd834ea05eba815cd4ce42`. Commit brief binary checker `6b678ab` mới ở local. Không push lại vì lượt này không có quyền push.
- Target review: PR #86, `yen/f4-conversations-admin`, lần kiểm gần nhất ở `8e4314fcc78940738216f7922379c59c6c66af72`, Open/Draft. Commit target đã có trong object database local. Xác minh lại head trước khi review; nếu remote đổi thì báo rõ hash và delta, không tự đổi target tích hợp.
- PR #77 `yen/bookings-admin` vẫn ở `89a992c317e854b927f7ec39cbc242dd5bb7f398`, đã tích hợp local. Bản sửa legacy extras chưa được đẩy tại lần kiểm gần nhất. Không sửa booking service thay Yến, không nhận #86 là bản sửa legacy extras nếu diff không có.
- PO36 phía khách, shared helpers của Vy, F9 và main đã tích hợp. Không giao lại hoặc triển khai lại chúng. Không chạy thêm agent.
- GitHub CI của HEAD published mới: runs `48359586354` và `48359586555`, gates SUCCESS, server 619/619, backend FAILURE do PA4 13/14 file, chỉ `gallery.md:442`. Đây là kết quả GitHub trước #86, không phải kiểm tra #86. Không chạy lại full suite chỉ để lặp kết quả này.

## Việc cần review

1. Đọc AGENTS.md, PO36 và các handoff liên quan, contract Admin/customer, shared conversation-core, mapper/customer service đang tích hợp. Kiểm Git thực tế và xác nhận không có trợ lý khác đang ghi cùng working copy. Không reset, stash, checkout đè hoặc thay index hiện tại.
2. Xác định merge-base của target với HEAD hiện tại. Đọc diff PR và diff liên quan so với cây tích hợp, liệt kê file incoming thực sự và phụ thuộc. Đừng coi mọi khác biệt giữa hai branch là thay đổi của PR; không làm mất các commit mới của nhánh Hằng khi đề xuất tích hợp.
3. Review contract trước source: Admin có thể có DTO riêng với các field invalidation nullable và timestamp; đối chiếu đúng contract Admin, không bắt nó giống DTO khách. Mock PA3 đóng băng; không yêu cầu thêm metadata vào mock hoặc sửa assertion mock để khớp DTO Express.
4. Review `server/src/repositories/conversations-admin.js`, `server/src/services/conversations-admin.js` và call sites của API repository bị thay đổi. Kiểm tra metadata currentProposal và message lịch sử lấy từ đúng proposal, snapshot cũ được giữ, transaction/read consistency, lock dùng chung với luồng khách và booking creation. Kiểm nested transaction/lock ownership theo implementation shared helper thật; không sửa helper của Vy.
5. Review BookingPanel, ConversationsPage, Planner và CSS: invalidated hiển thị rõ reason, khóa Tạo booking, vẫn cho Admin gửi đề xuất mới; sau đề xuất mới phải chờ khách đồng ý lại. Phân biệt invalidated, declined và superseded trong lịch sử. Kiểm dữ liệu cũ/null và state sau refresh; đọc layout text 200% cùng artifact, không nhận screenshot là bằng chứng tự chạy browser.
6. Review `server/test/conversations-admin-po36.test.js`: assertion có kiểm hành vi thật hay chỉ setup DB rồi so mapper; các ca material change/costume-only, history after replacement, invalidated booking refusal và fresh agreement, rollback và concurrency được phủ đến đâu. Đối chiếu test với customer integration tests sẵn có; ghi rõ khoảng trống thay vì claim phủ chung mọi race.
7. Review brief, AI-LOG và `checks/f4-po36/` của Yến: attribution, hash/tree, test counts, nguồn browser evidence và giới hạn. Đọc ảnh nếu cần kết luận về giao diện; không chỉ dựa lời tổng kết. Kiểm lịch sử contract có trước implementation và tính tương thích với cây Hằng hiện tại.

## Kiểm tra có chọn lọc

- Ưu tiên đọc source/diff trước; không cần chạy DB để xác nhận điều có thể kết luận bằng code.
- Nếu cần chạy test target, dùng bản sao review tách biệt ngoài working tree chính hoặc worktree/branch riêng, không checkout target lên nhánh đang làm. Tuân thủ ownership và giữ nguyên mọi artifact sẵn có. Không thêm dependency hoặc sửa code để làm test xanh.
- DB chỉ dùng `127.0.0.1:55437/gradstudio_test`, container `gradstudio-hang-pg17-test`. Không chạy song song reset/test DB. Trước reset phải bảo đảm không có Express/test khác dùng DB; nếu chưa xác minh được thì ghi chưa chạy phần đó. Không in secret, không gọi gateway/SMTP thật. UPLOAD_DIR và build output dùng absolute temp ngoài repo.
- Test đơn thuần trên cây target không chứng minh đã tích hợp với HEAD Hằng. Ghi rõ cây/hash của từng kiểm tra, test nào bạn tự chạy và test nào chỉ đọc từ hồ sơ/CI. Nếu kiểm tra cần merge hoặc sửa source chưa được phép, ghi giới hạn và đề xuất bước sau, không tự thực hiện.
- Không sửa checker, runner, workflow, contracts, mock, snapshot PA3 hoặc source của bất kỳ owner nào trong lượt review này. Không thay CI policy để che lỗi gallery đang chờ Vy.

## Hồ sơ và bàn giao

- Ghi report mới ở `checks/`, tên rõ là review PR86. Findings xếp theo mức độ, mỗi finding có file/dòng hoặc commit, trigger, tác động và bằng chứng; phân biệt lỗi chắc chắn với phần cần xác minh. Nếu không có finding chặn thì nói rõ phạm vi đã kiểm và giới hạn.
- Báo hash target thực tế, merge-base, nhóm file incoming, kết quả kiểm tra và đề xuất có nên tích hợp. Nếu cần Yến/Vy sửa, đề xuất yêu cầu cụ thể theo ownership; chỉ soạn lời nhắn để tôi gửi, không tự đăng GitHub/comment/chat.
- Nếu có thể tích hợp, đề xuất các nhóm commit và message tiếng Anh cho bước sau; chưa thực hiện merge hoặc commit nào. Giữ quyền merge và push riêng.
- Tự ghi entry AI-LOG mới theo clock Asia/Saigon. Request chỉ trỏ đường dẫn brief này và commit chứa brief, không ghi ai soạn brief. Ghi đúng tool/model thực tế, file đã tạo, kiểm tra thực chạy, kết quả đọc từ Yến/GitHub và phần chưa chạy. Không sửa root AI-LOG.md/brief.md, không logs:build, không viết lại entry lịch sử.
- Chạy `npm run check` và kiểm tra whitespace phù hợp cho hai file hồ sơ mới. Dừng trước stage/commit; bàn giao diff để review. Không ghi PASS cho test chưa chạy.
