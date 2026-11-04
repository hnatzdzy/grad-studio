# GradStudio

Website đặt lịch chụp ảnh — PA#2, phát triển từ PA#1 đã sửa theo feedback.

**Mở [index.html](index.html)**. Không cần mạng, JavaScript, server hoặc build.

Luồng: **[Dịch vụ](index.html) → [Studio xử lý lịch](scheduling.html) → [Lịch của Linh](appointment.html)**.

Nhóm: **23120192 — Nguyễn Nhật Vy; 23120193 — Trần Kim Yến; 23120201 — Nguyễn Thị Trúc Hằng.**

- [PROTOTYPE.md](PROTOTYPE.md): cách mở, ánh xạ ba màn, thay đổi, phần chưa nối và CSS.
- [AGENTS.md](AGENTS.md), [brief.md](brief.md), [AI-LOG.md](AI-LOG.md): quy tắc, yêu cầu thật, feedback và quá trình sửa.
- [screenshots/](screenshots/README.md): chín ảnh 360/768/1280 px, JS off.
- [checks/](checks/README.md): kết quả/cách tự kiểm tra.
- [SELF_ASSESSMENT_REPORT.md](SELF_ASSESSMENT_REPORT.md): bảy tiêu chí và minh chứng, đề xuất **98/100** sau rà soát lại rubric; có giải thích bản dự kiến 94 trước đó.

Chrome `file://`, JS off: **9/9** đạt. Lượt kiểm tra sâu Chrome và Edge, offline/JS off: **18/18**, bấm **186 link**, đi luồng bằng bàn phím ở **6/6** trường hợp; xem [interaction-results.json](checks/interaction-results.json). Official Nu local: **0 errors / 0 warnings** cả ba trang. W3C public bị 403, cần nhóm upload lại trước khi nộp. Dữ liệu mẫu, chưa gửi chat/lưu booking/thanh toán thật.

Đóng gói lại sau khi duyệt điểm: `python -X utf8 scripts/package_submission.py`. Script lấy tổng trong self-assessment, tạo ZIP ở thư mục cha có `.git`; không ghi đè ZIP đã tồn tại. Không dùng GitHub Download ZIP.

Hạn nộp: **Chủ nhật 08/11/2026, 22:00 giờ Việt Nam**, từ `<StudentID>@student.hcmus.edu.vn`. Chưa nộp Classroom.

## Tài liệu và hình ảnh PA#1 được giữ nguyên

- [PROPOSAL.md](PROPOSAL.md): mô tả sản phẩm và luồng nghiệp vụ.
- [prototype/LINK.md](prototype/LINK.md): link Figma gốc và đường dẫn trực tiếp từng màn.
- [prototype/](prototype/): ba ảnh chính — [Màn 1](prototype/01-customer-services-chat.png), [Màn 2](prototype/02-admin-scheduling.png), [Màn 3](prototype/03-customer-appointment.png).
- [reference/README.md](reference/README.md): giải thích hai ảnh bổ sung cho phần bị khuất ở Màn 2.
- [prototype/IMAGE_SOURCES.md](prototype/IMAGE_SOURCES.md): nguồn ảnh sử dụng trong Màn 1.

**Ảnh Màn 2 bị cắt, chưa hiển thị đầy đủ form. Vui lòng xem thêm hai ảnh trong [reference/](reference/README.md) và mở prototype để cuộn xem đầy đủ.**
