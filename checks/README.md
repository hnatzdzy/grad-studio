# Verification evidence — 04/11/2026

Các bước đã làm bên dưới do **assistant** chạy và đọc kết quả, không phải xác nhận sinh viên đã kiểm tra thủ công.

## Browser, JavaScript off

[browser-results.json](browser-results.json): Chrome **156.0.8078.80**, mở trực tiếp `file://`, JavaScript disabled, viewport 360/768/1280 × 900, device scale factor 1. Có SHA-256 của ba HTML và CSS để phát hiện minh chứng cũ.

| Check | Result |
| --- | --- |
| Số lần chạy | 3 trang × 3 widths = **9/9 đạt** |
| clientWidth | Đúng 360 / 768 / 1280 |
| scrollWidth > clientWidth | **false** cả 9 |
| Phần tử vượt mép phải/trái | **[]** cả 9 |
| Link/button/summary độc lập | Tối thiểu **44 px**; không có mục thấp hơn |
| Chữ hiển thị | Không phần tử chữ nào nhỏ hơn 16 px |
| Heading | Một h1/trang; không nhảy cấp |
| Landmarks | Một header, một main, một footer, hai nav có tên/trang |
| Input/alt/assets | Không thiếu label/alt; ảnh đều tải; click label focus đúng các ô không disabled |
| Link và action | File/fragment đều tồn tại; anchor màn 1 → màn 2 và submit màn 2 → màn 3 được click thật ở cả ba widths |
| Native disclosures | Mở bằng click thật khi JS off, đo lại không overflow; nút thanh toán thật vẫn disabled |

Chín ảnh ở [screenshots/](../screenshots/README.md). Thêm [khoản cọc đang mở ở 360](appointment-payment-360.png). Kiểm tra tự động đo hình học/semantic, assistant còn xem ảnh để nhận ra lỗi trình bày; không coi số đo là bằng chứng đầy đủ cho mọi vấn đề UX.

[first-browser-audit.json](first-browser-audit.json) là kết quả trước sửa: các edge/tap/flow checks đạt, nhưng heuristic overflow của test nhầm default của `img/input` thành wrapper masking. Đã sửa test loại các replaced elements; CSS không có overflow masking. [before-index-768.png](before-index-768.png) và [before-scheduling-1280.png](before-scheduling-1280.png) lưu giao diện trước sửa tablet/font, không phải ảnh cuối để nộp rubric.

## Accessibility and contrast

- [accessibility-index.json](accessibility-index.json), [accessibility-scheduling.json](accessibility-scheduling.json), [accessibility-appointment.json](accessibility-appointment.json): Chrome accessibility tree thật qua CDP. Assistant đã đọc landmarks, heading, textbox names, checkbox và disclosure/button roles. Không giả nhận đã thao tác thủ công DevTools Accessibility pane.
- [contrast-results.json](contrast-results.json): công thức sRGB/WCAG, mọi cặp đo ≥4.5:1. Hero dùng cận dưới trên pixel ảnh trắng và độ đậm overlay nhỏ nhất; gold **4.57:1**, trắng/nút nâu **6.39:1**, chữ phụ/nền kem đậm **4.97:1**.
- Label checkbox makeup bị disabled vì là thông tin cố định; không kỳ vọng label focus một control disabled. Các textbox chỉ đọc vẫn focus bằng label.

## HTML validation — actual File upload

| Page | Text receipt | Screenshot | JSON |
| --- | --- | --- | --- |
| index.html | [txt](validator-index.txt) | [png](validator-index.png) | [json](validator-index.json) |
| scheduling.html | [txt](validator-scheduling.txt) | [png](validator-scheduling.png) | [json](validator-scheduling.json) |
| appointment.html | [txt](validator-appointment.txt) | [png](validator-appointment.png) | [json](validator-appointment.json) |

**0 errors, 0 warnings** trên cả ba trang, với **official Nu Html Checker 26.11.3 (93ef029)**. Đã chọn **File upload** trong UI, đưa đúng HTML vào và lưu ảnh/kết quả thật. Receipt có SHA-256 file. JAR chính thức tải từ `https://github.com/validator/validator/releases/download/latest/vnu.jar`, SHA-1 đã đối chiếu file checksum chính thức: `25a26d6f3eebd99ab5ccac3aaf4f1b254d880bc1`. JAR nằm trong cache ignored, không cần để mở trang và không đóng vào ZIP.

**Giới hạn:** endpoint public `https://validator.w3.org/nu/` bị Cloudflare HTTP 403. [w3c-online-attempt.json](w3c-online-attempt.json) lưu trạng thái/metadata lần thử. Nu mirror trả kết quả HTML nhưng cũ (22.3.8), nên dùng bản official local mới để kiểm tra cuối. Không đổi nhãn local thành public hoặc làm giả ảnh W3C. Tài liệu W3C [hướng dẫn dùng bản Nu riêng](https://validator.w3.org/nu/about.html); [official documentation](https://validator.github.io/validator/) giải thích cùng engine có thể chạy như HTTP service.

## Reproduce the assistant checks

Trang HTML không cần cài gì. Các lệnh dưới chỉ dành cho tạo lại minh chứng, dùng Python Playwright/Chrome đã có trên máy:

```powershell
python -X utf8 scripts/check_browser.py
python -X utf8 scripts/check_contrast.py
```

Nếu có JAR Nu chính thức tại `.pa2-tools/vnu.jar` và Java ≥17, chạy server kiểm tra ở terminal riêng:

```powershell
java -Dnu.validator.servlet.bind-address=127.0.0.1 -cp .pa2-tools/vnu.jar nu.validator.servlet.Main 8888
```

Sau đó:

```powershell
python -X utf8 scripts/check_html.py
python -X utf8 scripts/capture_validator.py
```

`check_html.py --endpoint https://validator.w3.org/nu/?out=json` có thể thử public API; kết quả lỗi không được tính là validation đạt. Chụp public bằng UI là bước nhóm cần làm nếu truy cập được. Dừng server local bằng Ctrl+C sau khi dùng.

## Nhóm cần tự kiểm tra trước khi nộp (chưa đánh dấu đã làm)

1. Mở `index.html`; DevTools → Ctrl+Shift+P → Disable JavaScript → reload. Lần lượt bấm sang studio, tạo booking, mở khoản cọc. Thử Tab/Enter và xem focus, đặc biệt skip link.
2. Ở từng trang, đặt đúng 360/768/1280. Dán lần lượt hai dòng dưới; cần đúng width, `false` và `[]`:

```js
document.documentElement.clientWidth
document.documentElement.scrollWidth > document.documentElement.clientWidth
[...document.querySelectorAll('body *')].filter(e => e.getBoundingClientRect().right > document.documentElement.clientWidth)
```

3. Elements → Accessibility: kiểm tra một h1, heading đúng cấp, header/nav/main/footer, label focus, tên nút/link và alt; mở mọi disclosure để xem thêm nội dung. Dùng color picker kiểm tra chữ/nút ≥4.5:1.
4. Mở `https://validator.w3.org/nu/` → File upload → từng HTML. Cần 0 errors; lưu kết quả public vào `checks/`, ghi ngày/cách làm vào log, không ghi đè dấu vết local thành public.
5. Đối chiếu template Classroom, đọc PROTOTYPE/AI-LOG/self-assessment, cập nhật feedback thực nếu có. Nếu sửa trang, tạo lại screenshot và checks.
6. Commit thay đổi, chạy `scripts/package_submission.py`, kiểm tra ZIP có `.git`, tên tổng điểm khớp và nộp bằng email sinh viên. Assistant chưa thực hiện bước nộp bài.
