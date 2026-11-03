# PA#2 — SELF_ASSESSMENT_REPORT

**Team:** 23120192 — Nguyễn Nhật Vy; 23120193 — Trần Kim Yến; 23120201 — Nguyễn Thị Trúc Hằng.

**Ngày:** 04/11/2026. **Tổng điểm tự đánh giá đề xuất: 94/100.** Assistant đề xuất từ minh chứng; nhóm cần đọc và chịu trách nhiệm khi nộp. Đây không phải điểm giảng viên.

Không có template Classroom trong đầu vào. Báo cáo theo các trường rubric yêu cầu; không khẳng định là bản sao template chính thức.

| # | Rubric criterion | Maximum | Claimed | Evidence and reason |
| --- | --- | ---: | ---: | --- |
| 1 | Three linked screens that trace back to PA#1 | 20 | 19 | [index.html](index.html), [scheduling.html](scheduling.html), [appointment.html](appointment.html); [docs/pa1](docs/pa1/); [PROTOTYPE.md §3–4](PROTOTYPE.md) ánh xạ và liệt kê thay đổi. `flow` trong [browser-results.json](checks/browser-results.json) xác nhận anchor/form từ file ở ba độ rộng. Baseline là bản sửa được cung cấp, chưa đối chiếu bản từng nộp Classroom. |
| 2 | Responsive at 360, 768 and 1280 px | 25 | 25 | [9 screenshots](screenshots/README.md), [browser-results.json](checks/browser-results.json): viewport khớp, scroll ngang false, pastRightEdge `[]`, vùng bấm ≥44 px, chữ ≥16 px, cả details mở đều đạt. Tên gói dài wrap; bố cục một/hai/ba cột; không overflow masking. |
| 3 | Semantic, valid HTML | 20 | 18 | [validator-index.txt](checks/validator-index.txt), [validator-scheduling.txt](checks/validator-scheduling.txt), [validator-appointment.txt](checks/validator-appointment.txt), PNG/JSON kèm theo: official Nu local File upload **0 errors, 0 warnings**. [Accessibility trees](checks/README.md), browser report có landmarks, một h1, không nhảy heading, label focus, alt. Trừ dự phòng vì W3C public bị 403 và chưa xác nhận sinh viên tự xem Accessibility pane. |
| 4 | Design you can check | 10 | 10 | [styles.css](styles.css): spacing scale, plain CSS, không `!important`, body ≥16 px, CTA chính/màn. [contrast-results.json](checks/contrast-results.json): mọi cặp chữ ≥4.5:1; cận dưới hero gold 4.57:1, trắng trên nút 6.39:1. |
| 5 | The brief and the rules file | 10 | 9 | [brief.md](brief.md) giữ prompt/follow-up thật; [AGENTS.md](AGENTS.md) có stack, spacing, breakpoint, semantic, relative links, never list, checks. `1f63f01` có rules trước HTML. Chi tiết CSS do assistant đề xuất, người dùng giao quyền chọn; không giả thành yêu cầu gốc. |
| 6 | AI-LOG.md | 10 | 8 | [AI-LOG.md](AI-LOG.md): tool/request/Changed/Rejected/check từng tác vụ; [before tablet](checks/before-index-768.png), [before font](checks/before-scheduling-1280.png) và commit `b2a6e46` có sửa cụ thể. Ghi thật lỗi test/W3C bị chặn. Đây là assistant tự review; chưa có vòng sinh viên kiểm tra rồi yêu cầu sửa, nên không nhận tối đa. |
| 7 | Commit history | 5 | 5 | `.git` giữ trong ZIP. `1f63f01` rules → `6c2a39a` màn 1 → `fc48feb` màn 2 → `6326cc5` màn 3 → `b2a6e46` responsive/font fixes; commit tiếp theo lưu minh chứng/tài liệu. Giữ Git identity sẵn có, không chia tác giả giả cho ba thành viên. |
| | **Total** | **100** | **94** | **23120192-23120193-23120201_94.zip** |

## What we did not manage

- W3C public upload bị Cloudflare HTTP 403. Thay thế bằng official Nu mới nhất tại thời điểm kiểm tra, local File upload. Nhóm cần bổ sung public check nếu truy cập được.
- Chưa có minh chứng sinh viên tự thao tác Accessibility/Console/keyboard hoặc bạn học thử bài. Kết quả hiện tại là assistant đo và xem ảnh.
- Chưa đối chiếu template Course documents hay phiên bản ảnh từng nộp PA#1; giữ baseline được cung cấp và ghi nguồn.
- Chức năng động trong `PROTOTYPE.md §5` chưa làm; PA#2 là static HTML/CSS. Chưa nộp Classroom, gửi email hay push remote.

Nếu nhóm kiểm tra ra kết quả khác, điều chỉnh điểm và chạy lại script đóng gói để tên ZIP khớp bảng. Không nhận 100 khi còn các giới hạn trên.
