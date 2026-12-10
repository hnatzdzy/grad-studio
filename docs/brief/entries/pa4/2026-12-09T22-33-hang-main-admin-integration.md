### 2026-12-09 22:33 — Hằng — Integrate main before the Admin booking branch

Tôi duyệt cho bạn tích hợp local main đã có #78 và #79 vào `hang/pa4-staff-gallery-api`. Lượt này chỉ merge main, kiểm tra và dừng trước commit; chưa merge #77, push hay đổi trạng thái PR. Tôi sẽ review và commit merge main trước khi giao bước #77.

## Mốc và phạm vi

- HEAD trước brief: `258ef32a3c9315d2db092d4d81f355a30e42ee11`. PO36 phía khách đã nối ở `260cad4`; F9 và bằng chứng mới ở `bf99840`, `b5bece1`, `b73bb10`, `258ef32`. Giữ các phần này và fix/test expiry gallery/staff đã có.
- Main vừa kiểm trên GitHub: `4239197898bc8e597bc9faee8e18beb17b60e6e7`. #78 đã merge, head `97b54a53e2efdd45f891fdee798826c593882079`; #79 đã merge, head `51cbde7f9a6f1670d36583da85db93d24b38f53a`.
- #77 đang Draft ở `1f58a9217ded32d50b463cbb2a97bf7bfd116153`, đã thêm PO36/PO39. Chỉ đọc để chuẩn bị bước sau, không merge hoặc sửa file riêng của Yến trong lượt này.
- #84 vẫn Draft ở remote `9a251cf`; các commit local mới chưa push. Không coi kết quả CI remote là kiểm tra cây local này.

## Thực hiện

1. Đọc Git thực tế: branch, HEAD, index, MERGE_HEAD và thay đổi ngoài index. Nếu có công việc khác đang chạy hoặc merge chưa kết thúc thì báo, không reset/abort/stash. `client/dist/` giữ nguyên, không stage/delete/ignore.
2. Fetch để xác minh commit main đã chỉ định và ancestry của #78/#79. Merge đúng `4239197898bc8e597bc9faee8e18beb17b60e6e7` bằng `--no-ff --no-commit`; không tự đổi sang main mới hơn nếu remote đã tiến thêm.
3. Resolve conflict theo ý nghĩa: `server/src/routes/index.js` phải giữ router của cả hai bên và thứ tự mount/auth phù hợp; `server/package.json` và `server/package-lock.json` phải giữ script/dependency của cả hai, gồm nodemailer. Không chọn nguyên một bên hoặc dùng dependency upgrade để né conflict. Báo rõ cách tái tạo lockfile nếu cần; không thêm dependency ngoài những gì main đã mang vào.
4. Giữ nguyên mock PA3 đóng băng và `docs/api/mock/pa3/`. Không thêm metadata PO36 vào mock để giống DTO Admin. DTO khách giữ `invalidationReason` chỉ khi invalidated, không có public `invalidatedAt`. Nếu contract Admin và khách khác nhau thì ghi nhận theo từng API, không ép hai DTO bằng nhau.
5. Không tự sửa shared helper/hook của Vy, phần booking của Yến hoặc workflow để làm gate xanh. Nếu merge làm lộ lỗi mới, ghi bằng chứng và đề xuất owner/phạm vi sửa riêng.

## Kiểm tra và bàn giao

- Chạy tuần tự trên DB test duy nhất `127.0.0.1:55437/gradstudio_test` (`gradstudio-hang-pg17-test`), dừng Express trước tác vụ reset. Không in secret hoặc gọi gateway thật. Nếu dependency thay đổi thì cài theo lockfile trước kiểm tra.
- Chạy `npm run check`, staged/unstaged diff checks, root tests và PA3 preserved contract runner trên mock mới. Dùng runner hiện có; không hạ assertion hay bỏ ví dụ.
- Kiểm tra migration theo cơ chế hiện có; chạy full server suite rồi PA4 contract trên Express với `UPLOAD_DIR` ở temp ngoài repo. Báo theo file/ví dụ, tách phần vừa được main bổ sung với #77 và dependency khác còn thiếu. Không đổi workflow chỉ vì local cần UPLOAD_DIR.
- Nếu client/shared UI có thay đổi từ main, build ra thư mục tuyệt đối ngoài repo và chạy smoke F9 phù hợp. Không lặp toàn bộ browser/W3C chỉ để lấy lại số liệu nếu main không đụng phần đó.
- Đọc head #77 đã chỉ định và ghi kế hoạch tích hợp sau: routes, nguồn `COSTUME_EXTRAS` chung, race endpoint khách/Admin thật, selection/payment race và final-link API. Chưa sửa hoặc chạy thay phần implementation này. Không nhận các race helper/SQL hiện tại là end-to-end Admin.
- Tự ghi entry AI-LOG mới theo giờ Asia/Saigon, để ngoài merge index. Request chỉ trỏ brief này và commit chứa brief. Ghi rõ ai chạy từng kiểm tra; không chép kết quả cũ thành kết quả lượt này.
- Bàn giao: HEAD/MERGE_HEAD, danh sách staged và ngoài index, conflict resolutions, kết quả checks, lỗi chưa xử lý và đề xuất nhóm merge commit/hồ sơ. Dừng trước commit/push và trước merge #77.
