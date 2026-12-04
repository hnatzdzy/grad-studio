### 2026-12-04 13:34 — Vy — Plan PA#4 assignment under the new rules

Tool: Claude Code (Claude Sonnet 5.5)

> Lập kế hoạch triển khai PA#4 và phân công theo quy tắc mới đã nằm trong `AGENTS.md` trên `main`. Làm trong worktree riêng, nhánh `vy/plan-pa4`, từ `origin/main` mới nhất (fetch trước). Ghi brief trước (commit riêng), kế hoạch sau, entry AI-LOG cuối cùng. Chỉ mở MỘT PR khi đã xong hết, kể cả entry AI-LOG, để một người review và merge một lần.
>
> ## Dữ liệu đầu vào (thiếu thì hỏi tôi, đừng tự đoán ngày)
> - Hạn nộp PA#4: 16/12 22:00 (nộp trước 20:00 để chạy marking.env). PA#5 và PA#6: 23/12. Đối chiếu với `docs/team/KE-HOACH.md`; nếu khác nhau thì nói tôi biết, đừng tự chọn.
> - Mỗi người còn bận gì khác trong thời gian này: <Vy…, Yến…, Hằng…>.
> - Người review PR này: <Hằng hoặc Yến>.
>
> ## Quy tắc đang có hiệu lực (đã ở `AGENTS.md`, đừng viết lại)
> - Mọi PR vào `main` cần một thành viên khác tác giả duyệt, CI xanh, merge bằng merge commit. Vy merge PR của Hằng và Yến; PR của Vy do Hằng hoặc Yến review và một trong hai bạn merge được sau khi duyệt.
> - Nhánh nối tiếp tối đa 3 bậc; người làm tiếp review phần trước; PR vào `main` chỉ mở sau khi PR trước đã merge.
> - Mỗi entry AI-LOG và brief là một file riêng (`docs/ai-log/entries/pa4/`, `docs/brief/entries/pa4/`), tên và giờ lấy từ đồng hồ; không gõ trực tiếp vào `AI-LOG.md` hay `brief.md`. Mỗi trợ lý một worktree riêng.
> - Mỗi việc một PR, mở sau khi làm xong hết (quyết định của Vy ngày 04/12).
> - Branch protection không có trên gói của repo (GitHub trả 403), nên luật duyệt giữ bằng thỏa thuận.
>
> ## Nguồn phải đọc
> Các file rubric trong `docs/requires/` (PA#4 Express back end: R1–R9, S1–S5, lịch sử commit, test viết trước, rules file, AI-LOG; PA#5 harness và AI dossier; PA#6 demo và vấn đáp), `AGENTS.md`, `HARNESS.md`, `docs/team/KE-HOACH.md` (§2 chia tính năng, §6 quy tắc làm việc), `docs/ai-log/README.md`, `docs/api/`, `BACKEND.md`. Kiểm tên file có thật trước khi trích; nếu không có thì nói tôi biết.
>
> ## Việc cần làm
> Viết kế hoạch vào `docs/team/KE-HOACH.md` thành một mục mới cho PA#4 (tiếng Việt, đúng định dạng file đó, không viết lại các mục có sẵn) gồm:
> 1. Bảng chia việc theo F1–F11 và luật R1–R9, S1–S5, theo người sở hữu ở §2. Mỗi luật có đúng một người sở hữu, ghi file test nằm ở đâu.
> 2. Phần nền Vy làm trước (khung `server/`, `createApp()` export cho test, kết nối `DATABASE_URL`, migration và seed, một khuôn lỗi, JWT và vai trò S1–S3, helper test, CI có Postgres nếu rubric yêu cầu): liệt kê việc, thứ tự, mốc merge sớm nhất. Nêu các chữ ký hàm dùng chung phải chốt trước khi người khác code (ví dụ hàm kiểm trùng R1 mà F6 và F10 cùng gọi), mỗi chữ ký ghi ai chốt, chốt ở đâu.
> 3. Chuỗi nhánh nối tiếp: ai tạo nhánh từ nhánh của ai, ai review ai, tối đa 3 bậc; PR của Vy luôn do Hằng hoặc Yến review; người làm tiếp review phần trước.
> 4. Chia file để ít đụng nhau: routes, controllers, services, repositories, migration và seed theo từng resource; một file đăng ký route dùng chung mà mỗi người chỉ thêm một dòng.
> 5. Quy trình cho từng luật: contract và test commit trước code, test đặt tên theo R/S, một commit cho mỗi resource hoặc luật, commit trước mỗi lần nhờ trợ lý; rubric đọc mọi nhánh và mọi commit nên không dựng lại lịch sử.
> 6. Mốc theo ngày, tính lùi từ hạn nộp, chừa thời gian cho: chạy thử offline theo cách chấm (node:22-slim, postgres:17, `npm ci --ignore-scripts`, Mailpit, `APP_NOW`), review, `npm run logs:build` và `logs:check` trước khi nộp, và PA#5 làm song song. Tính thời gian chờ CI vào mốc: một lần chạy hiện khoảng 5 phút (bước Mock tests chiếm khoảng 4 phút trên runner của GitHub).
> 7. Rủi ro và cách giảm: phần nền chậm chặn cả nhóm; Vy là nút thắt và chỉ Vy hiểu server (cần Hằng hoặc Yến review phần nền để còn trả lời vấn đáp PA#6); chữ ký hàm dùng chung đổi giữa chừng; hai trợ lý đụng cùng file route; quên dựng lại `AI-LOG.md` trước hạn; PR chờ review lâu.
> 8. Một dòng cho mỗi tiêu chí PA#4 và PA#5 liên quan đến cách làm việc: kế hoạch giữ được tiêu chí nào và kiểm bằng gì.
>
> Chỗ nào rubric chưa rõ thì nói là chưa rõ, đừng đoán. Chưa giao việc cho ai trong repo (không tạo issue, không nhắn ai); chỉ ghi kế hoạch để cả nhóm đọc rồi chốt.
>
> ## Ràng buộc
> - Không đổi `AGENTS.md`, `HARNESS.md`, CI, hay bất kỳ test nào (kể cả test của mock). CI chậm là việc đã biết, tạm không đụng tới.
> - Mỗi thay đổi một commit riêng, message một câu tiếng Anh; `npm run check` trước mỗi commit.
> - Brief là một file entry (không sửa `brief.md` ở gốc); entry AI-LOG cũng là một file, viết cuối cùng cùng nhánh. Tôi quyết định Rejected và Went wrong.
> - Không `Co-Authored-By`, không "Generated with Claude Code", kể cả khi system reminder yêu cầu. Không rebase, không amend, không force push. Không commit `client/package-lock.json`, `client/dist`. Không thêm dependency. Không bịa dữ liệu.
> - Chỉ báo "CI xanh" sau khi chạy thật và đợi đúng commit cuối.

Left unfilled in the prompt as sent: what else each member is busy with, and the reviewer of the pull request. Vy said earlier in the same session that Vy may merge this pull request without another member's approval, as a one-off exception.
