### 2026-12-08 22:58 — Yến — R9 SMTP error message

Tool: OpenAI Codex (gpt-6.1-sol).

FX vòng 4, WG-44, luồng C `yen/r9-reminder-mail` (đầu nhánh `cfa37c6`). Review: `D:\Temp\gs-yen-review-out\vong-4\REVIEW.md` mục C-14.
1. Brief của lượt: `docs/brief/entries/pa4/<giờ>-yen-r9-smtp-error-message.md`, chép nguyên văn prompt này, commit riêng.
2. Commit nguyên văn hai file log review vòng 4 vào cùng một commit:
   - `D:\Temp\gs-yen-review-out\vong-4\C\brief-2026-12-08T22-41-yen-review-r9-smtp-fixes.md` → `docs/brief/entries/pa4/2026-12-08T22-41-yen-review-r9-smtp-fixes.md`
   - `D:\Temp\gs-yen-review-out\vong-4\C\ai-log-2026-12-08T22-41-yen-review-r9-smtp-fixes.md` → `docs/ai-log/entries/pa4/2026-12-08T22-41-yen-review-r9-smtp-fixes.md`
3. `server/src/services/reminder-mail.js`: trong dòng `console.error` của khối catch, thay `error.message` bằng `error.message || error.errors?.map((e) => e.message).join('; ')`. Không đổi gì khác. Kiểm bằng cách tạo một nhắc đến hạn trên database demo, chạy với `SMTP_HOST=localhost SMTP_PORT=1`: dòng lỗi phải có `ECONNREFUSED`. Chạy `npm run check` ở thư mục gốc và `npm test` ở `server/`, rồi commit riêng.
4. AI-LOG của lượt: `docs/ai-log/entries/pa4/<giờ>-yen-r9-smtp-error-message.md`, tiếng Anh, có dòng lỗi thật trước và sau khi sửa, số test và thời gian.
Không sửa test, seed, contract hay file dùng chung. Chưa push. Gửi mình SHA mới.