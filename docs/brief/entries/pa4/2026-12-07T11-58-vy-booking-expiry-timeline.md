### 2026-12-07 11:58 — Vy — Fix expired checkout and single-booking timelines

Tool: OpenAI Codex (GPT-6.1).

> check mình những lỗi sau
> 1. khi đã hết hạn thanh toán thì báo ngoài màn hình rồi cho khách chọn thanh toán lại chớ sao lại có button "Tiếp tục thanh toán"
> 2. Khi khách chỉ có 1 booking trong 1 ngày thì nhớ hiện ra khung thời gian, chớ k phải để tên booking r cho đổ xuống nhen, giống bên PA3
> 3. ủa đúng rubic là để makeup hay trang điểm. Kiểm tra cho đúng. bên pa3 lúc làm có gạch cái thời gian k phù hợp như trong hình 3 k. Nếu có thì sửa giống PA3 nhen

Record the VNPay real gateway deadline and recover it from existing persisted checkout URLs, so the fixed October APP_NOW cannot keep an expired December gateway attempt open. Read payment state on the appointment screen while pending and after returning to the tab; display the server's expiry result and allow a new checkout. Keep all payment status decisions on the server. Use a direct timeline for a single booking in the selected day, retaining the collapsed selectable list for multiple bookings. The submitted PA#3 BookingParts timeline has no cancelled 09:00 entry; PO decision 33 makes that entry optional. Keep Trang điểm and actual API milestones, without inventing historical data. No endpoint or response shape changes, teammate changes or dependencies.
