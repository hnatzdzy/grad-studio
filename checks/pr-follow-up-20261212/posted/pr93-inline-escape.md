**Thấp: Escape kéo focus về header dù người dùng đã rời popover.** Popover vẫn mở khi focus đi ra ngoài, và nhánh `keydown` ở đây luôn gọi `summary.focus()`.

Cách tái hiện (bản build `953a3c25`, 1280px, phiên Linh): focus nút tài khoản, Enter mở menu, Tab qua "Đăng xuất", "Mở menu" tới "Xem gói chụp" trong `main`; menu vẫn `open`. Nhấn Escape: menu đóng nhưng focus nhảy về "Tài khoản Nguyễn Thùy Linh" trên header, người dùng mất vị trí đang đứng. Theo CSS, ở 360px panel là `position: fixed`, nên khi còn mở nó vẫn đè lên nội dung bên dưới.

Đề nghị: chỉ trả focus về trigger khi `menu.contains(document.activeElement)`; với focus đang ở ngoài thì chỉ đóng menu. Có thể đóng luôn popover khi focus rời khỏi nó (`focusout` có `relatedTarget` nằm ngoài menu).
