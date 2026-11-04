# PA#2 — SELF_ASSESSMENT_REPORT

**Team:** 23120192 — Nguyễn Nhật Vy; 23120193 — Trần Kim Yến; 23120201 — Nguyễn Thị Trúc Hằng.

**Ngày:** 04/11/2026. **Tổng điểm tự đánh giá đề xuất sau rà soát: 98/100.** Assistant đề xuất từ minh chứng; nhóm cần đọc và chịu trách nhiệm khi nộp. Đây không phải điểm giảng viên hoặc cam kết sẽ đạt điểm này.

Không có template Classroom trong đầu vào. Báo cáo theo các trường rubric yêu cầu; không khẳng định là bản sao template chính thức.

| # | Rubric criterion | Maximum | Claimed | Evidence and reason |
| --- | --- | ---: | ---: | --- |
| 1 | Three linked screens that trace back to PA#1 | 20 | 20 | [index.html](index.html), [scheduling.html](scheduling.html), [appointment.html](appointment.html); [docs/pa1](docs/pa1/); [PROTOTYPE.md §3–4](PROTOTYPE.md) ánh xạ và giải thích thay đổi. [interaction-results.json](checks/interaction-results.json) bấm thực tế mọi link ở Chrome/Edge, ba độ rộng; `keyboard` xác nhận đi đủ luồng bằng Tab/Enter. Baseline giữ đúng byte ảnh nhóm cung cấp; không phát hiện sai luồng/đích rỗng. |
| 2 | Responsive at 360, 768 and 1280 px | 25 | 25 | [9 screenshots](screenshots/README.md), [browser-results.json](checks/browser-results.json): viewport khớp, scroll ngang false, pastRightEdge `[]`, vùng bấm ≥44 px, chữ ≥16 px, cả details mở đều đạt. Tên gói dài wrap; bố cục một/hai/ba cột; không overflow masking. |
| 3 | Semantic, valid HTML | 20 | 19 | [validator-index.txt](checks/validator-index.txt), [validator-scheduling.txt](checks/validator-scheduling.txt), [validator-appointment.txt](checks/validator-appointment.txt), PNG/JSON: official Nu local File upload **0 errors, 0 warnings**, hash đúng HTML cuối. [Accessibility trees](checks/README.md) và browser report xác nhận landmarks, một h1, không nhảy cấp, label focus, alt; kiểm tra bàn phím trong [interaction-results.json](checks/interaction-results.json). Giữ lại 1 điểm dự phòng vì endpoint W3C public vẫn bị 403: [lần thử lại](checks/w3c-followup-attempt.json). Không coi việc chưa có sinh viên tự mở Accessibility pane là lỗi semantic của trang. |
| 4 | Design you can check | 10 | 10 | [styles.css](styles.css): spacing scale, plain CSS, không `!important`, body ≥16 px, CTA chính/màn. [contrast-results.json](checks/contrast-results.json): mọi cặp chữ ≥4.5:1; cận dưới hero gold 4.57:1, trắng trên nút 6.39:1. |
| 5 | The brief and the rules file | 10 | 10 | [brief.md](brief.md) giữ prompt và follow-up thật theo thứ tự; rubric/PA#1 được giao rõ. [AGENTS.md](AGENTS.md) có stack, spacing, breakpoint, semantic, relative links, never list, checks; người dùng cũng gửi nguyên bộ rules trong hội thoại. `1f63f01` có rules trước HTML. CSS do assistant đề xuất và người dùng giao quyền chọn; rubric không cấm cách làm này, không đổi lịch sử thành yêu cầu gốc. |
| 6 | AI-LOG.md | 10 | 9 | [AI-LOG.md](AI-LOG.md) có tool/request/Changed/Rejected/check từng tác vụ; [before tablet](checks/before-index-768.png), [before font](checks/before-scheduling-1280.png), commit `b2a6e46`; thêm lỗi thật focus/disabled hover trong [interaction-before.json](checks/interaction-before.json) và sửa `b010cb7` sau yêu cầu kiểm tra kỹ của người dùng. Nhật ký ghi rõ assistant tự phát hiện/đo, không giả sinh viên bắt lỗi. Chưa có vòng sinh viên tự chỉ ra một lỗi cụ thể rồi yêu cầu sửa, nên chọn 9 thay vì 10. |
| 7 | Commit history | 5 | 5 | `.git` giữ trong ZIP. `1f63f01` rules → `6c2a39a` màn 1 → `fc48feb` màn 2 → `6326cc5` màn 3 → `b2a6e46` responsive/font fixes; commit tiếp theo lưu minh chứng/tài liệu. Giữ Git identity sẵn có, không chia tác giả giả cho ba thành viên. |
| | **Total** | **100** | **98** | **23120192-23120193-23120201_98.zip** |

## Why the earlier draft said 94

94 là ước lượng thận trọng ban đầu, không phải sáu lỗi trình duyệt. Rà soát lại rubric: tiêu chí 1 tăng 19→20 vì đối chiếu đủ màn/luồng, không đặt thêm yêu cầu assistant phải truy cập Classroom; tiêu chí 3 tăng 18→19 vì không còn lỗi semantic quan sát được, chỉ thiếu public endpoint; tiêu chí 5 tăng 9→10 vì brief/rules đầy đủ và lựa chọn stack đã được người dùng giao; tiêu chí 6 tăng 8→9 với nhật ký lỗi/sửa và kiểm tra cụ thể hơn. Không thay đổi điểm tối đa hoặc nhận điểm cho chức năng chưa triển khai.

Hai lỗi nhỏ phát hiện ở lượt kiểm tra sâu đã sửa: viền focus trên hero tăng tương phản từ 1.27:1 lên 4.57:1 theo cùng cận đo; nút thanh toán disabled không đổi sang màu hoạt động khi hover. Minh chứng trước/sau và commit có thật, không phải lý do dựng lên để nâng điểm.

## What we did not manage

- W3C public upload bị Cloudflare HTTP 403. Thay thế bằng official Nu mới nhất tại thời điểm kiểm tra, local File upload. Nhóm cần bổ sung public check nếu truy cập được.
- Chưa có minh chứng sinh viên tự thao tác Accessibility/Console/keyboard hoặc bạn học thử bài. Kết quả hiện tại là assistant đo và xem ảnh.
- Chưa đối chiếu template Course documents hay phiên bản ảnh từng nộp PA#1; giữ baseline được cung cấp và ghi nguồn.
- Chức năng động trong `PROTOTYPE.md §5` chưa làm; PA#2 là static HTML/CSS. Chưa nộp Classroom, gửi email hay push remote.

Nếu nhóm kiểm tra ra kết quả khác, điều chỉnh điểm và chạy lại script đóng gói để tên ZIP khớp bảng. Không nhận 100 khi còn các giới hạn trên.
