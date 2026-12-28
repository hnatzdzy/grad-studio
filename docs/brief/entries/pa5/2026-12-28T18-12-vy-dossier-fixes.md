### 2026-12-28 18:12 — Vy — PA#5 dossier corrections and log rebuild

- **Tool:** Claude Code, Claude Opus 5.6.
- **Scope:** PA#5, last dossier pull request before the final evidence. The corrections and the log rebuild share one pull request, one commit per part. The cross-demo notes (part 5) were not in the request, so that part is left out.
- **Request:**

> Đây là PA#5 (không phải PA#4). Hạn nội bộ 22:00 ngày 30/12/2026 (UTC+7).
>
> # Việc: PR hồ sơ cuối, giai đoạn 1 — sửa hồ sơ, thêm dòng Update của Yến, dựng lại log
>
> Nhánh mới `vy/pa5-dossier-fixes` từ `main` hiện tại (0d453b40). Làm trong worktree riêng, KHÔNG push cho tới khi mình kiểm xong. Quy trình như mọi lần: brief trước (ghi nguyên văn prompt này), AI-LOG sau cùng, mỗi việc một commit, tên commit là câu tiếng Anh nói rõ đã đổi gì, commit dưới tên Nguyễn Nhật Vy, không có dòng Co-Authored-By hay "Generated with Claude Code".
>
> ## Các việc, theo thứ tự (mỗi việc một commit)
>
> 1. **Brief** của PR này (tiếng Anh, nêu rõ PA#5).
> 2. **HARNESS.md dòng 45:** bảng gate còn `<date added>` ở hàng Client build. Điền ngày thật từ git (commit thêm gate đó), không đoán.
> 3. **HARNESS.md dòng 99:** "The release is pending…" đã cũ. Viết lại đúng thực tế: tag `final` hiện ở 82d128b1, trước #116–#119; sẽ chuyển sau PR bằng chứng. Chỉ ghi điều đã đúng tại thời điểm commit; việc chưa làm thì nói là chưa làm.
> 4. **HARNESS.md dòng 202:** câu nói mọi PR đều có người khác approve là SAI. Đối chiếu từng PR bằng `gh` (reviews VÀ comments): không có review nào ở #66, 67, 68, 74, 81, 82, 83 và các PR cũ #1–#13, 19, 23, 28, 46, 53, 55; #63 review cuối là CHANGES_REQUESTED; #76 và #85 chỉ review trong comment. Lập danh sách đã kiểm, rồi sửa câu cho đúng với danh sách đó. Không viết số nào mà bạn chưa đếm.
> 5. **HARNESS.md dòng 208 (Cross-demo notes):** đang trống. Yến sẽ gửi ghi chú demo chéo ngày 11/12. Nếu mình chưa dán ghi chú vào đây thì BỎ QUA việc này, nói rõ là bỏ qua, và không bịa nội dung.
> 6. **README.md dòng 20:** "the command does not work yet" đã cũ. Chạy lệnh đó thật rồi viết đúng.
> 7. **BACKEND.md §10 "Not done"** thêm hai hạn chế do Yến chỉ ra ở review #119 (tự chạy lại và xác nhận):
>    - Khi mail nhắc của cả ngày A và ngày B đều đã gửi rồi lịch quay về A thì khách không nhận mail mới, mail cuối vẫn ghi B. Lệch PO 30 (PO 31 không cản). Lỗi có từ trước, hiếm, không sửa trước khi nộp vì quy định JPEG không còn PR sửa lỗi nào.
>    - Hết phiên khi mở hai tab: tab đầu về trang đăng nhập, tab thứ hai vẫn hiện "Bạn cần đăng nhập." và "Thử lại" bấm không được tới khi tải lại.
>    Cũng ghi hai chỗ chưa có test tự động: nhánh 22P05 (NUL trong JSON) và phần nối trong AuthContext.jsx.
> 8. **Số liệu cũ do code đổi sau tag final** (#116, #117, #119): tìm trong HARNESS.md, BACKEND.md, SAR, README các số test server (810/817/820/813/834…), số test client, mô tả hai lỗi cũ đã sửa. Chỉ sửa chỗ nào thật sự sai so với `main` bây giờ, và chạy lại lệnh để lấy số mới, không suy ra.
> 9. **Dòng Update của Yến** vào cuối `docs/ai-log/entries/pa5/2026-12-26T16-08-yen-f4-f10-fixes.md` (cách 1 Yến đề nghị; Vy cần trả lời Yến, xem cuối). Dán NGUYÊN VĂN dòng này, không sửa chữ nào, commit riêng, message đúng:
>    `Add the manual check of the F4 and F10 fixes to Yến's AI-LOG entry, at Yến's request`
>
>    ```
>    - **Update (2026-12-27), checked by hand by Yến:** Yến checked the three fixes in the browser on `main` `0e895924` and reported all three as passed: ↻ in the inbox (a new customer appears, the unsent reply stays), an `HTTPS://` final link on GS-1022 (refused under the field), and a reschedule of GS-1024 to a time already held (refused as busy, the old times stay). Claude Code had prepared the test build and run the same three steps first. Two reschedules at the same moment were not checked by hand; `bookings-admin-reschedule-race.test.js` covers them.
>    ```
> 10. **AI-LOG entry của PR này** (viết sau cùng của phần nội dung). Rejected, Went wrong, Vy checked: để `_(Vy)_` cho mình điền. Không tự điền.
> 11. **`npm run logs:build`** ở commit riêng CUỐI CÙNG, sau mọi entry. Rồi `npm run logs:check` phải sạch.
>
> ## Nghiệm thu
> - `npm run check` đạt trước mỗi commit; `npm run logs:check` sạch ở commit cuối.
> - Không sửa dòng nào đã commit của entry khác ngoài việc thêm dòng Update ở mục 9. Không sửa code, test, contract, seed, workflow, checker.
> - Mỗi câu mình/bạn viết vào HARNESS/BACKEND phải kiểm được bằng lệnh hay lịch sử git; ghi trong báo cáo từng lệnh đã chạy.
> - Báo rõ ai chạy gì (Claude Code hay Vy). Đừng ghi "Vy tự chạy" nếu bạn chạy.
>
> ## Không được làm
> - Không push, không mở PR, không đụng tag `final`. Dừng sau commit cuối và báo mình kiểm.
> - Không bịa ghi chú demo chéo, không thêm phụ thuộc, không đụng nhánh khác.
> - Không chạy quá nhiều việc nặng cùng lúc (máy còn ít RAM); vẫn chạy đủ mọi kiểm tra.
>
> ## Cách này làm theo cách A
> Vì `backend` còn FAIL ở gallery.md:444, PR này chỉ merge được theo quy định JPEG mở rộng khi nó là "PR dựng lại log". Vì vậy phần sửa hồ sơ nằm chung PR với logs:build, mỗi việc một commit, và phần mô tả PR phải nói thẳng điều đó, kèm SHA đầu cùng danh sách commit, để Yến kiểm.

- **Update (2026-12-28), after the first twelve commits:** Claude Code reported the work and proposed one more change: state in row 5 (Human gates) of `SELF_ASSESSMENT_REPORT.md` that 34 pull requests have no *Approve* by another member, and keep the score of 10. Vy's answer, verbatim:

> mình đã đọc r, đồng ý theo đề xuất của bạn nhé

- **Update (2026-12-28), the cross-demo notes (part 5):** Vy asked Hằng for notes and pasted Hằng's answer, verbatim. They go into `HARNESS.md` §6. The model of Claude Code changed to Claude Sonnet 5.6 before this update.

> Ngày chạy: 28/12/2026
> Chạy phần của ai, chức năng nào: Vy. F2 Đăng nhập và phân quyền (Bảo đăng nhập ở form yêu cầu, quay lại đúng form qua ?next=; phiên riêng cho Admin, nhân viên, Superadmin); F5 hàm kiểm tra trùng và gợi ý giờ (09:00 ngày 24/10 trùng Mai bận 08:00–12:00, gợi ý trang điểm 13:00, chụp 14:00 ở Phòng B); F7 Lịch chụp của tôi và đặt cọc (VNPay sandbox: hủy ở cổng thì cọc Thất bại, booking vẫn Chờ cọc 30%; trả lại bằng thẻ thử NCB thì Đã đặt lịch; trang Thông báo hiện e-mail Đã gửi); F8 màn nhân viên (Tuấn: Đang làm rồi Hoàn thành, tải và gửi 8 ảnh xem trước, đánh dấu 6 ảnh đã chỉnh, bàn giao link cho Admin); F11 Superadmin (tạo Admin phuong@gradstudio.test, đổi nhắc trước từ 24 lên 48 giờ rồi Lưu)
> Chạy trên bản nào: tag final, commit 82d128b1
> Người thao tác: Hằng
> Thấy lỗi gì: Không thấy lỗi chức năng
> Sửa ở PR/commit nào: Không có
> Ngày chạy: 28/12/2026
> Chạy phần của ai, chức năng nào: Yến. F4 Hội thoại Admin (lọc Chưa trả lời, trả lời khách thì chuyển Đang tư vấn, cuối luồng hội thoại của Bảo chuyển Hoàn thành); F5 màn kiểm tra trùng của Admin (hiện lý do trùng và gửi giờ gợi ý vào chat); F6 tạo booking (nút Tạo booking khóa khi khách chưa đồng ý; phân công Mai, Tuấn, Phòng B; tạo GS-1025 Chờ cọc 30%); F7 e-mail nhắc lịch (npm run reminders in {"sent":1,"failed":0}, Mailpit nhận e-mail nhắc GS-1025); F10 Quản lý booking (GS-1025 đã trả cọc và 70%, gắn link ảnh cuối; đổi lịch GS-1023 sang 08:00 ngày 24/10 bị từ chối "Mai bận 08:00–12:00", giữ lịch cũ)
> Chạy trên bản nào: tag final, commit 82d128b1
> Người thao tác: Hằng
> Thấy lỗi gì: Không thấy lỗi chức năng
> Sửa ở PR/commit nào: Không có
