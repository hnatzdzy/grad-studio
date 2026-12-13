### 2026-12-12 16:08 — Hằng — Đính chính hồ sơ đánh giá gate ngoài JSON

Tôi yêu cầu bạn đính chính hồ sơ đánh giá binary/ICS theo review dưới đây. Tôi đã giao review lại #93; chỉ làm lượt này sau khi phiên #93 bàn giao và dừng, không chạy hai phiên trong cùng working copy. Không stage hoặc ghi đè hồ sơ #93. Nếu HEAD hay file đã thay đổi, kiểm lại và giữ nguyên thay đổi của lượt khác.

Đọc `../CODEX.md`, quy tắc bắt buộc từ 11/12, `AGENTS.md`, `CLAUDE.md`, brief đánh giá `2026-12-12T16-33-hang-assess-non-json-contract-gate-options.md` tại `0f6b0906cd776462591ec84d61ff17a0ffc70769`, report `checks/pa4-non-json-gate-options-20261212.md`, evidence cùng tên và AI-LOG Claude `2026-12-12T16-00-hang-assess-non-json-contract-gate-options.md`.

## Ba điểm cần sửa

1. **Giới hạn classifier về report thiếu.** Codex đọc `raw/base/strict.json.txt` có 6 ví dụ, gọi `classify` được PASS. Khi sao chép report rồi chỉ giữ `examples.filter(e => !e.ok)` (còn 2 ví dụ), giữ các field khác và exit 1, classifier vẫn PASS. Đây là kiểm tra Codex chạy, không phải kết quả bạn đã chạy. Bạn tái hiện, lưu script và input/output trong một thư mục bổ sung, giữ nguyên raw/evidence cũ. Report cần nói rõ PoC chưa xác minh độc lập tập ví dụ phải có và coverage của report; không được mô tả như đã bảo đảm report thiếu luôn FAIL. Không cần sửa classifier thành gate production trong lượt này. Nêu yêu cầu kiểm đủ tập ví dụ trước khi cân nhắc phương án 3.
2. **Đánh giá rủi ro PA#4 quá chắc.** Đổi câu "None from the gate" và các câu tương đương thành nhận định có điều kiện: giữ checker gốc giảm thay đổi công cụ nhưng không bảo đảm cách chấm/điểm; máy chấm dùng mode nào vẫn chưa biết. Phương án 1 giữ mã gate nhưng thay chính sách merge bằng ngoại lệ, không phải không thay đổi cơ chế kiểm soát. Không tự dự đoán mức điểm. Giữ khuyến nghị PA1 nếu sau đính chính bạn vẫn thấy phù hợp; nêu rõ chưa được nhóm duyệt.
3. **Thống kê giá trị JSON.** Checker `compare` dùng `namesOnly || i >= exp.length`: chỉ các phần tử phản hồi vượt số phần tử mẫu mới chỉ so tên trường, không phải mọi phần tử sau phần tử đầu. Sửa giải thích sai ở report/README. Con số 1.392 là kết quả đếm literal leaf tĩnh, không phải số assertion độc lập hoặc số lỗi mất quyền chặn đã chứng minh. Nếu giữ nhãn "upper bound", phải giải thích có căn cứ; nếu chưa chứng minh thì chỉ gọi là thống kê gần đúng. Không cần lập bản đồ toàn bộ test hay chạy server suite để sửa cách diễn đạt.

## Phạm vi và bàn giao

Chỉ sửa report/README của đánh giá này và thêm evidence bổ sung cho điểm 1. Thêm mục Correction có ngày, ghi câu sai, ai phát hiện, kiểm nào chứng minh và nội dung thay thế. Không xóa kết quả cũ. AI-LOG hiện có giữ nguyên, bạn tự thêm dòng Update đúng sự việc, Request của đính chính trỏ brief này và commit chứa nó; không viết AI-LOG cho Codex.

Chưa cho phép thay checker, runner, workflow, contract, API, tests sản phẩm, AGENTS, allowlist production hoặc cấu hình GitHub; chưa áp dụng ngoại lệ merge. Không đăng GitHub/gửi đồng đội hay giảng viên, không Approve/merge/push/stage/commit. Không chạy agent khác.

Không dừng hoặc dùng phiên kiểm tay của tôi: mock 3001, preview 4173. Probe phân loại report không cần DB, Docker hay browser. Giữ nguyên `client/dist/`, 360 PNG local và evidence cũ, kiểm hash đầu/cuối. Không gọi gateway/SMTP thật hoặc in secret.

Chạy kiểm probe bổ sung và syntax/whitespace phù hợp, `npm run check`; phân biệt kiểm tự chạy với đọc kết quả Codex/CI. Không nhận Markdown bị ignore là đã format-check. Bàn giao report/evidence/AI-LOG và nhóm commit/message tiếng Anh để tôi review. Đây chỉ là đính chính hồ sơ, chưa phải quyết định của nhóm về binary.
