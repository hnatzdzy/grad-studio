### 2026-12-07 01:22 — Yến — F4 review fixes

Tool: OpenAI Codex (GPT-6).

FX vòng 1, luồng B `yen/f4-conversations-admin` (worktree `D:\Temp\gs-yen-f4`, DB `gradstudio_yen_f4_test`, cổng 3102). Ràng buộc chung của lượt trước vẫn áp dụng nguyên văn. Review của Claude Code: `D:\Temp\gs-yen-review-out\vong-1\REVIEW.md`, mục "Luồng B" (B-1 → B-9). Đọc cả mục đó trước khi làm.

Thứ tự commit của lượt này:
1. Brief của lượt.
2. Chép nguyên văn hai file log review, không sửa chữ nào, rồi commit riêng: `D:\Temp\gs-yen-review-out\vong-1\B\brief-2026-12-07T01-15-yen-review-f4-conversation-tests.md` → `docs/brief/entries/pa4/2026-12-07T01-15-yen-review-f4-conversation-tests.md`; `D:\Temp\gs-yen-review-out\vong-1\B\ai-log-2026-12-07T01-15-yen-review-f4-conversation-tests.md` → `docs/ai-log/entries/pa4/2026-12-07T01-15-yen-review-f4-conversation-tests.md`.
3. Commit contract riêng cho `docs/api/conversations-admin.md` (B-8), có dòng `## Changes` ghi lý do (máy chấm seed lại trước mỗi file contract):
   - phần tử đầu của ví dụ danh sách là `conv-customer2-question` (`Đang tư vấn`, `currentProposal: null`, `bookingCode: null`);
   - sửa câu "The first seeded ID is `conv-first-reply`";
   - viết lại đoạn "Access, errors and example order" theo seed PA#4 (`conv-linh-1024` đã nối GS-1024; mỗi file chạy trên seed mới, không dựa vào ví dụ của `bookings-admin.md`).
4. Sửa `server/test/conversations-admin.test.js` (vẫn chưa commit cho tới bước này):
   - B-1: bỏ hai test S4 gọi `/api/conversations…` của Hằng (`S4 customer2 sees only their own summaries…` và `S4 customer2 cannot read Linh through customer detail, messages or proposal answers`). Giữ `S4 customer2 cannot read Linh through the admin list, detail or either write response`.
   - B-2: ca body `undefined` và `[]` trong `F4 rejects malformed JSON and non-object bodies on both writes` chỉ kiểm `400` + `VALIDATION_FAILED`. Giữ ca JSON hỏng như hiện tại.
   - B-3: `F4 rejects bodies on both GET endpoints` chỉ kiểm `400` + `VALIDATION_FAILED`, không kiểm `fields.body`.
   - B-4: trong `F4 validates the conversation ID…` chỉ giữ `'a'.repeat(101)`; bỏ `'%20'` và `'%ZZ'`.
   - B-5: bỏ test `F4 refuses incomplete catalogue snapshots and accepts known selected makeup on legacy data`.
   - B-6: bỏ giá trị `packageId: '  '`; ca đảo thứ tự mốc chỉ kiểm `400` + `VALIDATION_FAILED`.
   - B-7: `F4 lists every seeded summary in ascending ID order` so với danh sách 10 ID ghi cứng (thứ tự ở B-7 của review), không dùng `ORDER BY id`.
   Không thêm kỳ vọng nào contract không nói. Chạy `npm test` cả bộ: test mới đỏ chỉ vì route chưa có, test cũ xanh. Ghi thời gian file và cả bộ. `npm run check` ở gốc, rồi commit file test.
5. AI-LOG của lượt. Rejected ghi những gì review bác (B-1 → B-6) và lý do. Went wrong ghi các kỳ vọng sai, ai bắt được (review của Claude Code), đã sửa thế nào. Thêm dòng `- **Update (2026-12-07):** …` vào entry `2026-12-07T00-47-yen-f4-conversation-tests.md`, nói test nào đã bỏ hoặc nới trước khi commit.

Không đụng hàm chung, helper, seed, hay contract của Hằng. Lỗi 500 với `%ZZ` (V-1) là của Vy: không sửa. Chưa push. Cuối lượt gửi: SHA từng commit, bảng tự kiểm, tên test, kết quả đỏ thật, thời gian.
