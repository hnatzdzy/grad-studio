@NhatVy177 Cảm ơn Vy đã sửa hai góp ý nhanh và giữ đủ commit đỏ, lượt trung gian 85/86 lẫn bản xanh nha.

Hằng đã review lại head `36bfe80499bf604a9957a1ba89a8f059f8b5ed25` (delta từ `953a3c25`: `8b7dc787`, `7bfc499d`, `4e260637`, `36bfe804`). `git diff 953a3c25 36bfe804 -- server mock docs/api` rỗng, đúng như Vy nói API, migration và contract không đổi.

**Kết luận:** hai góp ý trước đã được sửa, Hằng không thấy lỗi mới trong phần code đổi. Hằng chưa Approve vì CI backend của head này còn đỏ ở `gallery.md:443` (cuối review).

**1. Dựng lại trang khi `/api/auth/me` xong: đã sửa.**
- `CustomerNotificationsBoundary` luôn trả cùng một Provider nên kiểu phần tử không đổi khi auth chuyển từ `checking` sang `signedIn`. Danh sách và trạng thái đã đọc chuyển vào chuông, `key={user.id}` chỉ đặt lại chuông.
- Hằng chạy lại probe cũ trên bản build tự dựng của `36bfe804` (index SHA-256 `9b5b9a80…`, trùng số Vy ghi), mock PA3 riêng, Chrome headless 1280, có đối chứng base `1a01e628`. `/`, `/goi`, `/goi/pkg-ky-yeu`, chưa đăng nhập và Linh có token: `<header>`/`<main>` chèn 1/1, `/api/catalogue` 1 lần, K3 gọi `/api/catalogue/packages/pkg-ky-yeu` 1 lần. Đăng xuất trong app rồi đăng nhập lại bằng form về K3: vẫn 1/1, package 1 lần.
- Mock chỉ có một khách nên Hằng chưa thử đổi sang khách khác. Đọc code thì đăng nhập và đăng xuất đều đi qua `/dang-nhap`, nằm ngoài `PublicLayout`, còn cảnh báo gắn với đúng object `user` lúc ghi lỗi, nên không hiện sang tài khoản sau.

**2. Escape và focus của menu tài khoản, chuông: đã sửa.** Hằng thử bằng phím và chuột qua CDP ở 360/768/1280, tài khoản Linh:
- Tab hết menu tài khoản ra ngoài: menu đóng, focus ở đích mới (nút "Mở menu" ở 360/768, link gói đầu tiên ở 1280). Escape sau đó không kéo focus về.
- Chuông: Tab qua panel, Tất cả, Chưa đọc, Thử lại, Xem tất cả thông báo rồi sang nút tài khoản: chuông đóng, focus ở nút tài khoản.
- Shift+Tab từ nút mở ra ngoài: cả hai menu đều đóng, focus ở phần tử trước.
- Escape bên trong: đóng và trả focus về đúng nút mở.
- Chuông đang mở, bấm chuột vào nút tài khoản: chuông đóng, menu tài khoản mở. Bấm chỗ không tương tác trong panel: vẫn mở. Bấm ra ngoài panel: đóng. Bấm "Xem tất cả thông báo": sang `/thong-bao`, chuông đóng.
- Listener `focusin`, `keydown`, `pointerdown` trên `document`: mỗi loại 1 khi đăng nhập khách, 0 sau khi đăng xuất.
- Chạm giả lập vào hai nút trên `/chon-anh/GS-1020` ở 768: header vẫn 65px, không tràn ngang.

**3. Cảnh báo khi ghi đã đọc lỗi:** Hằng mới đọc code. Boundary nằm ở `PublicLayout` nên cảnh báo còn sau khi điều hướng sang `/lich-chup/:code`. Guard `menu.current` bỏ điều hướng nếu chuông đã bị gỡ giữa chừng. Mock PA3 không có endpoint chuông và DB test bên Hằng đang tắt, nên phần này Hằng dựa vào lượt 87/87 của Vy (`green/results.json`), chưa tự chạy với Express.

**4. F9:** PR này không ảnh hưởng header và thanh đáy của `/chon-anh`. Ở 768×850 và 360×800, head và base `1a01e628` cho số đo giống hệt nhau (header 65px, thanh đáy cao 97px ở 768). Ca 768×850 Vy nêu là hành vi có sẵn từ base, trong hook F9 của Hằng: ô chọn được giữ hiện trọn nhưng ảnh của ô có thể nằm phần lớn dưới thanh. Hằng tái hiện được cả bằng Tab, không chỉ khi script gọi `focus()`: ô đầu hàng cuối còn thấy 49/170px ảnh ở 768×850, 31/104px ở 360×800. Hằng sẽ xử lý riêng bên F9, Vy không cần sửa trong PR này.

**5. Test đỏ và xanh:** `red/results.json` 15/39 qua, 24/39 trượt, đúng các ca dựng lại, request K3, Tab ra ngoài và Escape ở cả ba cỡ. `before-admin-wait.json` 85/86, chỉ trượt ca Admin. `green/results.json` 87/87. `4e260637` chỉ thêm bước chờ `.pub-account .pub-user` trước assertion Admin, giữ nguyên assertion, không retry, không bỏ ca.

**Góp ý nhỏ, không chặn:**
- Kết quả thô của hai lượt focus F9 (qua relay 75/83, nối PostgreSQL trực tiếp 86/86, F9 52/52), lượt Chrome với mock PA3 và kết quả Nu hiện chỉ có trong AI-LOG, chưa có file trong `checks/customer-header-review-20261212/`. Nếu Vy còn giữ, Vy thêm giúp `results.json` hoặc log, nhất là lượt 75/83, để người đọc thấy lượt đó trượt ở đâu.
- `header.mjs` mới thử Tab ra ngoài, chưa thử Shift+Tab. Hằng thử bằng probe thì đạt. Ảnh `green/bell-*.png` chụp lúc chuông được mở bằng `summary.click()` từ script nên vòng focus còn ở nút tài khoản. Người dùng bấm chuột hay dùng phím không tạo ra trạng thái đó.

**CI [48937717568](https://github.com/NhatVy177/grad-studio/actions/runs/48937717568) tại `36bfe804`:**
- Lượt 1 (05:43Z): `gates` và `backend` không khởi chạy, annotation báo "The job was not started because recent account payments have failed or your spending limit needs to be increased". Đây là lỗi hạ tầng trước khi chạy, không phải test trượt.
- Lượt 2 (08:38Z, Vy chạy lại): `gates` đạt (Prettier, ESLint, runner 7/7, PA3 162/162, `npm test` 224/224, build). `backend` trượt: server `# tests 685 # pass 685 # fail 0`; PA4 `14/15 files passed`, cộng từng file được 179/180 ví dụ, ca trượt duy nhất vẫn là `FAIL gallery.md:443` (`GET /api/previews/ph-GS-1020-001` trả JPEG). Ca binary này đang chờ quyết định riêng nên Hằng không gộp vào kết luận phần UI.

Review để COMMENT. Hằng chưa Approve vì CI của head chưa xanh. Cảm ơn Vy nhiều nha!
