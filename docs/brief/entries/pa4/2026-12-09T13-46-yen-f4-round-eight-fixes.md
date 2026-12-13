### 2026-12-09 13:46 — Yến — F4 round-eight review fixes

Tool: OpenAI Codex (gpt-6.1-sol)

Claude Code đã review luồng B ở vòng 8. Đọc D:\Temp\gs-yen-review-out\vong-8\REVIEW-B.md, nhất là mục "Yêu cầu sửa cho Codex". Kiểm SHA review ghi trong đó (`0d6e730`) đúng với đầu nhánh hiện tại; khác thì nói mình biết trước.

Với từng phát hiện, tự chạy lại để thấy nó thật, rồi chọn: đồng ý thì sửa; không đồng ý thì không sửa, ghi lý do kèm bằng chứng (lệnh, kết quả, dòng contract hoặc đề). Ý nào đòi đổi seed, hàm dùng chung hay helper thì dừng và báo mình, không tự làm. Riêng sửa contract ở B-3 mình đã đồng ý: chỉ sửa đúng phạm vi ghi trong review, không đổi gì khác của contract.

Thứ tự commit:

1. Brief của lượt này.
2. Commit nguyên văn hai file log của review trong `D:\Temp\gs-yen-review-out\vong-8\B\` vào `docs/brief/entries/pa4/` và `docs/ai-log/entries/pa4/` (bỏ tiền tố `brief-` và `ai-log-` trong tên file).
3. B-3: sửa docs/api/conversations-admin.md, thêm dòng `## Changes`, commit riêng. Chạy lại `contract-check --only conversations-admin.md --strict-values` trên seed mới, vẫn chỉ đỏ vì thiếu `invalidationReason`/`invalidatedAt`.
4. B-2: test **chưa commit**, sửa trong server/test/conversations-admin-po36.test.js (được thêm ca cho ba hành vi vừa ghi ở B-3). Chạy lại: mọi test mới đỏ chỉ vì thiếu hai trường trên, 267 test cũ xanh. Rồi commit test, trước mọi code.
5. B-1: mock test mới trong `mock/test/` (commit thấy đỏ), rồi sửa mock Admin mock/conversations-admin.mjs (commit). Không sửa `currentProposal()` dùng chung với mock khách. `node checks/run-mock-contract.mjs` phải được 162/162; gốc `npm test` và `npm run check` phải xanh.

Ý nào cần sửa test đã commit thì dừng và báo mình.

Cuối lượt viết AI-LOG: Went wrong ghi từng ý review đã nhận ("caught by Claude Code review, vòng 8, ý <mã>") và đã sửa thế nào; Rejected ghi ý không nhận và lý do. AI-LOG `2026-12-09T13-26-yen-f4-po36-contract-tests.md` chưa ghi bước mock PA#3 (lỗi B-1 chỉ ra), nên thêm dòng Update vào entry đó. Chạy lại toàn bộ tự kiểm và gửi mình bảng: từng ý, đồng ý hay không, commit sửa, kết quả kiểm lại. Chưa push.
