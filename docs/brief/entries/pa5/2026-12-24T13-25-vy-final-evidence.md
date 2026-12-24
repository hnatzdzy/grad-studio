### 2026-12-24 13:25 — Vy — Verify the PA5 release candidate

- **Tool:** Codex, GPT-6.
- **Request:**

> Tiếp tục hoàn thiện PA5 của GradStudio sau khi #114 đã merge vào main tại b19b36e8. Mục tiêu là hoàn thành PR evidence cuối PA5, chuẩn bị cho bước gắn tag final và đóng gói.
>
> Đọc AGENTS.md, rubric PA5, docs/team/KE-HOACH.md, docs/ai-log/README.md, HARNESS.md, SELF_ASSESSMENT_REPORT.md và toàn bộ quyết định, review liên quan trên #111–#114, đặc biệt nhận xét mới nhất của Yến trên #114.
>
> Fetch origin, xác nhận #114 đã merge, kiểm tra main và tạo worktree riêng trên nhánh vy/pa5-final-evidence từ origin/main.
>
> 1. Xác minh quy trình phát hành
> - Đối chiếu quy trình SHA A/B đã thống nhất trong HARNESS §3.
> - Xác định chính xác SHA A từ main sau merge #114, ghi đầy đủ SHA.
> - Giữ nguyên evidence lịch sử tại 75ad1ba5 và mọi milestone cũ.
> - Kiểm tra quy định JPEG tại 2ede4292 còn hiệu lực và áp dụng đúng phạm vi PR evidence cuối.
> - Không tự thay đổi quy trình hoặc mở rộng ngoại lệ.
>
> 2. Chạy đầy đủ gate trên SHA A
> - Ghi brief PA5 trước khi thực hiện.
> - Dùng fresh clone hoặc môi trường sạch, dependency theo lockfile, Node 22 và PostgreSQL 17 cô lập.
> - Chạy toàn bộ lệnh trong HARNESS §3, gồm format, lint, Linux contract runner, mock contract, npm test, client build, server tests, strict contract, endpoint coverage, logs:check và harness check.
> - Kiểm tra commit references, lịch sử Git, secret scan theo công cụ hiện có và tính nhất quán hồ sơ.
> - Lưu transcript thực tế gồm SHA đầy đủ, môi trường, lệnh, exit code và kết quả, kể cả lỗi. Làm sạch thông tin nhạy cảm.
> - Nếu strict chỉ FAIL do JPEG đã biết, giữ nguyên FAIL. Có lỗi khác thì báo rõ, không hạ chuẩn hoặc sửa checker.
>
> 3. Hoàn thiện evidence và hồ sơ
> - Lưu transcript lịch sử và transcript SHA A đúng vị trí quy định trong HARNESS §3.
> - Cập nhật checks/gates-final.txt từ kết quả thực chạy trên A, ghi rõ đây là evidence A và cách tìm evidence B sau khi phát hành.
> - Không ghi nhận kết quả B khi chưa thực sự chạy.
> - Kiểm tra và cập nhật HARNESS, SAR nếu cần để phản ánh đúng trạng thái hiện tại.
> - Giữ mức tự đánh giá 99/100, kiểm tra phép cộng, số entry, commit reference, giới hạn bộ đếm 54 commit trộn và tên zip 23120192-23120193-23120201_99.zip.
> - Không tự nâng điểm, không thay đổi rubric lịch sử.
>
> 4. Brief và AI-LOG
> - Entry đúng milestone PA5, thời gian thực tế, nội dung tiếng Anh, prompt gốc giữ nguyên.
> - Ghi AI-LOG ngắn gọn, trung thực, phân biệt AI thực hiện và con người kiểm chứng.
> - Xử lý đúng thứ tự commit, tránh SHA tự tham chiếu và vòng lặp rebuild.
> - Theo góp ý của Yến trên #114, kiểm tra lại số entry và đồng bộ hai log tổng nếu phát sinh entry mới, đúng quy trình đã thống nhất. Chỉ dùng npm run logs:build, không sửa thủ công.
> - Đảm bảo phần log phát sinh được review độc lập. Nếu quy định yêu cầu PR rebuild riêng thì nêu rõ và không tự mở rộng phạm vi ngoại lệ JPEG.
> - npm run logs:check phải PASS trên phiên bản đề nghị phát hành. Rebuild lần hai không phát sinh diff.
>
> 5. Git và kiểm tra trên HEAD cuối của PR
> - Tách commit từng phần, npm run check trước mỗi commit.
> - Không thay đổi sản phẩm, backend, contract, dependency, checker, test hoặc workflow.
> - Push và mở PR vào main, nhờ Hằng và Yến review độc lập.
> - Chờ cả CI push và pull_request hoàn thành trên HEAD cuối, đọc log và hai artifact thực tế.
> - Chạy lại các gate cần thiết trên HEAD cuối. Phân biệt rõ evidence SHA A và evidence của HEAD PR.
> - Nếu backend chỉ FAIL do gallery.md:444, xác minh GET /api/previews/ph-GS-1020-001, expected/actual 200/200, problems rỗng và đúng một note lệch body.
> - Chạy HTTP probe mới đủ tám ca trên PostgreSQL 17 cô lập, đúng SHA cuối. Đăng raw JSON đã làm sạch, status, Content-Type, byte count, SHA-256, so sánh seed, môi trường và lệnh chạy. Không sử dụng lại evidence hoặc approval của #113, #114 để duyệt SHA mới.
>
> 6. Giao tiếp và báo cáo
> - Viết PR bằng tiếng Việt, xưng Vy, tag @TrucHang676 và @liberosis121.
> - Nêu rõ SHA A, HEAD PR, quy trình SHA B, evidence, kết quả kiểm tra, giới hạn và những việc còn phải thực hiện sau merge.
> - Nhờ hai bạn kiểm chứng độc lập và Approve khi đủ điều kiện.
> - Báo cáo commit, link PR, CI, artifact, kết quả từng gate, số entry, rủi ro còn lại và đánh giá khách quan từng tiêu chí rubric PA5.
> - Cuối phản hồi trình bày AI-LOG tiếng Việt để Vy duyệt, file vẫn bằng tiếng Anh.
> - Chuẩn bị checklist chi tiết cho bước sau merge, gồm xác minh SHA B, chạy lại gate, tag final, release asset, kiểm tra zip và bàn giao commit cho Hằng quay video PA6.
>
> Chủ động hoàn thành toàn bộ công việc được phép trong một lượt. Không amend, rebase, force push, tự approve hoặc merge. Chưa gắn tag final, tạo GitHub Release, đóng gói hay nộp bài. Không thay đổi PA4 đã nộp.
