### 2026-12-19 16:07 — Vy — Set up the marking environment on main 708b6760 for the final G1–G11 walk

- **Tool:** Claude Code, Claude Opus 5.5.
- **Request:**

> Dựng môi trường chấm PA#4 từ main 708b6760 theo mục "V6 — Chạy thử như người chấm" của docs/team/SUA-PA4-DOT-1.md để mình đi G1–G11 bằng tay. Chỉ ghi kết quả vào checks/, SAR hàng 3, BACKEND §10; không sửa code, test, contract hay seed — nếu một bước lỗi thì dừng và báo. Không đưa secret vào git hay log. Xong thì dọn container theo tên.

- **Follow-ups of 19 December 2026** (Vy's messages, verbatim; times in Vietnam time, read from the session transcript; screenshots not copied):
  - 16:11, the first report: "xong g1-g11 đạt hết"
  - 18:45: "ời quên luôn, hiện tại giờ có vài chỗ là đang để theo gs á, thì mình có cần đổi lại thành giờ hiện tại k á m, hay có cài đặt gì để dễ dàng chuyển đổi qua lại k"
  - 18:49 (two screenshots, customer chat and admin list): "ủa mình đang test g3 với g4 á thì sao mình gửi yêu cầu theo g3 nma g4 k thấy hiện á"
  - 18:51 (screenshot of "Đề xuất đã vô hiệu"): "ủa ý này là sao"
  - 18:53: "cụ thể thông tin thẻ ở đâu với"
  - 18:54: "h9ong phải ý là t đang làm g7 á, t k biết thẻ thanh toán"
  - 18:59: "ê tuấn khi nào đánh dấu việc là hoàn thành á m"
  - 19:04 (screenshots of the payment page and the ZaloPay result): "mình đã nhấn xác nhận hủy r nma vẫn để zalopay sandbox hả m"
  - 19:05: "ủa nma màn đã báo là giao dịch k thnahf công rùi mà m, sao phải chờ nx"
  - 19:07: "ủa sau khi khách gửi lại ảnh cần chỉnh á thì chỗ nào để nv tuấn gửi link ảnh"
  - 19:24: "mình đã test đầy đủ g1-g11 rùi nhé, nếu có gì sai thì bạn báo lại mình"
  - 19:25: "ủa mình gắn link r mà"; then 19:27: "xong hết rùi nha, check lại giúp mình"
  - 19:28 (after pasting the assistant's four steps of option A): "ủa 4 việc này mình làm r mà má, mình làm trên booking ms nhất của Linh đó, làm lại chi nx"
  - 19:30: "xong cái 1 rùi nha"
  - 21:44 (screenshot of `30/30`): "sao nhấn lưu lựa chọn r nma k thanh toán 70% được"
  - 21:46 (after pasting option A again): "mình xonhg r nha"
  - 21:48: "1,xác nhận nhen 2. sẵn sàng"; 21:49: "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại."
  - 21:55: "đề xuất các dòng đi, ủa vy check thì ghi rõ nãy chừ t đã làm gì"
  - 21:56: "mình đã xem trong tài khoản linh rùi nhé"
  - 22:13, after reading `d49df76f` and the draft AI-LOG entry: "1, đã đọc, chốt theo ý bạn / 2, chốt theo đề xuất của bạn / 3, oke giữ hàng 3 = 19"; corrected at 22:13: "3 = 10"
  - 22:17–22:20, on the next task (SAR rows 8–10 and the total) and its order: "cho prompt ở câu 1 được khoog m"; "ủa bth việc chấm điểm sẽ dựa vào rubic r chấm chớ sao là mình prompt r đánh giá điểm được m"; "không phải ý mình là bạn sẽ dựa vào rubic và chấm cho mình chớ đâu phải mình tự ghi điểm vào prompt hiểu k. Nếu bạn thầy các tiêu chí đang thỏa, k sai gì so với rubic thì cứ chấm max điểm mục đó nhé"; "mà sao k làm v7 trc r có đủ ai-log với brief r hẳn chấm á m"
  - 22:22, V7: "l.à sao bạn chạy luôn các mục để thực hiện v7 được không. Sau đó nếu có cần sửa gì thì mình sửa và làm vào ai-log với brief đã dựng luôn k cần tạo entry nữa, entry là giúp làm k xung đột thoi, đợt này chỉ có 1 người làm, k làm cùng lúc"
