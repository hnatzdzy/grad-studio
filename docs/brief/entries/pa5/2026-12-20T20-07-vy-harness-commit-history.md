### 2026-12-20 20:07 — Vy — SAR row 6 claimed at 5 with the reasons, and a count of harness changes committed with code

- **Tool:** Claude Code, Claude Opus 5.5.
- **Request:**

> Nhánh vy/pa5, worktree D:\Nam4\Web\Project\grad-studio\vy-pa5. Nhóm chọn nhận 5/5 cho hàng 6 (Commit history of the harness) của SAR PA#5, kèm lý do, giống cách làm với hàng 10 của PA#4. Không viết lại lịch sử: rubric ghi "A history split or rebuilt after the work was finished does not count".
>
> Việc cần làm:
>
> 1. Thêm script vào checks/pa5-harness-20261220/ đếm các commit harness (AGENTS.md, CLAUDE.md, AI-LOG.md, docs/ai-log/, HARNESS.md, .github/workflows/, eslint.config.js, .prettier\*) đi chung với file code (client/, mock/, server/src|db|test, docs/api, html/js/css ở gốc). Kết quả chia theo PA#2 / PA#3 / PA#4–5 và theo người, kèm danh sách commit. Ghi output ra file .txt.
> 2. checks/pa5-harness-20261220/SAR-draft.md, hàng 6 = 5, phần bằng chứng ghi:
>    - Rubric PA#2 (docs/requires/PA2-rubric-responsive-prototype.md, hàng commit) chỉ đòi rules file trước, một commit mỗi trang và một commit cho responsive; không đòi tách AI-LOG. "One commit per part" có từ tài liệu milestones ngày 19/11; nhóm đặt luật brief → work → AI-LOG từ 23/11 (dẫn commit của AGENTS.md).
>    - Số liệu thật từ script: PA#2 bao nhiêu commit gộp trên tổng; từ PA#3 bao nhiêu trên tổng, ai, ngày nào (liệt kê đủ).
>    - Những ý của dòng 5 vẫn đạt: message nói cái gì đổi và vì sao, mỗi thay đổi làm trong milestone của nó, không dồn vào tối cuối, tác giả là ba thành viên.
>    - Dòng Risk: người chấm đếm các commit gộp thì có thể cho 4; lệch 1 điểm, nằm trong ±10 của honesty adjustment.
>    - Cập nhật tổng và tên zip cho khớp.
> 3. HARNESS.md: nếu §4 hoặc §7 cần nhắc bài học này (AI-LOG từng đi chung commit tính năng ở PA#2, nhóm đổi luật từ 23/11) thì thêm một câu có dẫn commit; không thì thôi.
>
> Ràng buộc: không sửa code, test, contract, seed hay cấu hình gate; không viết lại lịch sử, không tách hay amend commit cũ; không sửa entry cũ của brief/AI-LOG, chỉ thêm dòng Update. Số liệu trong SAR phải khớp đúng output của script; nếu đếm ra khác những gì mình nói ở trên thì ghi số thật và báo mình.
>
> Thứ tự commit: brief trước; script và kết quả; SAR nháp (và HARNESS nếu có); AI-LOG cuối. npm run check đạt trước mỗi commit. Chỉ làm ở local, không push.
>
> Xong khi: SAR nháp hàng 6 = 5 với đủ số liệu, lý do và dòng Risk; tổng và tên zip khớp; mọi commit được nêu đều có trên GitHub.
