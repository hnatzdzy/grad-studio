### 2026-12-13 22:36 — Vy — Google customer sign-in and payment receipts

- **Tool:** OpenAI Codex, GPT-6.
- **Request:**

> Triển khai hai chức năng B5 còn lại của GradStudio trên cùng nhánh vy/b5-google-login-payment-receipts, từ main mới nhất. Gộp chung một PR, tách commit theo từng chức năng.
>
> Đọc AGENTS.md, kế hoạch, rubric PA#4, PA#5, PA#6, PO-DECISIONS và contract auth, payments, bookings. Kiểm tra phần tích hợp Google Calendar tại #96 để tránh xung đột cấu hình OAuth.
> A. Đăng nhập và đăng ký bằng Google
>
> - Thêm nút “Tiếp tục với Google” tại màn Đăng nhập và Đăng ký.
> - Dùng Google Identity Services và OAuth Client riêng cho Google Login, dùng chung Google Cloud
>   Project với Calendar.
> - Chỉ yêu cầu thông tin định danh cần thiết.
> - Server xác minh Google ID token, chữ ký, issuer, audience, thời hạn và email_verified.
> - Dùng Google sub làm định danh liên kết ổn định.
> - Khách mới tạo tài khoản customer và bổ sung thông tin bắt buộc còn thiếu.
> - Khách đã liên kết thì đăng nhập vào tài khoản cũ.
> - Nếu email trùng tài khoản mật khẩu chưa liên kết, yêu cầu xác minh quyền sở hữu tài khoản hiện có trước khi liên kết.
> - Không cho Google Login tạo hoặc chiếm quyền tài khoản Admin, Staff, Superadmin.
> - Giữ nguyên đăng nhập bằng mật khẩu, JWT, đăng xuất và chuyển hướng next hiện có.
> - Xử lý khi khách hủy đăng nhập, token sai, hết hạn hoặc Google gặp lỗi.
>
> B. Biên nhận thanh toán
>
> - Trong Chi tiết booking, tại từng khoản đã thanh toán, thêm nút “Xem biên nhận” và “Tải biên nhận”.
> - Giữ nguyên bố cục và các chức năng hiện có.
> - Thiết kế biên nhận theo nhận diện GradStudio, có giao diện xem trước và hỗ trợ lưu PDF.
> - Hiển thị mã biên nhận ổn định, mã booking, tên khách, gói chụp, loại thanh toán cọc 30% hoặc còn lại 70%, số tiền, cổng thanh toán, mã giao dịch phù hợp và thời gian thanh toán.
> - Ghi rõ đây là biên nhận thanh toán, không phải hóa đơn VAT.
> - Dữ liệu lấy từ giao dịch đã được server xác minh.
> - Chỉ chủ booking và Admin có quyền phù hợp được xem hoặc tải biên nhận.
> - Không tạo biên nhận thanh toán thành công cho khoản chờ, thất bại hoặc chưa xác minh.
> - Rà PO 34–39 để xử lý đúng khoản nhận sau hạn, booking đã hủy và cọc được bảo lưu do trùng lịch. Trình phương án trước khi triển khai các ca này.
> - Tải lại nhiều lần không tạo thêm giao dịch, không thay đổi booking hoặc dữ liệu thanh toán.
> - Không lộ token, chữ ký gateway, thông tin thẻ
>   hoặc dữ liệu riêng tư không cần thiết.
> - Ưu tiên giao diện in và Save as PDF của trình duyệt để tránh thêm dependency và lỗi checker binary. Nếu cần API PDF riêng thì trình tôi duyệt trước.
>
> Quy trình thực hiện
>
> 1. Kiểm tra main, các PR đang mở và phạm vi giao với Hằng/Yến. Không sửa #95 hoặc #96.
> 2. Ghi brief trước khi sửa.
> 3. Viết và commit contract riêng cho từng chức năng trước test và code.
> 4. Trình phương án OAuth, liên kết tài khoản, biên nhận và dependency để tôi duyệt trước.
> 5. Viết và commit test đỏ trước triển khai.
> 6. Triển khai từng chức năng bằng các commit riêng.
> 7. Migration bảo toàn dữ liệu hiện có, kiểm tra số migration để tránh trùng với #95, #96.
> 8. Ghi AI-LOG bằng kết quả thật.
>
> Kiểm thử
>
> - Google Login mới, đăng nhập lại, email trùng,
>   sai quyền, tài khoản khóa, token giả và hết hạn.
> - Biên nhận cọc, thanh toán 70%, VNPay, ZaloPay,
>   sai chủ, khoản thất bại và tải nhiều lần.
> - Mock Google trong automated tests, chạy offline.
> - Kiểm Google Login thật bằng tài khoản tôi chỉ định.
> - Kiểm giao diện 360/768/1280, bàn phím,
>   bản in PDF và tiếng Việt có dấu.
> - Chạy npm run check, build, toàn bộ server tests
>   và strict contract bằng checker gốc.
> - Không sửa seed, checker, harness, workflow
>   hoặc hạ kỳ vọng test để CI xanh.
> - Không reset DB hiện có, không làm lộ secret.
>
> Chạy web và chuẩn bị tài khoản để tôi kiểm tay
> cả hai chức năng.
>
> Commit, push và tạo một Draft PR vào main.
> Nhờ Hằng review phần Google Login,
> Yến review phần biên nhận thanh toán.
> Ghi kết quả từng chức năng riêng trong PR,
> phân biệt phần đạt và chưa kiểm.
>
> Không tự merge.
