### 2026-12-09 17:32 — Hằng — Integrate the handed-off payment hook and complete the F9 payment UI

Trong lúc PO36 chờ Vy phản hồi nguồn costumeExtras, hoàn thiện F9 theo contract đã có. Không sửa PO36 trong lượt này. Nhánh `hang/pa4-staff-gallery-api`, HEAD trước brief `cc95fc6`; tracked tree/index sạch, chỉ `client/dist/` untracked ở lần kiểm. Luôn kiểm Git thực tế trước làm. Không chạy thêm agent.

## Quyền tích hợp hook phải được Hằng duyệt riêng

Commit Vy đã bàn giao trong tin nhắn: `0d5e3c1d5f803b80bd65bae3558cb1c5e8469600` (Let F9 handle existing payment conflicts without navigation), parent `879c92f` đã có trong nhánh này. Chỉ 3 incoming files: hook `client/src/components/customer/bookings/usePaymentStart.js` và hai entry brief/AI-LOG của Vy. Codex đã đọc commit, kiểm merge-tree trên HEAD hiện tại không conflict; đó không phải merge thật.

Chỉ khi Hằng đã duyệt quyền merge trong tin giao việc: xác minh hash rồi `git merge --no-ff --no-commit 0d5e3c1d5f803b80bd65bae3558cb1c5e8469600`. Không merge tip mới thay hash đã duyệt, không cherry-pick/rebase/reset/abort/stash. Nếu đã có MERGE_HEAD khác, dừng và báo. Giữ incoming 3 files trong index merge, không stage phần F9 tự viết hoặc AI-LOG mới vào đó. Implementation F9 nằm ngoài index; cuối lượt báo staged merge và unstaged F9 riêng. Dừng trước mọi commit/push/PR mutation; Codex sẽ review hai phần và đề xuất merge commit rồi F9 source/hồ sơ tách riêng.

## Hành vi F9 đã chốt

- Dùng `usePaymentStart(valid ? code : null, { navigateOnConflict: false })` của Vy. Không sửa/nhân bản hook hoặc PaymentProviderDialog và không đổi callers K7/K8. Chỉ tích hợp giao diện Hằng với interface đã bàn giao.
- Render PaymentProviderDialog hiện hữu khi payment.choice có dữ liệu và booking đã tải đúng scope. Dữ liệu booking lấy bằng `getBooking` trong `client/src/api/customerBookings.js` (GET customer booking đã công bố); dùng code/shootType/items/remaining thật. Không dùng bookingContext để kéo thêm reminders không cần, không mở gallery DTO, không thêm giá giả hoặc endpoint mới.
- Booking fetch có loading/error/Thử lại và chống double request, AbortController khi leave/change booking/sign-out; chỉ đáp ứng mới nhất của đúng visit/session/code được hiện hoặc mở dialog. Không clear/remount gallery hoặc mất draft/notes chỉ vì booking fetch lỗi. Không mở dialog với booking cũ, không POST khi booking data chưa sẵn sàng.
- Bấm thanh toán mới chỉ khi gallery.canPayRemaining cho phép và draft/notes đã lưu. Mở choice qua hook; chọn provider gửi đúng một POST, cancel/ESC không POST. Double click không tạo thêm attempt. Khi 409 thì stay trang chọn ảnh, hiện nguyên error.message, giữ draft và notes; không auto retry/provider fallback/navigation.
- Nếu error 409 có details.paymentId hợp lệ theo `^pay-[0-9]+$` và expiresAt hợp lệ thì thêm Link nội bộ `/thanh-toan-thu/{paymentId}`. Trang payment có sẵn sẽ GET trạng thái/provider/URL; không điều hướng trực tiếp từ error sang gateway URL. 409 khác hoặc details không hợp lệ chỉ hiện message.
- Nếu gallery.remainingPayments đã phục vụ attempt remaining có status Chờ thanh toán, thay action tạo mới bằng Tiếp tục thanh toán đến route trên. Không dùng browser clock tự expire và không POST mới/đổi cổng khi resume. Pending không khóa selection; giữ R5/save/draft behavior. Chọn pending từ dữ liệu server, không biến canPayRemaining thành bảo đảm POST được chấp nhận. Không để nhánh UI khác (aside/mobile bar) vẫn gọi POST khi đang có pending.
- Nếu cần đọc lại trạng thái, dùng explicit refresh có kiểm soát, không lặp request liên tục hoặc reset draft. Kiểm stale-response guards; không dùng session/logout của cũ để redirect ở view mới. Không mở rộng refactor gallery hook ngoài nhu cầu thật của Hằng.

## File dự kiến và giới hạn

`client/src/pages/customer/ChoosePhotosPage.jsx`, `client/src/components/customer/gallery/ChoosePhotosView.jsx`, CSS F9 nếu cần và hook/utility **riêng F9 của Hằng** cho booking context nếu hợp lý. Reuse API client/getBooking và dialog sẵn có. Không sửa shared hooks/helpers, F7 dialog/CSS của Vy, server, contract, mock, seed, workflow hoặc package dependencies. Dialog import BookingParts đã tải f7.css; kiểm styling thực tế, không nhân bản dialog để tránh ownership.

Đọc `docs/api/gallery.md` (When the 70% can be paid), `payments.md`, `bookings-customer.md`, audit `checks/pa4-f9-payment-audit-20261209.md` và useGallery/sessionScope trước sửa. Các đoạn audit cũ nói hook chưa có option chỉ là lịch sử; commit Vy mới đã cung cấp option.

## Kiểm tra cần hoàn tất

- Chạy npm run check, cả staged/unstaged diff check và client build ra absolute temp ngoài repo. Không ghi client/dist/, không stage/delete/ignore thư mục đó, không thêm dependency/test runner.
- Browser/harness hiện có: dialog, booking fetch loading/error/retry, cancel/ESC, pending resume không POST, 409 giữ page/draft/notes + đúng message/link, invalid details, double click một POST, route/session change với delayed response; F7 default vẫn navigate trên PO37 conflict. Ghi rõ dùng simulated HTTP hay Express thật, không biến harness thành live gateway acceptance.
- Kiểm 360/768/1280, direct route/reload, keyboard focus/trap/return focus của dialog, target 44px, không overflow; desktop aside và mobile sticky bar nhất quán. Không nhận toàn bộ browser acceptance xong nếu chỉ kiểm harness.
- Không gọi gateway thật. Với Express chỉ dùng DB test `127.0.0.1:55437/gradstudio_test`, fake merchant/secrets và fixture cô lập; DB tasks/reset chạy tuần tự. Có thể chặn external navigation trong harness để kiểm target thay vì truy cập gateway thật. Không sửa seed chung để tiện test.
- Không chạy full server/PA4 chỉ để lặp khi chỉ UI/hook handoff thay đổi. Baseline PO36 vẫn còn 24 failures do chưa wiring; không gọi chúng là F9 regressions hay fake suite green. Nêu đúng hạn chế gallery/payments expiry và Admin dependencies còn tồn tại, không sửa sang scope đó.

## Hồ sơ và điểm dừng

Tự ghi AI-LOG mới theo clock Asia/Saigon, ngoài index merge. Request chỉ dẫn brief path và commit nhận được, không nêu ai soạn brief. Ghi đúng checks mình chạy vs Vy/Codex/GitHub, hash hook, HEAD/MERGE_HEAD, staged vs unstaged paths, checks/browser evidence và limitations thật. Có thể ghi report UI trong checks nếu cần bằng chứng, không root logs/brief hoặc logs:build.

Dừng trước stage phần F9, commit/push hoặc cập nhật PR. Bàn giao để Codex review index merge 3 incoming files, F9 diff độc lập và test evidence trước khi đề xuất các commit riêng.
