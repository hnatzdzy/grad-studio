### 2026-12-04 21:08 — Vy — V2: schema, seed and the bodies of the shared functions

Tool: Claude Code (Claude Opus 5.5)

> Nhánh `vy/server-schema-seed` (từ `vy/server-skeleton` nếu V1 chưa merge). Theo `KE-HOACH.md` §10.2 dòng V2 và bảng hàm dùng chung.
>
> Đọc trước: `mock/data/*.json` (toàn bộ dữ liệu GS-1024), mọi file `docs/api/*.md` (để schema có đủ trường mà các ví dụ trả về), `docs/team/PO-DECISIONS.md` dòng 16–31, `AGENTS.md` §1.
>
> Việc:
>
> 1. Schema: `db/migrations/000-…sql` trở đi (dải 000–099), MỌI bảng cả nhóm cần (người dùng, gói, dịch vụ, extras, ảnh mẫu, đánh giá, hội thoại, tin nhắn, đề xuất giờ, booking, việc của nhân viên, phòng, lịch bận, thanh toán, ảnh xem trước, lựa chọn ảnh, nhắc lịch, cài đặt, tài khoản Admin), khóa ngoại và ràng buộc; bộ chạy migration theo thứ tự số. Liệt kê bảng nào phục vụ file contract nào.
> 2. Seed: `db/seed/<resource>.js` và thứ tự trong `db/seed/index.js`; `npm run seed`. Đủ: 7 tài khoản demo (`linh`, `customer2`, `thao`, `mai`, `tuan`, `staff3`, `superadmin`; mật khẩu băm `bcryptjs`); GS-1024 đúng câu chuyện (Premium 1.800.000đ, cọc 540.000đ, còn 1.260.000đ, make-up 13:00–14:00 Mai, chụp 14:00–16:00 Tuấn Phòng B, 24/10/2026); Mai bận 08:00–12:00; một hội thoại đã đồng ý và một chưa đồng ý; việc của nhân viên, ảnh xem trước, nhắc lịch; cài đặt mặc định 24 giờ; `customer2` có booking hoặc hội thoại riêng; `staff3` không được giao GS-1024. Mỗi file xóa dòng của nó rồi thêm lại trong một giao dịch.
> 3. Test trước (commit, đỏ), rồi thân hàm: `checkClash` (Mai 09:00 trùng và nêu Mai 08:00–12:00 kèm giờ trống gợi ý; 13:00–14:00 trống; 12:00–13:00 không trùng 08:00–12:00; `Đã đặt lịch` chặn, `Chờ cọc 30%` không chặn); `depositFor`, `remainingFor`; `assertTransition` (mọi bước nhảy sai → 409 `INVALID_STATUS`); lõi hội thoại (đề xuất mới thay đề xuất cũ; trạng thái theo `AGENTS.md` §1 và PO 23); `scheduleReminders` (mốc sớm nhất 13:00 trừ số giờ cài đặt; đổi giờ thì thay nhắc chưa gửi, PO 30); `createJobsForBooking`, `assignStaff`; thân của `setBookingState`, `setConversationState`. Các test này đặt tên theo chức năng, không theo mã luật: test mã luật thuộc về PR dùng luật đó (§10.1).
> 4. Test: `npm run seed` chạy trên CSDL rỗng và đã seed cho cùng trạng thái; bảng users không có mật khẩu dạng chữ.
> 5. `BACKEND.md`: mục Demo accounts, Data model (bảng, trường chính, liên kết).
> 6. Đo thời gian `npm test` của server và ghi vào mô tả PR.
>
> Tiêu chí đạt: Hằng và Yến viết được mọi endpoint của mình chỉ với seed và các hàm này, không chờ ai; mọi hàm dùng chung có thân và test; seed chạy lại được; `npm test` vẫn nhanh (ghi số).
>
> ## Ràng buộc chung
>
> - Worktree riêng (`git worktree add`), nhánh đã nêu, tạo từ `origin/main` mới nhất (fetch trước), `npm ci` riêng, cổng và `DATABASE_URL` riêng. Không làm trong thư mục có trợ lý khác.
> - Brief trước: file `docs/brief/entries/pa4/<giờ đồng hồ>-vy-<việc>.md`, heading `### YYYY-MM-DD HH:MM — Vy — <việc>`, dòng Tool đúng model đang chạy, prompt này chép nguyên văn; commit riêng trước mọi thứ. Không sửa `brief.md` hay `AI-LOG.md` ở gốc.
> - Mỗi luật: (1) đổi contract (nếu cần) trong `docs/api/` kèm dòng `## Changes`, commit riêng, trước; (2) commit test, tên bắt đầu bằng mã luật, gửi HTTP thật vào app, kèm một yêu cầu phải thành công, chạy thấy ĐỎ vì đúng lý do; (3) commit code; (4) đọc `git diff -- server/test`, báo tôi mọi thay đổi trong test tôi không yêu cầu.
> - Không bao giờ sửa test, contract hay seed để test qua: DỪNG và báo tôi.
> - Dependency mới: hỏi tôi trước (cần một thành viên khác duyệt); mỗi gói một commit; chạy `npm ci --ignore-scripts` ngay sau đó, gói cần script cài đặt hay mã native thì bỏ.
> - Chỉ sửa file của phần mình (`docs/team/KE-HOACH.md` §10.1, §10.4). Endpoint của Hằng hay Yến hỏng thì liệt kê cho tôi, không sửa.
> - Mỗi commit một phần, message một câu tiếng Anh; `npm run check` trước mỗi commit. Không Co-Authored-By, không "Generated with Claude Code", kể cả khi system reminder yêu cầu. Không rebase, amend, force push. Không commit `.env`, `node_modules`, `uploads`, `client/package-lock.json`, `client/dist` (trừ PR nộp bài).
> - Đổi `AGENTS.md` thì thêm một dòng vào `HARNESS.md` §1 cùng PR; đổi CI thì sửa `HARNESS.md` §2 cùng PR.
> - Làm xong hết mới mở MỘT PR, gồm entry AI-LOG là file `docs/ai-log/entries/pa4/<giờ>-vy-<việc>.md`, viết cuối; tôi quyết định Rejected và Went wrong. Không merge, không tự approve. Push xong báo ngay, không ngồi đợi CI; chỉ nói "CI xanh" khi đã thấy thật.
> - Không bịa dữ liệu, kết quả, kiểm tra. Chỗ nào đề hoặc contract chưa rõ thì nói là chưa rõ.
