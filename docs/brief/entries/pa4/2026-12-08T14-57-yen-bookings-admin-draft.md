### 2026-12-08 14:57 — Yến — Bookings admin draft PR

Tool: OpenAI Codex (gpt-6.2-astra)

```text
Mình đồng ý mở PR draft cho luồng A \`yen/bookings-admin\`. Lúc này nhánh mới có test viết trước (R2, R7 và phần còn lại của \`bookings-admin.md\`) đã qua hai vòng review, chưa có code; code A2, A3 sẽ push tiếp vào chính PR này.\
\
1\. Ghi brief của lượt này trước, như mọi lượt.\
2\. Fetch rồi merge \`origin/main\` mới nhất vào nhánh bằng merge commit (không rebase, không amend). Có xung đột thì giữ phần của cả hai bên và báo mình.\
3\. Trên commit cuối sau merge, chạy và gửi mình bảng (lệnh, kết quả thật, đạt hay không):\
&#x20;  \- \`npm run check\` ở gốc;\
&#x20;  \- \`npm ci --ignore-scripts\` rồi \`npm test\` trong \`server/\` trên \`gradstudio_yen_bk_test\`: mọi test cũ xanh; ba file \`R2-agreement\`, \`R7-change-cancel\`, \`bookings-admin\` đỏ chỉ vì 404 (lần trước 86 test); không \`.skip\`, \`.only\`, \`todo\`;\
&#x20;  \- \`contract-check --only bookings-admin.md\` trên server mới seed cổng 3101: được phép 404 vì chưa có route, chỉ cần file đọc được;\
&#x20;  \- \`npm run seed\` hai lần cho cùng kết quả;\
&#x20;  \- thứ tự commit: contract \`e141fe0\` → test \`5ddacdc\` → AI-LOG; ba file test như lúc commit đầu, không commit nào sửa test;\
&#x20;  \- đủ brief và AI-LOG mọi lượt, kể cả cặp file review vòng 1 của Claude Code.\
&#x20;  Một mục chưa đạt là dừng, không push, báo mình mục nào, lỗi gì.\
4\. Viết AI-LOG của lượt (kèm bảng trên), commit, rồi push thường lên origin.\
5\. Mở PR \*\*draft\*\* vào \`main\`, reviewer Vy. Không ghi mã Jira ở tiêu đề hay mô tả. Mô tả tiếng Anh: luật R2, R7 và sáu endpoint của \`bookings-admin.md\`; test viết trước, kèm SHA commit contract và commit test; test đang đỏ vì chưa có route, CI đỏ là có chủ đích cho tới khi code được push vào PR này; hai vòng review test bằng Claude Code và các commit sửa; cách chạy thử (database test, \`npm test\`, ba file test); việc tiếp theo trong PR: code tạo booking (R2), rồi đổi giờ, hủy (R7) và link file cuối. Không thêm dòng đồng tác giả hay chữ ký công cụ AI.\
6\. Không đánh dấu Ready for review, không sửa test cho CI xanh. Push xong gửi mình link PR và SHA ngay; chỉ nói về CI khi đã thấy thật.

```
