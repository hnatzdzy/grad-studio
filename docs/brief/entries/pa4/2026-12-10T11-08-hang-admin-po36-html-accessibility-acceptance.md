### 2026-12-10 11:08 — Hằng — Close the rendered-HTML and accessibility evidence gaps after Admin PO36 integration

Trong lúc chờ Vy chốt expiry và Yến đẩy legacy extras, tôi muốn bạn kiểm phần nghiệm thu còn thiếu của luồng Admin PO36 đã tích hợp. Chỉ thêm harness/bằng chứng/hồ sơ, không sửa UI/source, shared helper hoặc các regression expiry đang chờ.

## Baseline and existing evidence

- Branch `hang/pa4-staff-gallery-api`, HEAD trước brief `bc28d6486f8306400aae2f77ee80c4024e44f146`. Tracked tree/index sạch. Untracked: `client/dist/` và năm file expiry audit (test, fixture, report, AI-LOG10:50 và11:02). Giữ nguyên chúng, không stage/delete/ignore hoặc chạy lẫn các test đỏ này.
- Published Draft #84 ở `a8f6a806da03dff62ba7b2909d19d77fe9c2ae0c`, đã có #86. CI GitHub `48463760866`/`48463755790`: gates SUCCESS, server641/641, backend FAILURE vì PA4 13/14, chỉ gallery.md:442. Hai brief expiry local sau đó chưa push; working-tree expiry tests hiện có hai regression đỏ. Không nhận641/641 là kết quả có các test expiry mới.
- `checks/pr86-admin-po36-integration-20261210.md` và `checks/pr86-integration/` đã có Claude browser18/18, invalidation qua endpoint khách, A1 form có catalogue, pending→API agreement→GS1025, reload, root-font100/200% ở360/768/1280, Tab tới log/PageDown. Không lặp toàn bộ acceptance cũ chỉ để có thêm con số.
- Khoảng trống đã ghi: chưa Nu trên HTML render sau #86, chưa AX tree hoặc Accessibility pane, chưa kiểm đầy đủ focus/keyboard của form, root-font200% không phải browser text-size setting. Harness cũ là script tạm không được giữ. Đóng các khoảng trống có thể kiểm tự động và ghi giới hạn còn lại, không claim human manual acceptance.

## Task

1. Đọc AGENTS.md, report integration/review #86 và code A1 đang có để xác định state/route/control. Kiểm Git và không có trợ lý khác ghi cùng working copy. Không merge, checkout, reset, stash hoặc lấy nhánh khác.
2. Tạo harness có thể chạy lại dưới `checks/`, dùng Node built-ins/CDP hoặc công cụ browser đã có. Tham khảo cách lưu rendered HTML, AX tree và gọi local Nu trong `checks/f9-payment-ui.browser.mjs`; không sửa hoặc chạy lại acceptance F9 đã hoàn tất. Không thêm dependency/download binary/cài Java/browser mới cho lượt này. Dùng profile browser tạm riêng, không sửa profile hay cấu hình browser của người dùng.
3. Dùng Express thật và fixture demo riêng (có thể dùng Hoa/conv-offer-accepted sau fresh seed). Tái lập tối thiểu ba state cần bằng chứng: proposal invalidated qua endpoint khách thật, new proposal pending từ form A1, accepted proposal/booking-created. Phân biệt customer agreement qua API với thao tác từ UI khách. Không gọi gateway/SMTP hoặc giả lập thành công API. Chỉ dựng thêm state cần kiểm, không lặp các phần đã có artifact nếu không liên quan.
4. Xuất HTML **sau render và sau tương tác**, không lấy index.html/source JSX. Chạy local Nu đã có trên các state và narrow-layout tab/menu có markup khác nhau thực sự. Ghi version/hash validator, lệnh và kết quả gốc; lưu JSON validator và HTML cùng state/viewport. Nếu không có validator hoặc lỗi môi trường thì ghi not run, không tạo kết quả0errors giả. Không gửi HTML/auth data lên dịch vụ validator bên ngoài.
5. Thu CDP AX tree để kiểm landmark, heading, accessible name/role, label và disabled reason của Tạo booking. Kiểm lịch sử invalidated/pending/accepted được phân biệt bằng chữ; các field và custom combobox có tên đọc được. AX tree không chứng minh screen-reader announcement, contrast hoặc focus visibility; report phải phân biệt.
6. Kiểm keyboard thực tế trên narrow và desktop: Tab/Shift+Tab tới form, combobox mở/chọn/đóng bằng phím phù hợp, focus trả về hợp lý; chat log có thể nhận focus và cuộn để đọc hết card; focus không nằm sau overlay/header. Chụp focus kèm vị trí hoặc hình học đủ giải thích; computed outline một mình không chứng minh không bị che. Không nhận screenshot đơn lẻ là toàn bộ keyboard audit. Không ép click qua disabled control để hoàn tất flow.
7. Với 200% text, nêu đúng cơ chế. Nếu công cụ hiện có cho phép cấu hình text-size thật trong profile tạm thì kiểm; nếu chỉ root-font hoặc page zoom thì ghi đúng và giữ browser text-size/manual check là pending. Không tái dùng root-font200% rồi đổi tên thành browser setting. Không hứa screen reader thật hoặc người mở DevTools Accessibility pane khi chỉ dùng CDP.
8. Nếu tìm ra HTML/a11y/UI defect, ghi trigger, state, file/dòng source, ảnh/validator/AX evidence và owner. Không tự sửa source Yến/Vy hoặc shared Select/header; soạn yêu cầu phối hợp để tôi gửi. Không mở rộng thành redesign UI. Các nit live-region/container-query đã biết chỉ cần kiểm phần thực tế có thể kết luận, không làm lại feature.

## Environment and limits

- DB duy nhất `127.0.0.1:55437/gradstudio_test`, container `gradstudio-hang-pg17-test`. Kiểm sessions/server trước reset; chạy tuần tự, không reset DB song song với bất kỳ test khác. Random secrets dùng riêng, không in/lưu secret/token/cookie trong artifact.
- Build/UPLOAD_DIR/profile browser dùng absolute temp ngoài repo; chỉ dọn tài nguyên bạn tạo. Giữ `client/dist/` và tất cả file expiry untracked nguyên trạng.
- Không full server/PA4/PA3 lại vì đây là lượt kiểm HTML/accessibility. Không claim CI mới. Không checker change, API/contract/mock/seed source change, no dependency, no agents, no GitHub write/messages, no stage/commit/push.

## Handover

- Lưu harness cùng artifact mới dưới nhóm `checks/pr86-accessibility/` hoặc tên rõ ràng tương đương; không ghi đè artifact integration trước. Harness phải có hướng dẫn lệnh, fixture/reset assumptions và path options để tái chạy, không hardcode secret/profile người dùng.
- Tạo report: gap nào đã kiểm, kết quả thật, findings/owner, gap nào còn pending/manual, giới hạn của mỗi loại bằng chứng, hash/tree. Test cũ, JSON cũ và CI641 là evidence lịch sử riêng, không tính vào checks vừa tự chạy.
- Tự ghi AI-LOG mới theo clock Asia/Saigon; Request chỉ trỏ brief này và commit chứa brief. Không sửa root AI-LOG.md/brief.md, không logs:build, log cũ chỉ dated Update nếu cần.
- Chạy npm run check và kiểm whitespace file mới; bảo đảm năm file expiry giữ nguyên hash/nội dung so đầu lượt. Dừng trước stage/commit, bàn giao diff và đề xuất nhóm file/message tiếng Anh. Nếu có blocker owner, báo bằng chứng và bước phối hợp; không tự triển khai fix.
