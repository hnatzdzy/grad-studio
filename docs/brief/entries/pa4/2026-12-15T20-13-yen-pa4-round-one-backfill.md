### 2026-12-15 20:13 — Yến — PA4 booking checks and documentation (added after 11ab5307)

Tool: OpenAI Codex (gpt-6.3-astra).

Retrospective entry recorded after commit `11ab5307`. The heading gives the time of recording. The original request follows verbatim.

> Tôi là Yến. Làm trọn Y2, Y3 và Y1 theo PR #99 của GradStudio và hướng dẫn mới của Vy trên #100. Không ghi prompt hay nội dung phiên này vào brief, AI-LOG hoặc các file entry, không chạy logs:build. Fetch origin, kiểm tra GitHub và worktree. Đọc AGENTS.md, rubric PA#4, docs/team/SUA-PA4-DOT-1.md từ #99 nếu chưa vào main và checks/pa4-self-assessment-draft-20261211.md. Tạo yen/pa4-fix-round-1 từ origin/vy/pa4-fixes trong worktree riêng. Nếu nhánh Yến đã có, dùng lại và tích hợp khung từ vy/pa4-fixes, giữ thay đổi đang làm. Đọc khung ngay trên nhánh của Vy, không chờ #100 merge.

> **Y2 · Kiểm test viết trước.** Checkout tạm từng SHA thêm test ở detached HEAD. Dùng Node 22, PostgreSQL test riêng và cấu hình của đúng phiên bản. Trong server/ chạy npm ci --ignore-scripts rồi chạy node --env-file-if-exists=.env --test với file tương ứng.
>
> - R7 tại 5ddacdc9 chạy test/R7-change-cancel.test.js. Đối chiếu commit triển khai dfe85f34.
> - R9 tại 4b125347 chạy test/R9-reminder-mail.test.js. Đối chiếu commit triển khai 530fed30.
>
> Kiểm thứ tự commit, diff test và chạy lại trên bản đã có code. Với mỗi luật, trả SHA, lệnh, số đạt/trượt, tên và nguyên nhân của ít nhất một test bắt đầu bằng R7 hoặc R9 bị đỏ tại commit đầu nếu có. Lỗi môi trường không chứng minh test viết trước. Nếu xanh ngay hoặc chưa xác minh được thì nói rõ. Không sửa test, seed, contract hay lịch sử. Soạn kết luận riêng cho tiêu chí 7 (Tests) và 10 (Commit history).
>
> **Y3 · Trả ngay một tin nhắn để tôi gửi Vy.** Gồm kết luận Y2 và đúng 7 dòng bằng chứng cho F4 hội thoại Admin, F5 màn kiểm lịch, F6 tạo booking phía Admin, F10 quản lý booking, R2, R7, R9. Mỗi dòng nêu hành vi và link GitHub theo SHA tới file, test có tên cụ thể hoặc commit. Tra ConversationsPage.jsx, Planner.jsx, BookingDetailPage.jsx trong client/src/pages/admin/, các service và test liên quan. Phân biệt bằng chứng code với kết quả đã chạy. Kiểm lại các nhận định cũ trong bản nháp SAR ngày 11/12. Để Vy gộp SELF_ASSESSMENT_REPORT.md.
>
> **Y1 · Hoàn thiện BACKEND.md.** Sau khi trả Y2 và Y3, làm luôn Y1 theo #100. Trong mục 5 Rules and checks, điền tất cả ô Y1 ở ba hàng R2, R7, R9 với file thực thi và tên test thật. Viết các cặp request/response HTTP như contract tại ba mục con tương ứng. Điền mục 8 › Reminders. Tra phần History để tận dụng ví dụ cũ, giữ nguyên nội dung của Vy và Hằng. Trước từng bài kiểm, dừng Express, seed mới rồi khởi động lại. Tạo trạng thái còn thiếu qua API. Chạy lại đúng từng request đã viết, đối chiếu mã HTTP, nội dung và dữ liệu sau thao tác.
>
> - **R2** · Chưa đồng ý thì tạo booking trả 409. Sau khi khách đồng ý, booking liên kết đúng hội thoại và ở trạng thái Chờ cọc 30%.
> - **R7** · Đổi giờ trùng phải nêu lý do và giữ lịch cũ. Thử đổi sang giờ trống rồi xác minh hủy giải phóng cả nhân sự lẫn phòng.
> - **R9** · Đối chiếu nhắc trong tài khoản với thư nhận ở Mailpit. Kiểm người nhận, mã booking, giờ, địa điểm và mốc sớm nhất. Chạy lại không gửi trùng, hủy không gửi, đổi giờ nhắc theo lịch mới. Chạy lại cả hai ca Admin HTTP trong R9-reminder-mail.test.js. Ghi cách chạy npm run reminders từ server/, APP_NOW, SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, MAIL_FROM và cách xem thư. Đặt hướng dẫn ở mục 8 › Reminders và dẫn tới đó từ R9.
>
> Chạy npm test trong server/ và npm run check ở gốc. Báo rõ lỗi, bước chưa kiểm và phần cần Vy ghi vào Not done. Kiểm diff chỉ gồm phần Yến trong BACKEND.md. Khi kiểm tra đạt, commit và push nhánh. Mở hoặc cập nhật duy nhất một PR từ nhánh Yến vào vy/pa4-fixes theo #100. Kiểm lại base và diff trước khi nhờ Vy review. Trả tôi link PR, SHA, kết quả từng luật và bản tin SAR cập nhật nếu có thêm bằng chứng. Không tự merge.
