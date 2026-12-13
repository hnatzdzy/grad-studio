@NhatVy177 Cảm ơn Vy đã làm phần chuông và menu tài khoản khách rất kỹ: contract trước, test đỏ trước API và UI, sửa fixture/contract đều tách commit và giữ lại các lượt trung gian nha.

Hằng đã review head `953a3c25dcc3f48e2f9fd64d96d64a15446ad577` vào base `1a01e62`: đọc toàn bộ diff source, contract và test (contract, migration 013, route/controller/service/repository, test, API client, context, CustomerNotifications/CustomerAccountMenu/CSS, PublicHeader/PublicLayout), README evidence và log CI.

**Phần đã đạt**
- **Quyền:** router dùng `requireAuth` + `requireRole('customer')` trước validation; test phủ 401/403 cho cả ba endpoint với khách chưa đăng nhập, Admin, nhân viên và superadmin.
- **Sở hữu và riêng tư:** `lockVisible` lọc theo `customer_id`, booking chưa hủy, reminder chưa bị thay; thiếu bất kỳ ID nào thì trả 404 trước khi ghi, nên batch không ghi một phần. SQL đều có tham số; list không ghi.
- **Bền vững:** khóa `FOR UPDATE OF b, r` theo thứ tự cố định, `ON CONFLICT DO NOTHING` giữ thời điểm đọc đầu tiên; test có hai request song song và khởi động lại server.
- **ID:** regex `^rem-\d+$` khớp ID do `reminder-schedule.js` sinh (`'rem-' || nextval(...)`).
- **Migration:** 012 (#91) và 013 tạo hai bảng độc lập; `applyMigrations` chạy mọi file chưa có trong `schema_migrations` theo thứ tự tên, nên hai PR vào theo thứ tự nào cũng chạy được. Hằng chỉ đọc code, chưa chạy hai PR trên cùng một cây.
- **Thứ tự commit:** contract `339bee9d` → test đỏ `6daa6a80` → sửa fixture An `4b95fadb` (có replay đỏ) → API `e4d80bb4` → test đỏ focus `29b90182` → sửa ví dụ contract `74d0a326` → UI `0104dddd`. Test server không đổi sau commit API.
- **`useBarSticks.js` (F9):** hook đo header thật bằng `offsetHeight` và ResizeObserver; panel popover là `fixed`/`absolute` nên không làm header cao thêm, và `/chon-anh` chỉ mount sau RequireRole. Hằng chưa chạy lại regression focus F9 trên head này.

**Góp ý** (chi tiết ở comment theo dòng)
1. **Trung bình:** `CustomerNotificationsBoundary` làm mount lại toàn bộ khung PublicLayout khi đăng nhập xong, nên K1–K3 gửi lặp request và trang con bị dựng lại từ đầu. Đã tái hiện trên bản build, có đối chứng với base.
2. **Thấp:** Escape luôn đưa focus về nút trên header, kể cả khi người dùng đã Tab ra khỏi popover; popover vẫn mở sau khi focus rời đi.

**CI [48831083026](https://github.com/NhatVy177/grad-studio/actions/runs/48831083026) đúng `953a3c2` (push):** Hằng đã đọc log. Gates SUCCESS (format/lint, tooling 7/7, PA3 162/162, mock 224/224, build). Backend: server 685/685, fail 0; bước PA4 FAILURE với 14/15 file, cộng từng file được 179/180 ví dụ, ca đỏ duy nhất là `gallery.md:443` như nền. PR này chạy CI push, chưa có merge-result CI.

**Giới hạn:** DB test bên Hằng đang không bật nên Hằng không chạy server test, contract hay luồng chuông với API thật; các số 685/685, 5/5, 48/48 và Nu là Vy chạy. Hai góp ý trên Hằng kiểm bằng bản build của `953a3c25` với mock PA3 và Chrome headless, đối chứng với base `1a01e62`. Mock không có endpoint chuông nên danh sách chuông không nằm trong lần kiểm này.

Review để COMMENT. Hằng chưa Approve vì còn góp ý 1 và gate binary `gallery.md:443`. Cảm ơn Vy nhiều nha!
