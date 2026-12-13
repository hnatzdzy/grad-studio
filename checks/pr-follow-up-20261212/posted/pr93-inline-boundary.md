**Trung bình: mount lại khung PublicLayout khi trạng thái đăng nhập đổi.** Khi có token, `AuthContext` khởi đầu ở `checking`, nên dòng 35 trả `children` (thẻ `div.pub`); khi `/api/auth/me` trả về, dòng 33 trả `<Provider>`. Phần tử ở vị trí này đổi loại, nên React bỏ cả cây cũ và mount lại header, `main`, trang con và footer. Đăng nhập, đăng xuất và đổi tài khoản (do `key={user.id}`) cũng gây ra như vậy.

Cách tái hiện: build `953a3c25`, chạy mock PA3, đặt `localStorage['gradstudio.token'] = 'token-u-linh'`, mở thẳng `/goi/pkg-ky-yeu`:
- `953a3c25`: `GET /api/catalogue/packages/pkg-ky-yeu` được gửi **2 lần**; `<header>` và `<main>` được chèn vào DOM 2 lần. Mở thẳng `/` cũng chèn 2 lần.
- Base `1a01e62`, cùng thao tác: 1 request, chèn 1 lần. Khi chưa đăng nhập, cả hai bản đều 1 lần.

Tác động: trái AGENTS.md §5 ("One request per thing loaded"); trang K1–K3 của khách đã đăng nhập bị dựng lại từ đầu mỗi lần tải trang.

Đề nghị: giữ cùng một wrapper ở mọi trạng thái, ví dụ luôn render Provider, chỉ tải danh sách khi người dùng là khách, và reset state theo `user.id` bên trong Provider thay vì đặt `key` lên cây con. Nên thêm một check browser đếm request/mount khi tải lại trang có phiên đăng nhập.
