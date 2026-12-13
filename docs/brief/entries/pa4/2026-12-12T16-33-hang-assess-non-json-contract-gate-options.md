### 2026-12-12 16:33 — Hằng — Đề xuất phương án xử lý gate cho ảnh và lịch ICS

Tôi gửi bạn phân tích mới của Vy về binary `gallery.md:443` và trường hợp tải lịch `.ics`. Bạn kiểm chứng rồi đề xuất phương án tối ưu cho nhóm ở thời điểm hiện tại: đúng yêu cầu môn, giữ khả năng bắt lỗi, dễ review và vận hành, thay đổi ít và giải trình được. Tôi chưa chọn phương án của Vy; đây là lượt phân tích, không phải lệnh làm CI xanh.

## Đề xuất của Vy cần đánh giá

Vy đưa hai phương án:

1. Giữ checker, strict và CI hiện tại; nhóm duyệt ngoại lệ merge chỉ cho lỗi ngoài JSON đã xác minh, vẫn giữ test HTTP riêng và review của thành viên khác. Ghi rõ hồ sơ và ngoại lệ quy tắc CI xanh. Nhược điểm là CI tiếp tục đỏ, phải phân biệt lỗi mới và có thể vướng branch protection.
2. Dùng checker gốc ở chế độ mặc định làm gate bắt buộc; chạy strict bổ sung và lưu báo cáo; giữ test HTTP kiểm ảnh/ICS. Nhược điểm là khác biệt giá trị JSON cũng không còn tự chặn merge, có nguy cơ làm yếu gate.

Vy nghiêng về phương án 1 cho PA#4, nêu hạn 16/12 và cân nhắc phương án 2 ở PA#5. Vy chưa có xác nhận máy chấm bật strict hay không. Các nhận định về điểm rubric và thời hạn trong tin nhắn là thông tin cần kiểm chứng, không phải cam kết điểm hay xác nhận chính thức. Đường dẫn Vy gửi thuộc máy của Vy (`D:/Nam4/.../gradstudio-pa2/...`); tìm tài liệu tương ứng trong repo này, không dùng nguyên đường dẫn đó.

## Đọc nguồn và kiểm trạng thái

- Đọc `../CODEX.md`, quy tắc bắt buộc từ 11/12, `AGENTS.md`, `CLAUDE.md`, rồi kiểm Git thực tế. Mốc gần nhất: nhánh `hang/pa4-staff-gallery-api`, HEAD `cdea42834ce3b51467289dbd53a658e681de82b6`; published #84 `1a01e62`. Snapshot không thay kiểm tra đầu lượt.
- Đọc trực tiếp `docs/requires/contract-check-README.md`, `contract-check.mjs`, rubric PA#3, PA#4, PA#5 và deadline trong nguồn môn hiện có. Không sửa `docs/requires/`. Dẫn path/line và trích ngắn chính xác khi cần; tách điều ghi rõ, diễn giải và điều chưa biết.
- Codex đối chiếu lúc soạn: README dòng 54 nói response ngoài JSON có thể không có body và chỉ so status; dòng 76 nói strict biến khác biệt giá trị thành FAIL. Checker khoảng dòng 557–567 tạo note khi example không có body mà response có nội dung; strict tính note ngoài `stand-in` vào lỗi. Bạn tự xác minh bằng code và probe, không chỉ lặp lời giải thích.
- Đọc `checks/run-server-contract.mjs`, các helper/tests mà nó dùng, workflow CI, `HARNESS.md`, `BACKEND.md`, hồ sơ binary hiện có và lịch sử adapter #91. Runner hiện truyền `--strict-values`; tìm toàn bộ nơi gọi và sự khác nhau local/CI.
- Đọc nguồn GitHub mới liên quan #84/#91 và nhánh/PR calendar hiện tại; xác định SHA, tình trạng CI, ví dụ ảnh/ICS và số ca thực sự ảnh hưởng. Không giả định ICS là binary byte như JPEG: kiểm media type, cách đọc text/JSON, nội dung và lý do FAIL thật.
- Adapter cũ từng cho 196/196 đã bị gỡ ở `e90ef2b8`; không dùng kết quả đó làm quyết định chính thức hay bằng chứng phương án mới. Tin Vy gửi tôi lần này cũng chưa phải ngoại lệ merge hoặc thay đổi gate được nhóm thông qua.

## Phân tích và thử nghiệm cần làm

Đánh giá hai phương án trên công bằng. Được đề xuất phương án thứ ba nếu tốt hơn, nhưng phải chỉ rõ nó thay đổi chính sách gate như thế nào. Đặc biệt xem khả năng giữ strict cho JSON và xử lý thật hẹp các ví dụ response ngoài JSON đã khai báo, bằng lớp điều phối/báo cáo riêng nếu phù hợp; không sửa checker môn. Không mặc định phương án thứ ba hợp lệ hay được duyệt chỉ vì giữ nguyên file checker: lớp bọc cũng có thể làm yếu gate.

Làm probe trong thư mục tạm, dùng checker nguyên bản và fixture HTTP tối giản, không dùng DB/gateway thật. Lưu script, đầu vào, raw stdout/stderr/JSON và exit code để người khác chạy lại. Chỉ là proof of concept để đánh giá, không gắn vào runner/workflow production hoặc thay đổi chính sách repo trong lượt này.

Ít nhất kiểm chứng:

- JSON đúng; sai số tiền/giá trị; thiếu/thừa field; sai status; response lỗi quyền; body đáng lẽ JSON nhưng trả HTML hoặc text.
- JPEG và ICS đúng; sai status; rỗng hoặc sai media type/nội dung; nội dung khác contract. Phân biệt checker gốc bắt được gì và HTTP/domain test riêng phải bắt gì; không nhận header/byte/content là thứ checker đã kiểm nếu nó chỉ so status.
- Nếu có lọc/classify exception: ca được phép chỉ được nhận khi đúng method/path/example/media type và đúng lý do; cùng ví dụ có thêm lỗi khác vẫn FAIL. Một note JSON sai giá trị hoặc lỗi không biết trên resource ngoài JSON không được nuốt. Fail khi report thiếu/hỏng, checker crash, timeout hoặc exit không giải thích được. Đánh giá fingerprint/version, allowlist bị cũ, số ca exception và log lộ nội dung binary.
- Không hard-code tổng PASS/số file để đổi kết quả; không bỏ qua cả `gallery.md` hoặc `calendar.md`; không gắn `continue-on-error` cho mọi lỗi strict. Nếu một ý tưởng không đáp ứng các yêu cầu thì loại và lưu bằng chứng thất bại.
- Với phương án 1: việc phát hiện lỗi mới có tự động hay hoàn toàn dựa người đọc log; branch protection/ruleset thực tế có cho merge không; ngoại lệ phải do ai chốt, phạm vi/thời hạn/điều kiện và audit thế nào. Chỉ đọc rule nếu có quyền; không đọc được thì ghi chưa biết, không đề nghị mặc định tắt bảo vệ nhánh.
- Với phương án 2: liệt kê cụ thể lớp lỗi strict mất quyền chặn và test hiện có có thật sự phủ không. Không khẳng định thêm test nghiệp vụ tương đương mọi kiểm giá trị JSON nếu chưa chứng minh.

## Kết quả tôi cần

Viết report tiếng Anh dưới `checks/`, kèm evidence vừa đủ. Phần trả lời tôi dùng tiếng Việt, dễ hiểu, bắt đầu bằng một phương án bạn khuyến nghị và lý do, rồi bảng so sánh: độ đúng với nguồn môn, lỗi còn tự chặn, mức thay đổi gate, rủi ro PA#4/PA#5, độ phức tạp, ownership, khả năng rollback và khối lượng trước hạn. Không tự chấm điểm hoặc nói một phương án bảo đảm mức điểm.

Nêu rõ:

1. Đâu là lỗi/giới hạn checker và đâu là strict tự bổ sung; chứng minh bằng probe trước/sau và negative controls.
2. Phương án nên làm ngay, phương án dự phòng, lý do loại các phương án khác; nếu cần hỏi giảng viên thì soạn câu hỏi ngắn kèm ví dụ tối giản, không tự gửi.
3. Nếu được duyệt triển khai sau này: nhóm file cần đổi, chủ sở hữu, thứ tự commit, checks bắt buộc và điều kiện rollback. Chỉ viết kế hoạch; không áp dụng hay sửa rules để hợp thức hóa.
4. Quyết định nào cần tôi/Vy/cả nhóm duyệt riêng; cách ghi entry AI-LOG theo quy định, không sửa trực tiếp AI-LOG gốc trong feature branch.
5. Ảnh hưởng thực tế đến việc hoàn tất phần tôi: code đã có, strict/backend CI/merge còn phụ thuộc gì, kiểm tay nào vẫn làm độc lập. Không bịa phần trăm hoặc gộp CI backend FAIL vào câu tất cả đã đạt.

## Giới hạn và bàn giao

Tôi chỉ cho phép đọc, thử nghiệm cô lập và ghi report/evidence/AI-LOG thực tế. Không sửa source sản phẩm, checker, workflow, runner chính, tests hiện có, contract, seed, AGENTS hoặc cấu hình GitHub. Không đăng comment/review, không Approve, merge, push, stage hoặc commit; tin nhắn gửi đồng đội/giảng viên chỉ để draft. Không chạy agent khác.

Web đang được mở để tôi kiểm tay: mock `localhost:3001`, preview `127.0.0.1:4173`, build tạm `gradstudio-manual-cdea4283` trong TEMP. Không dừng/restart/chiếm port hoặc sửa trạng thái phiên đó. Probe dùng port riêng và dọn đúng process của bạn. Không bật Docker, reset DB, gọi gateway/SMTP thật, tải dependency mới hoặc in secret. Giữ nguyên 99 file `client/dist/`, 360 PNG local và evidence cũ, kiểm hash đầu/cuối.

Bạn ghi AI-LOG thực tế riêng bằng tiếng Anh, giờ từ đồng hồ; Request chỉ trỏ brief này và commit chứa nó. Ghi đúng nguồn số liệu, lỗi thử nghiệm và kiểm đã chạy; không viết AI-LOG cho Codex. Chạy `npm run check`, kiểm syntax/probe và whitespace phù hợp; Markdown ignore không được gọi là đã format-check. Bàn giao report, evidence, AI-LOG và đề xuất nhóm commit/message tiếng Anh; dừng chờ tôi review, chưa áp dụng phương án.
