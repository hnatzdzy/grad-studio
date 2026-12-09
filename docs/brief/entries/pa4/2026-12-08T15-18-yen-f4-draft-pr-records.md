### 2026-12-08 15:18 — Yến — F4 draft PR review records

Tool: Claude Code, Claude Opus 5.5

```text
Mình là Yến. Bạn tiếp nhận luồng F4 từ Codex (Codex hết quota). Nhánh `yen/f4-conversations-admin`, worktree `D:\Temp\gs-yen-f4` (chỉ làm trong thư mục này, không đụng worktree khác), database test `gradstudio_yen_f4_test`, database chạy thử `gradstudio_yen_f4`, cổng 3102. PR draft #78 đã mở, đầu nhánh `12f3712`. Đọc trước `AGENTS.md`, mục "Ràng buộc chung cho Codex" trong `D:\HK7\WAD\PA - GradStudio\gradstudio-team\KE-HOACH-CA-NHAN-YEN-PA4.md` (áp dụng cho bạn như cho Codex), và các entry AI-LOG gần nhất của luồng trong `docs/ai-log/entries/pa4/`. PR #78 thiếu cặp file review vòng 2 của Claude Code.

Việc:
1. Ghi brief của lượt này trước: `docs/brief/entries/pa4/<giờ hiện tại YYYY-MM-DDTHH-MM>-yen-f4-draft-pr-records.md`, heading `### YYYY-MM-DD HH:MM — Yến — <việc>`, dòng `Tool: Claude Code, <model đang chạy>`, chép nguyên văn prompt này. Commit.
2. Chép nguyên văn, không sửa chữ nào, commit riêng, rồi kiểm khớp từng byte với bản gốc:
   - `D:\Temp\gs-yen-review-out\vong-2\B\brief-2026-12-08T14-41-yen-review-f4-conversation-test-fixes.md` → `docs/brief/entries/pa4/2026-12-08T14-41-yen-review-f4-conversation-test-fixes.md`
   - `D:\Temp\gs-yen-review-out\vong-2\B\ai-log-2026-12-08T14-41-yen-review-f4-conversation-test-fixes.md` → `docs/ai-log/entries/pa4/2026-12-08T14-41-yen-review-f4-conversation-test-fixes.md`
3. Trên HEAD mới, chạy và lập bảng (lệnh, kết quả thật, đạt hay không):
   - `npm run check` ở gốc;
   - trong `server/`: `npm ci --ignore-scripts`, rồi `npm test` với `DATABASE_URL` trỏ `gradstudio_yen_f4_test`: mọi test cũ xanh, 37 test F4 đỏ và chỉ vì route chưa có (404, hoặc câu báo 404 chung); không `.skip`, `.only`, `todo`;
   - `server/test/conversations-admin.test.js` giống hệt bản ở commit `d9633a7`; contract chỉ đổi ở `8c00a08`;
   - nhánh có brief và AI-LOG của mọi lượt, kể cả cặp review vòng 1 và vòng 2 của Claude Code.
   Một mục chưa đạt thì dừng, không push, báo mình.
4. Viết AI-LOG của lượt cùng giờ với brief, theo đúng mẫu các entry trong `docs/ai-log/entries/pa4/` (tiếng Anh; Who / Tool ghi Claude Code và model; Request trỏ tới brief; Changed; Rejected; Went wrong ghi rằng lần mở PR trước thiếu cặp file review vòng 2; Checks ghi đúng những gì đã chạy). Commit.
5. Push thường lên nhánh của PR #78, giữ draft. Không sửa mô tả PR trừ khi nó ghi sai; nếu sửa, không ghi mã Jira, không thêm chữ ký công cụ AI.
6. Không sửa contract, mock, CI hay test để CI xanh. Hiện CI chỉ đỏ ở Server tests (test F4 chưa có route), Contract check đang xanh. Chờ CI chạy xong, đọc log, rồi gửi mình: SHA, bảng ở bước 3, và từng bước CI xanh hay đỏ kèm lý do thật.
```
