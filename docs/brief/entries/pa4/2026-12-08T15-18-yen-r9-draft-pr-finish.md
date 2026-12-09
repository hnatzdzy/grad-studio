### 2026-12-08 15:18 — Yến — R9 draft PR finish

Tool: Claude Code, Claude Opus 5.5.

Mình là Yến. Bạn tiếp nhận luồng R9 từ Codex (Codex hết quota) để mở PR draft. Nhánh `yen/r9-reminder-mail`, worktree `D:\Temp\gs-yen-r9` (chỉ làm trong thư mục này, không đụng worktree khác), database test `gradstudio_yen_r9_test`, database chạy thử `gradstudio_yen_r9`, cổng 3103. HEAD local hiện là `5cf55db`, chưa push. Đọc trước `AGENTS.md`, mục "Ràng buộc chung cho Codex" trong `D:\HK7\WAD\PA - GradStudio\gradstudio-team\KE-HOACH-CA-NHAN-YEN-PA4.md` (áp dụng cho bạn như cho Codex), và entry AI-LOG gần nhất `docs/ai-log/entries/pa4/2026-12-08T15-00-yen-r9-draft-pr.md`: lượt trước của Codex dừng vì nhánh thiếu cặp file review vòng 2 của Claude Code.

Việc:
1. Ghi brief của lượt này trước: `docs/brief/entries/pa4/<giờ hiện tại YYYY-MM-DDTHH-MM>-yen-r9-draft-pr-finish.md`, heading `### YYYY-MM-DD HH:MM — Yến — <việc>`, dòng `Tool: Claude Code, <model đang chạy>`, chép nguyên văn prompt này. Commit.
2. Chép nguyên văn, không sửa chữ nào, commit riêng, rồi kiểm khớp từng byte với bản gốc:
   - `D:\Temp\gs-yen-review-out\vong-2\C\brief-2026-12-08T14-41-yen-review-r9-reminder-mail-test-fixes.md` → `docs/brief/entries/pa4/2026-12-08T14-41-yen-review-r9-reminder-mail-test-fixes.md`
   - `D:\Temp\gs-yen-review-out\vong-2\C\ai-log-2026-12-08T14-41-yen-review-r9-reminder-mail-test-fixes.md` → `docs/ai-log/entries/pa4/2026-12-08T14-41-yen-review-r9-reminder-mail-test-fixes.md`
3. Fetch `origin/main`; nếu `main` đã đi tiếp sau `7b9564a` thì merge vào nhánh bằng merge commit (không rebase, không amend), có xung đột thì dừng và báo mình.
4. Trên HEAD cuối, chạy và lập bảng (lệnh, kết quả thật, đạt hay không):
   - `npm run check` ở gốc;
   - trong `server/`: `npm ci --ignore-scripts`, rồi `npm test` với `DATABASE_URL` trỏ `gradstudio_yen_r9_test`: mọi test cũ xanh, đúng 8 test R9 đỏ và chỉ vì `Missing script: "reminders"`; không `.skip`, `.only`, `todo`;
   - `npm run seed` hai lần trên `gradstudio_yen_r9` cho cùng kết quả;
   - `server/test/R9-reminder-mail.test.js` giống hệt bản ở commit `4b12534` (không commit nào sửa test); luồng này không đổi contract;
   - nhánh có brief và AI-LOG của mọi lượt, kể cả cặp review vòng 1 và vòng 2 của Claude Code.
   Một mục chưa đạt thì dừng, không push, báo mình.
5. Viết AI-LOG của lượt cùng giờ với brief, theo đúng mẫu các entry trong `docs/ai-log/entries/pa4/` (tiếng Anh; Who / Tool ghi Claude Code và model; Request trỏ tới brief; Changed; Rejected; Went wrong; Checks ghi đúng những gì đã chạy). Commit.
6. Push thường lên origin. Mở PR **draft** vào `main`, reviewer Vy (NhatVy177). Không ghi mã Jira ở tiêu đề hay mô tả. Mô tả tiếng Anh gồm: luật R9 (e-mail nhắc lịch qua `npm run reminders`); test viết trước ở commit `4b12534`; máy SMTP giả trong test chạy offline, không cần Mailpit; test đang đỏ vì chưa có lệnh `reminders`, CI đỏ ở Server tests là có chủ đích cho tới khi code được push vào PR này; hai vòng review test bằng Claude Code và commit sửa; cách chạy thử (database test, `npm test`, file test); việc tiếp theo trong PR: thêm gói mail (xin duyệt ngay trong PR) và lệnh gửi nhắc. Không thêm dòng đồng tác giả hay chữ ký công cụ AI vào commit hay PR.
7. Không đánh dấu Ready for review. Không sửa contract, mock, CI hay test để CI xanh. Chờ CI chạy xong, đọc log, rồi gửi mình: link PR, SHA, bảng ở bước 4, và từng bước CI xanh hay đỏ kèm lý do thật.
