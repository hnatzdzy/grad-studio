### 2026-12-09 18:18 — Hằng — Complete the remaining F9 preview and browser acceptance checks

Sau khi CSS fix, harness và hồ sơ của lượt 18:10 được review/commit riêng, hoàn tất phần browser acceptance còn thiếu cho F9. Kiểm HEAD/Git thực tế trên `hang/pa4-staff-gallery-api`, không sửa/gom file người khác. Không merge/push/đổi PR hay làm PO36; không chạy thêm agent. Giữ `client/dist/` không stage/delete/ignore và build ra temp tuyệt đối ngoài repo.

## Những gì đã có

Claude chạy simulated 102/102 và Express 55/55; Codex tự chạy lại simulated 102/102 và review CSS, JSON, screenshots. Xem `checks/f9-payment-ui-acceptance-20261209.md`, harness và setup script trong checks. Không nhận kết quả của người khác là vừa chạy. CSS chỉ sửa gutter F9 theo shared page frame, không sửa file Vy. Thanh toán chỉ sinh URL sandbox với merchant giả và bị browser chặn; chưa có giao dịch gateway thật. Đây không phải bằng chứng hoàn tất F7 của Vy hoặc toàn bộ PA4.

## Việc cần làm

1. Mở K12 `/nhan-anh/GS-1020` trực tiếp và reload sau CSS fix. Kiểm 360/768/1280, chữ phóng 200%, loading/error/Retry và trạng thái server chưa đủ tiền/chưa có final link. Kiểm dữ liệu từ API và trạng thái Nhận ảnh, không tự fake paid. Có thể thêm test fixture/setup riêng cho ca paid/final link nếu cần, nhưng gắn nhãn rõ SQL/helper setup, không nhận đó là giao dịch cổng thật. Không sửa production seed/shared helpers hoặc triển khai thêm chức năng.
2. Preview trên Express: cuộn để kích hoạt lazy loading và đợi ảnh thật load/decode; assert ảnh visible có complete/naturalWidth hợp lệ, không có error placeholder bị bỏ qua. Kiểm ảnh ở K11 grid và chế độ xem ảnh đã có, ghi count và chụp ảnh sau readiness. Đừng dùng chỉ số request GET hoặc screenshot chụp quá sớm thay cho decode assertion. Ảnh 360px cũ đã có vài preview, nhưng chưa phủ toàn bộ việc này.
3. Kiểm accessibility bằng Chrome DevTools hoặc CDP Accessibility tree thực tế: main/landmarks, một h1, thứ tự heading, tên nút/link, labels ghi chú và thông báo lỗi/status, keyboard focus/trap/return của dialog và điều hướng K11/K12. Phân biệt đọc AX tree qua CDP với thao tác trực tiếp Accessibility pane; báo đúng cách làm. Không thêm package chỉ để chạy kiểm tra.
4. W3C kiểm rendered HTML của K11 và K12 theo quy trình repo/course. Không đưa JWT/secret vào artifact hoặc request kiểm tra. Ghi checker, trạng thái trang, số lỗi/cảnh báo và bằng chứng thật. Nếu dịch vụ/môi trường không chạy được, ghi blocker chính xác, không tự ghi 0 errors. Không coi kiểm HTML source index.html là rendered React DOM.
5. Nếu kiểm tra phát hiện lỗi thật, sửa trong file F9 của Hằng ở phạm vi nhỏ và giữ các invariants thanh toán; không sửa helper/hook/dialog/page-frame của Vy hoặc phần Admin của Yến. Nếu nguyên nhân thuộc owner khác, giữ bằng chứng và báo để phối hợp. Không ẩn overflow, hạ assertion hoặc bỏ trường hợp để lấy pass.

## Harness, DB và kết quả

- Mở rộng harness/report có sẵn thay vì tạo bản sao tạm không thể chạy lại. Giữ test simulated và Express phân biệt. Output review mới không ghi đè các kết quả lịch sử trước khi đã review; nếu thay bộ artifact trong repo, ghi revision/scenario mới rõ ràng và giữ bằng chứng baseline trong log/report.
- Chỉ DB `127.0.0.1:55437/gradstudio_test`; kiểm đúng target và tiến trình đang dùng trước reset. Dừng server do mình tạo trước seed/reset, chạy mọi DB task tuần tự. Không gọi gateway thật hoặc ZaloPay upstream, fake merchant/secrets; intercept external navigation như harness hiện tại. Không stop process/profile người khác hoặc xóa các f9-chrome temp cũ.
- Nếu thay harness cleanup, resolve/kiểm absolute profile target thuộc thư mục temp do chính lần chạy tạo trước recursive delete. Không dùng path từ input để xóa thư mục ngoài phạm vi.
- Chạy npm run check, diff checks, build temp khi có thay đổi liên quan; chạy lại đúng mode/cases bị ảnh hưởng. Không lặp full server/PA4 runner chỉ vì CSS/browser checks; PO36 còn 24 test đỏ đã biết, không claim full suite xanh.
- Viết report và tự ghi AI-LOG mới theo clock Asia/Saigon. Request chỉ dẫn brief và commit; tách tự chạy với Claude/Codex/GitHub. Không rewrite entry đã có, không sửa root logs/brief hoặc logs:build. Báo rõ gateway sandbox completion của Vy còn ngoài bằng chứng F9.

Dừng trước stage/commit/push. Bàn giao source/harness diff nếu có, artifact paths, kết quả K11/K12/previews/W3C/AX thật và những gì còn pending, để Codex review trước khi chốt trạng thái F9.
