### 2026-12-09 23:39 — Hằng — Document the integrated customer and staff APIs

Hoàn thiện phần BACKEND.md của tôi dựa trên source và bằng chứng đã commit, không triển khai thêm tính năng. Branch `hang/pa4-staff-gallery-api`, HEAD trước brief `1a152f82a35946eadd99a5fb199265216224bd42`. Không merge, push, đổi PR, chạy thêm agent hoặc đụng `client/dist/`.

## Nguồn và trạng thái

- Main đã tích hợp ở `975f73c`, #77 head `89a992c` đã merge local ở `4a73a50`. Test/probe `b004b5f`, K12 harness/evidence `f5f8762`, report/log `1a152f8`. Remote #84 vẫn `9a251cf` tại lần kiểm 23:39; kết quả local mới không phải kết quả CI remote.
- Đọc `checks/admin-booking-integration-20261209.md`, các report F9 và AI-LOG tương ứng. Claude chạy full server 619/619, PA3 162/162, PA4 13/14 file và browser final-link 40/40; Codex tự chạy 60/60 (47 regression khách + 13 integration), npm run check và đối chiếu hash HTML, không chạy lại full suite/browser/Nu. Không nhận các kết quả này là vừa chạy trong lượt tài liệu.
- Legacy extras #77 còn sai ở hai ca dữ liệu bypass invalidation, Yến đang xử lý. Không chỉnh booking service/test của Yến hoặc mô tả PO36 đã hoàn tất toàn bộ. Source danh sách chung là `server/src/services/costume-extras.js`, export `COSTUME_EXTRAS`, được tạo ở `260cad4`; service booking của #77 chưa import.
- Workflow chưa đặt UPLOAD_DIR cho PA4 step (owner Vy); gallery binary-body mismatch vẫn là giới hạn checker. Không sửa workflow, checker, contract hoặc source để làm xanh.

## Tài liệu cần cập nhật

Chỉ BACKEND.md và một AI-LOG mới. Giữ nội dung kỹ thuật còn đúng của các owner khác, không viết lại kết quả lịch sử thành kết quả mới. Thêm phần trạng thái tích hợp hiện tại rõ ngày/cây code để người đọc phân biệt các snapshot cũ.

1. Kiểm tra hướng dẫn run/seed/migrate với package scripts, config và migration thật: schema hiện có 000–011 cùng 100, không ghi chỉ 000–007; sửa dòng seed “written in V2” và phần Not done nói cancel chưa có. Phân biệt seed/reset mất dữ liệu với migrate cho DB hiện hữu. Ví dụ chạy kiểm thử chỉ dùng DB `127.0.0.1:55437/gradstudio_test`; không đưa secret hoặc cấu hình gateway thật vào tài liệu.
2. Ghi UPLOAD_DIR cần cho cả seed preview/read preview và upload, là đường dẫn tuyệt đối ngoài server/src/repo, không commit. APP_NOW điều khiển ngày nghiệp vụ, không phải mọi đồng hồ gateway. Mô tả đúng việc gallery hiện dùng deadline persisted/DB clock và khác biệt legacy/Node-clock còn cần theo dõi; không tuyên bố hai cơ chế đã đồng nhất.
3. Mô tả gọn API catalogue, hội thoại khách F1/F3/F6, gallery/selection/receive/preview và staff jobs/editing/upload của tôi. Dẫn các resource contract và route/service/repository chính, không chép lại toàn bộ contract hoặc thêm endpoint chưa có.
4. Điền mapping R2/PO36, R5, R6/PO34–37, S4 và S5 theo test/source thật. Giải thích khóa/transaction và failure case: invalidation trước append, routing khi booking thắng, costume-only giữ snapshot, pending payment chưa khóa selection, paid khóa selection, Nhận ảnh mới hoàn tất; report editing có version/provenance và upload kiểm bytes/giới hạn/quyền. Không gán các test helper/SQL thành route production.
5. Dẫn hai integration test mới, phân biệt race endpoint khách/Admin thật với race guard/SQL cũ. Hướng dẫn kiểm F9/K12 dựa vào report/harness hiện hữu. paid-edited/paid-link có helper/SQL setup, final-link PUT và receive là API thật; signed return giả không phải gateway payment. Staff edit completion trong acceptance vẫn được setup SQL.
6. Chốt mục tồn đọng chính xác: legacy extras của Yến; CI UPLOAD_DIR của Vy; binary checker mismatch; clock/legacy-expiry follow-up; sandbox/gateway và phần nghiệm thu thủ công chưa có bằng chứng. Không ghi PA4/PR #84 sẵn sàng merge hoặc CI xanh.

## Kiểm tra và bàn giao

- Đối chiếu path, tên test, scripts, migrations, DTO với repo thực tế. Không cần chạy lại DB suite, reset/seed, full PA4 hoặc browser chỉ vì sửa tài liệu. Không gọi SMTP/gateway thật.
- Chạy npm run check, git diff --check và kiểm link/path trong phần vừa sửa. Root AI-LOG.md/brief.md không sửa, không logs:build.
- Tự ghi AI-LOG mới theo clock Asia/Saigon. Request chỉ trỏ brief này và commit chứa brief; tách kiểm tra vừa tự chạy với kết quả lịch sử của Claude/Codex/GitHub, ghi đúng model thực tế.
- Dừng trước stage/commit/push. Bàn giao diff BACKEND.md, entry AI-LOG và kết quả kiểm tra để review; không biến findings của Yến/Vy thành phần tự nhận đã sửa.
