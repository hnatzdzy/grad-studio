# Bước C: đo tương phản bằng DevTools (hướng dẫn cho người kiểm tra)

Đây là hướng dẫn và bảng số tham chiếu, **không phải kết quả kiểm tra**. Kết quả do người đo ghi vào `AI-LOG.md` hoặc báo cáo, đánh dấu "người kiểm tra thủ công".

## Cách đo (Chrome)

1. Mở `index.html`, `studio.html`, `booking.html` bằng Chrome, nhấn F12.
2. Tab **Elements**: chọn phần tử chữ cần đo.
3. Khung **Styles**: bấm ô vuông màu cạnh dòng `color:`.
4. Đọc dòng **Contrast ratio**. Hai dấu ✓✓ nghĩa là đạt AA (≥ 4,5:1).
5. Ghi: trang, phần tử, màu chữ, màu nền, con số, đạt/không.
6. Nút disabled (Thanh toán cọc 30%, Xem đường đi) được WCAG miễn trừ; vẫn nên đo và ghi chú.

## Số tham chiếu từ `scripts/check_contrast.py` (script tự đo, không phải người)

| Chữ | Nền | Tỉ lệ | Dùng cho |
| --- | --- | --- | --- |
| #2b2118 | #faf6f0 | 14,63 | chữ chính |
| #2b2118 | #fffdfa | 15,51 | chữ chính trên thẻ |
| #2b2118 | #f1e8dc | 12,99 | chữ chính trên nền be |
| #6d6054 | #faf6f0 | 5,65 | chữ phụ |
| #6d6054 | #f1e8dc | 5,02 | chữ phụ trên nền be |
| #83551f | #faf6f0 | 5,94 | link, nhãn nâu |
| #744d1b | #faf6f0 | 6,92 | link hover |
| #ffffff | #83551f | 6,39 | nút chính |
| #ffffff | #744d1b | 7,45 | nút chính khi hover |
| #ffffff | #2b2118 | 15,75 | ngày được chọn, bước đang ở |
| #7b746d | #fffdf9 | 4,53 | booking: chữ mờ nhất trên thẻ (thứ/ngày chưa chọn, mốc 09:00) |
| #756e67 | #faf6f0 | 4,68 | booking: chữ phụ trên nền trang kem |
| #756e67 | #fffdf9 | 4,94 | booking: câu dẫn |
| #8b7149 | #fffdf9 | 4,54 | booking: chữ vàng |
| #8e6126 | #fffdf9 | 5,32 | booking: caramel (giờ, tiền cọc) |
| #8e6126 | #f4ece3 | 4,62 | booking: icon chụp ảnh trên vòng tròn |
| #365b3c | #e9efdf | 6,58 | thông báo thành công |
| #963c2c | #faeee8 | 6,20 | thông báo xung đột |

Chữ trên ảnh hero được đo từ điểm ảnh thật: `checks/hero-contrast.json` (`scripts/check_hero_contrast.py`).

## Màu của prototype không đạt 4,5:1 (nên booking dùng màu đậm hơn)

Nền thẻ #fffdf9: espresso 35% = 2,12; 40% = 2,41; 45% = 2,74; 55% = 3,64; vàng #c9a46a = 2,30.
Rubric tiêu chí 4 liệt kê "a grey that fails contrast" là lỗi trừ điểm. Dùng đúng màu prototype cho chữ là chấp nhận rủi ro này; chỉ icon, viền, đường nối giữ đúng màu gốc.
