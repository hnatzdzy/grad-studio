### 2026-12-08 14:50 — Hằng — Prepare the customer API contracts and test environment

Tool: Claude Code (model to be recorded when the task is performed).

> Tôi cần hoàn thành phần việc PA#4 của mình trong tối nay. Bắt đầu WG-26 (F1, F3, F6 phía khách) trên nhánh `hang/pa4-customer-api`. Lượt này chuẩn bị môi trường test và chốt contract trước; chưa viết endpoint hay test tính năng để tôi có thể commit contract đúng thứ tự.
>
> Đọc AGENTS.md, server/README.md, kế hoạch §10, PO 34–36 và các contract hiện có. Tập trung vào `catalogue.md`, `conversations-customer.md`, schema/seed và lõi hội thoại của Vy. Không khảo sát lại toàn bộ PA#3 hoặc thiết kế lại UI.
>
> 1. Kiểm tra khả năng chạy test với PostgreSQL cục bộ. Dùng CSDL test riêng có tên kết thúc `_test`, cùng thư mục upload test riêng; không reset CSDL demo hay dừng tiến trình của người khác. Không in secrets hoặc commit .env. Chạy baseline server hiện có nếu môi trường sẵn sàng, ghi kết quả thực tế. Nếu chưa chạy được, nói chính xác thiếu gì; không gọi lỗi kết nối là test đỏ nghiệp vụ.
> 2. Đối chiếu contract phía khách với PO 36: trước booking, yêu cầu mới đổi ngày/giờ/gói phải làm mất hiệu lực đồng ý cũ; chat thường không đổi trạng thái; chỉ thêm Thuê trang phục thì giữ giờ; extra cần thêm người/giờ phải kiểm lịch và đề xuất lại. Chỉ sửa chỗ cần thiết trong contract của tôi, thêm ví dụ HTTP và dòng Changes. Kiểm tra các ví dụ dùng được với trạng thái seed thật, không sửa seed để khớp ví dụ. Nếu contract đã đủ thì giữ nguyên và giải thích ngắn.
> 3. Đối chiếu khả năng của `conversation-core.js` với yêu cầu trên. Nêu rõ hàm nào gọi lại được và điểm nào thật sự cần Vy bổ sung, kèm tình huống tái hiện và đề xuất thay đổi tối thiểu để tôi gửi Vy. Không sửa hoặc sao chép logic helper chung. Chỗ bị chặn không ngăn việc chuẩn bị các endpoint còn lại.
> 4. Đưa bảng ngắn các endpoint F1/F3/F6 cần làm, test thành công/thất bại quan trọng và thứ tự triển khai. Sau khi contract được commit, lượt tiếp theo sẽ viết và chạy test HTTP đỏ, commit test, rồi mới viết code. Không tự thực hiện các giai đoạn sau trong lượt này.
>
> Báo sớm những phụ thuộc ảnh hưởng F8/F9 tối nay: `multer` chưa có trong server/package.json; việc thêm dependency phải theo duyệt của thành viên khác và commit riêng. Test R6 gọi thanh toán thật có thể còn đỏ khi endpoint của Vy chưa có; phải giữ và báo rõ, không skip, không mock thành pass hoặc sửa test cho qua.
>
> Không sửa file của Vy/Yến, mock, UI, seed hoặc helper chung. Nếu thay contract ảnh hưởng mock/UI hiện có thì chỉ rõ ảnh hưởng và phần cần đồng bộ riêng. Không tự commit, push, đổi nhánh hay tạo PR. Không ghi vào brief.md/AI-LOG.md ở root. Cuối lượt liệt kê file đổi, check đã chạy, điểm bị chặn, lệnh stage đúng file và commit message tiếng Anh; hồ sơ AI-log theo entry riêng PA#4, chỉ ghi việc thật đã làm.
