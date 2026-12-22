# client/src/assets/home/

Decorative photos for the F1 home page (K1): the hero slideshow, the photo strip (*Thư viện ảnh*), the grid of faces (*Những gương mặt*) and the falling yearbook polaroids (*Cả lớp, một khung hình*). Prepared on 2026-11-28 for `hang/f1-catalogue`. Since the F1 implementation (2026-11-28) they are imported through `client/src/components/catalogue/homeAssets.js` (hero, gallery, faces, polaroids) with the alts of the table below (`homeAlt.js`).

They are decoration, not catalogue data. The covers and sample photos of services and packages are not here: they come from the API as root-relative URLs (`docs/api/catalogue.md`, *Photo*). A component must not import a file of this folder to show a service or a package.

## Where the files come from

The design source is the full Figma Make export that Hằng downloaded on 2026-11-28 as `figma-make-full.zip` and unpacked next to this repository as `figma-make-full-20261128/` (outside the repository, not changed). In that export each photo is a JPEG data URI in a module of `src/data/customer/`. Each file here is the base64 of one data URI decoded to bytes, **unchanged**: no resize, no crop, no re-compression, no metadata added or removed (the export's JPEGs carry no Exif). The crop and position the export applies in CSS (`object-position`, the five light zooms of `Illustration`) are layout, to be rebuilt in CSS, and are not baked into the files. Gemini's ✦ mark in the bottom-right corner of the AI images is kept, because the bytes are unchanged.

- **Gemini (AI):** 89 files. Nguyễn Thị Trúc Hằng made them with Google Gemini for the team's prototype, from the prompts in `figma-make/PROMPT_GEMINI_ANH.md` of her workspace (outside this repository); the originals are in `figma-make/anh-gemini/` there. They are not photos of real people or of the studio's customers. The export records no licence or terms of use for them, and none is claimed here: they are not CC0 and not "free". Whether the course or Google's terms allow them in the hand-in is not verified.
- **Wikimedia Commons:** 1 file, `bouquet.jpg`, from `PHOTO_CREDITS` of the export's `photos.ts`: *Bridal bouquet (Unsplash).jpg*, Tamara Menzi, CC0 1.0, <https://commons.wikimedia.org/wiki/File:Bridal_bouquet_(Unsplash).jpg>. It is the same source photo as `mock/public/catalogue/bo-hoa.jpg`, resized differently by the export.

Not taken, on purpose:

- `xem-truoc-1` … `xem-truoc-16`: `xem-truoc-1` … `-12` are the private GS-1020 previews of the mock (`mock/data/previews/README.md`), and the whole set shows that private shoot.
- `linh-1` … `linh-25`: Linh's own shoot.
- The catalogue photos (the `photosK3.ts` covers and the K3 samples): they are served by the mock from `mock/public/catalogue/` and reach the screens through the catalogue API, not from this folder; see *Catalogue photos* below.
- The other 90 images of the export that no F1 block needs.

## How to use them (rules for the implementation)

- The pages that show AI people keep the export's notes next to them: *Thư viện ảnh* says `Ảnh minh họa cho từng loại buổi chụp, tạo bằng AI, không phải ảnh khách thật.`; the FacesGrid section (since the 2026-11-28 correction titled *Ảnh minh họa* / *Những khung hình minh họa phong cách GradStudio*, no longer *Khách đã ghé* / *Những gương mặt đã ghé GradStudio*, so it does not present the AI people as visitors) says `Chân dung và đồ vật trong lưới do AI tạo để minh họa phong cách chụp, không phải khách của studio. Ô chữ viết tắt là người đã gửi đánh giá ở mục Khách hàng nói gì, không kèm ảnh.` and each portrait's caption is `Ảnh minh họa, tạo bằng AI`.
- An AI portrait never carries a reviewer's name and is never an avatar of a review. Reviews come from `GET /api/catalogue` (`reviews[]`) and show the author's initials.
- Each `<img>` takes the alt from the last column of the table; the alt can be shortened but must still describe the photo.

## Files

`Blocks`: `hero` HeroSlideshow, `gallery` the photo strip, `faces` FacesGrid, `yearbook` YearbookGravity. 90 files, 3218.2 KB in all. Every file was decoded with Pillow (`verify()` and `load()`, all JPEG, none failed), and all 90 were looked at in contact sheets; `couple-mm-2`, `ky-yeu-class-3` and `grad-ceremony-1` were also looked at full size (clothed people, the blackboard has no readable words). No file shows text, a logo or a real person's face.

| File | Export module, key | Source | Author, licence | Blocks | Pixels | KB | SHA-256 (first 12) | Alt in the export |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `bouquet.jpg` | `photos.ts`, `bouquet` | Wikimedia Commons | Tamara Menzi, CC0 1.0 (`PHOTO_CREDITS`) | yearbook | 900 × 600 | 63.6 | `f68377040c50` | Bó hoa cầm trên tay |
| `couple-ff-1.jpg` | `photosC.ts`, `couple-ff-1` | Gemini (AI) | Not recorded | gallery | 520 × 520 | 41.6 | `899bececa1d3` | Cô gái cõng bạn gái ôm bó hoa trên đồng cỏ nắng |
| `couple-ff-2.jpg` | `photosC.ts`, `couple-ff-2` | Gemini (AI) | Not recorded | gallery | 520 × 520 | 27.0 | `69567608f7bd` | Hai cô gái áp má nhau, tay tạo hình trái tim |
| `couple-ff-3.jpg` | `photosC.ts`, `couple-ff-3` | Gemini (AI) | Not recorded | gallery | 520 × 520 | 28.0 | `703397a50c3c` | Hai cô gái nằm trên đồi cỏ lúc chạng vạng, giơ tay lên trời |
| `couple-mf-1.jpg` | `photosC.ts`, `couple-mf-1` | Gemini (AI) | Not recorded | gallery | 520 × 520 | 34.0 | `37bb875e2ba5` | Chàng trai ôm bạn gái từ phía sau trên đồi cỏ xanh |
| `couple-mf-2.jpg` | `photosC.ts`, `couple-mf-2` | Gemini (AI) | Not recorded | gallery | 520 × 520 | 59.0 | `7e52566c575e` | Đôi bạn trẻ nằm ngược đầu nhau trên đồng hoa dại, chụp từ trên cao |
| `couple-mf-3.jpg` | `photosC.ts`, `couple-mf-3` | Gemini (AI) | Not recorded | gallery | 520 × 520 | 37.9 | `a6e8cf4b5f9f` | Đôi bạn trẻ đứng giữa cánh đồng hoa trắng lúc hoàng hôn |
| `couple-mf-4.jpg` | `photosC.ts`, `couple-mf-4` | Gemini (AI) | Not recorded | gallery | 520 × 520 | 23.7 | `8ca5a6cf8fb4` | Đôi bạn trẻ mặc đồ tối màu, mỗi người cầm bông lan che một mắt |
| `couple-mf-5.jpg` | `photosC.ts`, `couple-mf-5` | Gemini (AI) | Not recorded | gallery | 520 × 520 | 16.6 | `402e0fd904e4` | Đôi bạn trẻ mặc đồ đen ngồi tựa lưng nhau trên nền trắng |
| `couple-mf-6.jpg` | `photosC.ts`, `couple-mf-6` | Gemini (AI) | Not recorded | gallery | 520 × 520 | 30.9 | `7841411cdc9c` | Đôi bạn trẻ ngồi cạnh tường đá, mỗi người ngậm một bông cúc vàng |
| `couple-mm-2.jpg` | `photosC.ts`, `couple-mm-2` | Gemini (AI) | Not recorded | gallery | 520 × 520 | 26.1 | `bc93c75b0620` | Hai chàng trai nằm ngược đầu nhau, nắm tay, chụp từ trên cao |
| `couple-mm-3.jpg` | `photosC.ts`, `couple-mm-3` | Gemini (AI) | Not recorded | gallery | 520 × 520 | 29.5 | `b41c9a86981a` | Hai chàng trai nắm tay đi trên đồi cỏ lúc hoàng hôn |
| `dich-vu-chan-dung.jpg` | `photosA.ts`, `dich-vu-chan-dung` | Gemini (AI) | Not recorded | faces, yearbook | 451 × 560 | 25.2 | `63c71ad01efe` | Hậu trường buổi chụp chân dung, tay thợ ảnh cầm máy |
| `dich-vu-ky-yeu.jpg` | `photosA.ts`, `dich-vu-ky-yeu` | Gemini (AI) | Not recorded | yearbook | 451 × 560 | 55.4 | `296e3da8113c` | Cả lớp mặc áo dài trắng ngồi trên bậc thềm sân trường, nhìn từ sau |
| `dich-vu-tot-nghiep.jpg` | `photosA.ts`, `dich-vu-tot-nghiep` | Gemini (AI) | Not recorded | yearbook | 451 × 560 | 35.9 | `40742ba7de1f` | Tân cử nhân nhìn từ sau lưng đi trên lối đi rợp cây trong trường |
| `family-1.jpg` | `photosC.ts`, `family-1` | Gemini (AI) | Not recorded | gallery | 520 × 520 | 17.7 | `302382bd2284` | Gia đình ba người mặc áo đen quần trắng ngồi chống cằm trước phông trắng |
| `family-2.jpg` | `photosC.ts`, `family-2` | Gemini (AI) | Not recorded | gallery | 520 × 520 | 21.0 | `c88b78e7dd14` | Bố mẹ và con gái nằm chụm đầu trên sàn trắng, chụp từ trên cao |
| `family-4.jpg` | `photosC.ts`, `family-4` | Gemini (AI) | Not recorded | gallery | 520 × 520 | 38.9 | `325ed4782bd5` | Bố mẹ ôm em bé ở giữa, hai tay tạo hình trái tim |
| `family-5.jpg` | `photosC.ts`, `family-5` | Gemini (AI) | Not recorded | gallery | 520 × 520 | 26.5 | `fed32a2eddea` | Gia đình năm người mặc đồ đen trang trọng trong studio |
| `family-6.jpg` | `photosC.ts`, `family-6` | Gemini (AI) | Not recorded | gallery | 520 × 520 | 13.2 | `582c2e7a13f5` | Em bé mặc đồ trắng được nâng bay, với tay lấy gấu bông |
| `family-pet-1.jpg` | `photosC.ts`, `family-pet-1` | Gemini (AI) | Not recorded | gallery | 520 × 520 | 28.3 | `b89608b340c6` | Cận mặt hai vợ chồng kẹp giữa chú mèo Xiêm mắt xanh |
| `family-pet-2.jpg` | `photosC.ts`, `family-pet-2` | Gemini (AI) | Not recorded | gallery | 520 × 520 | 25.3 | `3ca6bee83b0d` | Hai vợ chồng ló vào khung hình cười, bế chú chó trắng |
| `family-pet-3.jpg` | `photosC.ts`, `family-pet-3` | Gemini (AI) | Not recorded | gallery | 520 × 520 | 26.8 | `11865006a7f5` | Hai vợ chồng ngồi sàn nhà, chú chó lông vàng cười phía trước |
| `family-pet-4.jpg` | `photosC.ts`, `family-pet-4` | Gemini (AI) | Not recorded | gallery | 520 × 520 | 28.0 | `9c96b97072e5` | Tay vợ chồng đặt chồng lên nhau trên bàn gỗ, chân mèo đặt lên trên |
| `family-pet-5.jpg` | `photosC.ts`, `family-pet-5` | Gemini (AI) | Not recorded | gallery | 520 × 520 | 23.8 | `7785bc9350f6` | Hai vợ chồng chạm trán nhau, chú mèo tam thể ngồi giữa |
| `family-pet-6.jpg` | `photosC.ts`, `family-pet-6` | Gemini (AI) | Not recorded | gallery | 520 × 520 | 29.8 | `ddf8e896300c` | Bố mẹ hôn nhau phía trên em bé mặc yếm bò |
| `gallery-tot-nghiep-4.jpg` | `photosE.ts`, `gallery-tot-nghiep-4` | Gemini (AI) | Not recorded | yearbook | 520 × 388 | 30.9 | `60829105adc2` | Mũ tốt nghiệp, bằng buộc ruy băng đỏ và bó hoa trên bàn gỗ trắng |
| `goi-ao-cu-nhan.jpg` | `photosA.ts`, `goi-ao-cu-nhan` | Gemini (AI) | Not recorded | faces | 560 × 418 | 27.7 | `1f39181c0c76` | Áo cử nhân treo trên giá gỗ trong phòng thay đồ của studio |
| `goi-hoa.jpg` | `photosA.ts`, `goi-hoa` | Gemini (AI) | Not recorded | faces, yearbook | 560 × 418 | 29.2 | `e3a78c21a212` | Tay cầm bó hướng dương và hoa hồng trắng gói giấy kraft |
| `goi-mu.jpg` | `photosA.ts`, `goi-mu` | Gemini (AI) | Not recorded | faces, yearbook | 560 × 418 | 20.3 | `2d3da7c8517c` | Mũ tốt nghiệp đen có tua vàng đặt trên áo cử nhân gấp |
| `goi-polaroid.jpg` | `photosA.ts`, `goi-polaroid` | Gemini (AI) | Not recorded | faces | 560 × 418 | 41.7 | `35b7f9d97d71` | Ảnh lấy liền rải trên khăn vải kem, cạnh máy ảnh phim và hoa khô |
| `goi-studio.jpg` | `photosA.ts`, `goi-studio` | Gemini (AI) | Not recorded | yearbook | 560 × 418 | 30.0 | `e3e87cb0171d` | Phông chụp kem, ghế gỗ và bình cỏ lau chuẩn bị cho buổi chụp tốt nghiệp |
| `grad-ceremony-1.jpg` | `photosC.ts`, `grad-ceremony-1` | Gemini (AI) | Not recorded | gallery | 520 × 520 | 31.2 | `8101f2102d84` | Tân cử nhân nữ ngước lên giữa biển mũ tốt nghiệp trong lễ trao bằng |
| `grad-ceremony-2.jpg` | `photosC.ts`, `grad-ceremony-2` | Gemini (AI) | Not recorded | gallery | 520 × 520 | 38.4 | `ade4ea44237b` | Tân cử nhân nam ngước lên cười giữa hàng ghế đội mũ tốt nghiệp |
| `grad-ceremony-3.jpg` | `photosC.ts`, `grad-ceremony-3` | Gemini (AI) | Not recorded | gallery | 520 × 520 | 16.9 | `a878e783cbc1` | Cô gái mặc áo cử nhân ngồi một mình trong hội trường, ôm bó hoa |
| `grad-ceremony-4.jpg` | `photosC.ts`, `grad-ceremony-4` | Gemini (AI) | Not recorded | gallery | 520 × 520 | 39.1 | `6f045e01f8a2` | Tân cử nhân bước lên nhận bằng trong hội trường lớn |
| `grad-creative-1.jpg` | `photosC.ts`, `grad-creative-1` | Gemini (AI) | Not recorded | gallery | 520 × 520 | 31.7 | `d00a706506a0` | Cô gái mặc áo cử nhân ngồi trên bậc thang, giấy tờ bay quanh |
| `grad-creative-2.jpg` | `photosC.ts`, `grad-creative-2` | Gemini (AI) | Not recorded | gallery | 520 × 520 | 27.4 | `b894fba2cd47` | Nhóm bạn mặc áo cử nhân tung mũ lên trời xanh |
| `grad-creative-3.jpg` | `photosC.ts`, `grad-creative-3` | Gemini (AI) | Not recorded | gallery | 520 × 520 | 62.8 | `c110382ccf9b` | Áo cử nhân, mũ, bằng và bó hoa xếp trên bãi cỏ như người đang nằm |
| `grad-creative-4.jpg` | `photosC.ts`, `grad-creative-4` | Gemini (AI) | Not recorded | gallery | 520 × 520 | 29.4 | `ccc60203e13b` | Tân cử nhân cầm máy ảnh lấy liền che một bên mặt, cười |
| `grad-family-1.jpg` | `photosC.ts`, `grad-family-1` | Gemini (AI) | Not recorded | gallery | 520 × 520 | 26.6 | `5ff3e2ae1357` | Tân cử nhân đứng giữa hành lang, bố mẹ đứng hai bên nhìn con |
| `grad-family-2.jpg` | `photosC.ts`, `grad-family-2` | Gemini (AI) | Not recorded | gallery | 520 × 520 | 44.9 | `f246806ee6b0` | Bố bế bổng con trai mặc áo cử nhân, mẹ cầm hoa hướng dương cười |
| `grad-family-3.jpg` | `photosC.ts`, `grad-family-3` | Gemini (AI) | Not recorded | gallery | 520 × 520 | 19.6 | `11895f10f939` | Hai bàn tay bố mẹ đặt mũ tốt nghiệp lên đầu con gái |
| `grad-family-4.jpg` | `photosC.ts`, `grad-family-4` | Gemini (AI) | Not recorded | gallery | 520 × 520 | 18.7 | `5259447dbd0c` | Bóng tân cử nhân giơ cao bằng trước hoàng hôn |
| `hero-1.jpg` | `photosHero.ts`, `hero-1` | Gemini (AI) | Not recorded | hero, yearbook | 1280 × 714 | 106.0 | `92330ced52b3` | Phòng chụp studio vắng với hai đèn softbox, phông kem và máy ảnh trên chân máy |
| `hero-2.jpg` | `photosHero.ts`, `hero-2` | Gemini (AI) | Not recorded | hero | 1280 × 714 | 145.4 | `435e1c74b685` | Các tân cử nhân nhìn từ sau lưng tung mũ lên trời trong nắng chiều |
| `hero-3.jpg` | `photosHero.ts`, `hero-3` | Gemini (AI) | Not recorded | hero, yearbook | 1280 × 714 | 76.0 | `4aef2c90a3a7` | Mũ tốt nghiệp, bằng cuộn buộc nơ và bó hoa trên bàn gỗ |
| `hero-4.jpg` | `photosHero.ts`, `hero-4` | Gemini (AI) | Not recorded | hero | 1280 × 714 | 72.8 | `fed9f6197f56` | Tân cử nhân cười, cầm bằng tốt nghiệp trong sân trường |
| `hero-5.jpg` | `photosHero.ts`, `hero-5` | Gemini (AI) | Not recorded | hero | 1280 × 714 | 117.4 | `5cdc5624e54b` | Nhóm bạn mặc áo cử nhân cười và ôm nhau trên bậc thềm trường |
| `ky-yeu-class-1.jpg` | `photosC.ts`, `ky-yeu-class-1` | Gemini (AI) | Not recorded | gallery | 520 × 520 | 33.1 | `a3315da88340` | Bốn bạn nữ ngồi trên bàn học trong lớp đầy nắng |
| `ky-yeu-class-2.jpg` | `photosC.ts`, `ky-yeu-class-2` | Gemini (AI) | Not recorded | gallery | 520 × 520 | 37.0 | `60162f57e20e` | Nhóm bạn quây quanh bàn học cười đùa, một bạn gục đầu ngủ |
| `ky-yeu-class-3.jpg` | `photosC.ts`, `ky-yeu-class-3` | Gemini (AI) | Not recorded | gallery | 520 × 520 | 36.5 | `8f5e39ae3b74` | Bốn bạn nữ ngồi bàn đầu, máy bay giấy bay trước bảng xanh |
| `ky-yeu-class-4.jpg` | `photosC.ts`, `ky-yeu-class-4` | Gemini (AI) | Not recorded | gallery | 520 × 520 | 33.8 | `e66656ee4141` | Bạn nam áo trắng ngồi một mình bên cửa sổ lớp học |
| `ky-yeu-outdoor-1.jpg` | `photosC.ts`, `ky-yeu-outdoor-1` | Gemini (AI) | Not recorded | gallery | 520 × 520 | 33.7 | `5e47e5e8cb7c` | Bốn bạn nữ mặc áo cử nhân chụm đầu nhìn xuống máy ảnh, nền trời xanh |
| `ky-yeu-outdoor-2.jpg` | `photosC.ts`, `ky-yeu-outdoor-2` | Gemini (AI) | Not recorded | gallery | 520 × 520 | 59.5 | `b2f88ea1c45e` | Cả lớp áo trắng tạo dáng dưới cây phượng đỏ ở sân trường |
| `ky-yeu-outdoor-3.jpg` | `photosC.ts`, `ky-yeu-outdoor-3` | Gemini (AI) | Not recorded | gallery | 520 × 520 | 49.6 | `6880a6251f7d` | Các bạn áo dài trắng cầm bóng bay chạy trên bãi cỏ |
| `ky-yeu-outdoor-4.jpg` | `photosC.ts`, `ky-yeu-outdoor-4` | Gemini (AI) | Not recorded | gallery | 520 × 520 | 50.0 | `50dfa98c1ef2` | Cả lớp áo thun kem nằm thành vòng tròn trên bãi cỏ, chụp từ trên cao |
| `ky-yeu-stair-1.jpg` | `photosC.ts`, `ky-yeu-stair-1` | Gemini (AI) | Not recorded | gallery | 520 × 520 | 40.6 | `186babb100e6` | Cả lớp áo trắng ngồi kín bậc cầu thang trường, nhìn từ trên xuống |
| `ky-yeu-stair-2.jpg` | `photosC.ts`, `ky-yeu-stair-2` | Gemini (AI) | Not recorded | gallery | 520 × 520 | 33.0 | `b4c6dc830cbf` | Các bạn nữ áo trắng đứng nối nhau trên cầu thang, ngước lên cười |
| `ky-yeu-stair-3.jpg` | `photosC.ts`, `ky-yeu-stair-3` | Gemini (AI) | Not recorded | gallery | 520 × 520 | 39.0 | `3273c6b455aa` | Nhìn qua khung cửa sổ vàng xuống sân trường, cả lớp xếp hàng bên dưới |
| `ky-yeu-stair-4.jpg` | `photosC.ts`, `ky-yeu-stair-4` | Gemini (AI) | Not recorded | gallery | 520 × 520 | 41.1 | `3984391f4142` | Năm bạn áo trắng khoác vai nhau đi dọc hành lang trường |
| `mat-1.jpg` | `photosB.ts`, `mat-1` | Gemini (AI) | Not recorded | faces | 560 × 560 | 25.7 | `be9f4e6ee4af` | Chân dung cô gái mặc áo cử nhân trước phông kem |
| `mat-10.jpg` | `photosE.ts`, `mat-10` | Gemini (AI) | Not recorded | faces | 520 × 520 | 43.7 | `f32f49dfa20f` | Chàng trai mặc áo cử nhân cầm bằng dưới gốc cây đa |
| `mat-11.jpg` | `photosE.ts`, `mat-11` | Gemini (AI) | Not recorded | faces | 520 × 520 | 30.0 | `979e102bacea` | Chị mặc sơ mi kem ngồi bàn làm việc, ảnh chân dung hồ sơ |
| `mat-12.jpg` | `photosE.ts`, `mat-12` | Gemini (AI) | Not recorded | faces | 520 × 520 | 48.7 | `0dae48c5ad1d` | Ba bạn mặc áo cử nhân ngồi trên cỏ cười nói |
| `mat-13.jpg` | `photosE.ts`, `mat-13` | Gemini (AI) | Not recorded | faces | 520 × 520 | 15.4 | `509a4b6eaee0` | Chân dung chàng trai mặc sơ mi trắng cười, nền kem |
| `mat-14.jpg` | `photosE.ts`, `mat-14` | Gemini (AI) | Not recorded | faces | 520 × 520 | 42.6 | `6e8427819666` | Cô gái mặc áo dài trắng ngồi ghế đá dưới giàn hoa giấy |
| `mat-2.jpg` | `photosB.ts`, `mat-2` | Gemini (AI) | Not recorded | faces | 560 × 560 | 31.7 | `64605038d273` | Chàng trai mặc áo cử nhân cười, cầm mũ trên tay |
| `mat-3.jpg` | `photosB.ts`, `mat-3` | Gemini (AI) | Not recorded | faces | 560 × 560 | 34.3 | `c3a3fc86e227` | Cô gái mặc áo dài trắng ôm bó hoa ly ở hành lang trường |
| `mat-4.jpg` | `photosB.ts`, `mat-4` | Gemini (AI) | Not recorded | faces | 560 × 560 | 25.1 | `73e6607319ce` | Ảnh chân dung làm hồ sơ, cô gái mặc áo blazer be |
| `mat-5.jpg` | `photosB.ts`, `mat-5` | Gemini (AI) | Not recorded | faces | 560 × 560 | 19.3 | `1cd1bf914a90` | Ảnh chân dung làm hồ sơ, chàng trai mặc vest xanh |
| `mat-6.jpg` | `photosB.ts`, `mat-6` | Gemini (AI) | Not recorded | faces | 560 × 560 | 38.2 | `7ddb695f9202` | Hai bạn nữ mặc áo cử nhân áp má cười, ôm hoa hướng dương |
| `mat-7.jpg` | `photosB.ts`, `mat-7` | Gemini (AI) | Not recorded | faces | 560 × 560 | 38.3 | `c24809f28e4a` | Chàng trai đeo kính mặc áo cử nhân ôm bằng trước giá sách |
| `mat-8.jpg` | `photosB.ts`, `mat-8` | Gemini (AI) | Not recorded | faces | 560 × 560 | 19.1 | `9c2fdcb00072` | Cô gái mặc áo cử nhân tung mũ và nhìn lên trời |
| `mau-ky-yeu-1.jpg` | `photosA.ts`, `mau-ky-yeu-1` | Gemini (AI) | Not recorded | yearbook | 560 × 418 | 50.4 | `4ac04b4851ac` | Cả lớp mặc áo thun kem giơ tay reo hò trên bãi cỏ |
| `mau-ky-yeu-2.jpg` | `photosA.ts`, `mau-ky-yeu-2` | Gemini (AI) | Not recorded | yearbook | 560 × 418 | 53.0 | `13f88a905169` | Các bạn mặc áo dài trắng tung giấy màu trong sân trường |
| `phu-kien-hoa-mai.jpg` | `photosE.ts`, `phu-kien-hoa-mai` | Gemini (AI) | Not recorded | yearbook | 520 × 520 | 29.5 | `5e0690e2f0bd` | Bó hoa mai vàng và baby trắng gói giấy kraft trên áo cử nhân |
| `portrait-f-1.jpg` | `photosC.ts`, `portrait-f-1` | Gemini (AI) | Not recorded | gallery | 520 × 520 | 23.3 | `fab1cec97031` | Chân dung cô gái tóc ngắn cài hoa cúc, tay chống cằm |
| `portrait-f-2.jpg` | `photosC.ts`, `portrait-f-2` | Gemini (AI) | Not recorded | gallery | 520 × 520 | 22.4 | `961cc7198521` | Chân dung cô gái tóc buộc thấp, má hồng, nhìn nghiêng |
| `portrait-f-3.jpg` | `photosC.ts`, `portrait-f-3` | Gemini (AI) | Not recorded | gallery | 520 × 520 | 20.8 | `f3cbdfc9de5b` | Chân dung cô gái búi tóc rối, áp hai tay lên má cười |
| `portrait-f-4.jpg` | `photosC.ts`, `portrait-f-4` | Gemini (AI) | Not recorded | gallery | 520 × 520 | 21.4 | `b20639f3a037` | Cô gái tóc mái bằng đeo tai nghe trắng, mặc đồng phục |
| `portrait-f-5.jpg` | `photosC.ts`, `portrait-f-5` | Gemini (AI) | Not recorded | gallery | 520 × 520 | 23.2 | `7a4752542c74` | Cô gái mặc vest đen ngồi cạnh chú mèo xám lông dài |
| `portrait-f-6.jpg` | `photosC.ts`, `portrait-f-6` | Gemini (AI) | Not recorded | gallery | 520 × 520 | 20.9 | `87be65c88d56` | Cô gái búi tóc cao tì cằm lên tay, cạnh chú mèo đen nhỏ |
| `portrait-m-1.jpg` | `photosC.ts`, `portrait-m-1` | Gemini (AI) | Not recorded | gallery | 520 × 520 | 17.3 | `e84ef64fea82` | Ảnh chân dung chàng trai mặc vest đen, cà vạt, nền xám |
| `portrait-m-2.jpg` | `photosC.ts`, `portrait-m-2` | Gemini (AI) | Not recorded | gallery | 520 × 520 | 22.0 | `8998817d5620` | Chàng trai tóc mái cầm lát bánh mì vẽ hình trái tim che miệng |
| `portrait-m-3.jpg` | `photosC.ts`, `portrait-m-3` | Gemini (AI) | Not recorded | gallery | 520 × 520 | 22.2 | `9fabc9acdc27` | Chàng trai mặc vest che đầu bằng tờ báo, cười tinh nghịch |
| `portrait-m-4.jpg` | `photosC.ts`, `portrait-m-4` | Gemini (AI) | Not recorded | gallery | 520 × 520 | 14.1 | `a269e997f8b8` | Chân dung đen trắng chàng trai mặc vest, tay chạm thái dương |
| `portrait-m-5.jpg` | `photosC.ts`, `portrait-m-5` | Gemini (AI) | Not recorded | gallery | 520 × 520 | 26.2 | `44a039e7ea6d` | Chàng trai mặc áo len kem ôm chú mèo cam |
| `portrait-m-6.jpg` | `photosC.ts`, `portrait-m-6` | Gemini (AI) | Not recorded | gallery | 520 × 520 | 28.5 | `7d2918279711` | Cận mặt chàng trai cạnh chú mèo đen mắt xanh lá |
| `thiet-bi-1.jpg` | `photosE.ts`, `thiet-bi-1` | Gemini (AI) | Not recorded | yearbook | 520 × 520 | 26.2 | `839ff49f3b24` | Máy ảnh gắn ống kính chân dung đặt trên khăn vải kem |

## Replacements in the yearbook polaroids

The export's `YearbookGravity` draws 18 polaroids through `Illustration` with the motifs `cap`, `flower`, `frame`, `camera` in turn; the photo is picked by the motif's rotation in `MOTIF_PHOTOS`. Worked out from the source, four cards show GS-1020 previews. The block keeps 18 cards, the same motifs and the same order; only these photos change, to public illustrations of the same motif:

| Card (0-based) | Motif | Export photo | Replaced by |
| --- | --- | --- | --- |
| 5 | flower | `xem-truoc-5` | `bouquet` (Commons; the last photo of the export's `flower` rotation) |
| 9 | flower | `xem-truoc-5` | `phu-kien-hoa-mai` (next in the `flower` rotation) |
| 16 | cap | `xem-truoc-10` | `gallery-tot-nghiep-4` (next in the `cap` rotation) |
| 17 | flower | `xem-truoc-11` | `goi-hoa` (first in the `flower` rotation) |

The 18 cards in order are then: `dich-vu-tot-nghiep`, `goi-hoa`, `dich-vu-ky-yeu`, `dich-vu-chan-dung`, `dich-vu-tot-nghiep`, `bouquet`, `mau-ky-yeu-1`, `goi-studio`, `goi-mu`, `phu-kien-hoa-mai`, `mau-ky-yeu-2`, `hero-1`, `hero-3`, `phu-kien-hoa-mai`, `mau-ky-yeu-2`, `thiet-bi-1`, `gallery-tot-nghiep-4`, `goi-hoa`. The implementation keeps this as a fixed list instead of the rotation, so no private key can come back. No other block of K1–K3 in the export uses a `xem-truoc-*` or `linh-*` photo; the service and package cards use catalogue photos from the API instead of the rotation.

## Catalogue photos (done 2026-11-28)

Hằng approved the mapping proposed here, and it is now in the mock: 24 JPEG files in `mock/public/catalogue/`, and the photo fields of `mock/data/studio.json` point to them. The contract is unchanged (`Photo` is still `url` and `alt`), so the client gets every catalogue photo from `GET /api/catalogue` and `GET /api/catalogue/packages/{packageId}`; no component embeds them.

| API object | Field | Prototype source | Export module, key | File in `mock/public/catalogue/` | Pixels, bytes |
| --- | --- | --- | --- | --- | --- |
| `svc-ky-yeu-lop` | `cover` | `ServiceCard`, motif `frame` | `photosA.ts`, `dich-vu-ky-yeu` | `dich-vu-ky-yeu.jpg` | 451 × 560, 56 770 |
| `svc-tot-nghiep` | `cover` | `ServiceCard`, motif `cap` | `photosA.ts`, `dich-vu-tot-nghiep` | `dich-vu-tot-nghiep.jpg` | 451 × 560, 36 737 |
| `svc-chan-dung` | `cover` | `ServiceCard`, motif `camera` | `photosA.ts`, `dich-vu-chan-dung` | `dich-vu-chan-dung.jpg` | 451 × 560, 25 770 |
| `pkg-ky-yeu` | `cover` | `PHOTOS_K3["ky-yeu-co-ban"]` | `photosK3.ts`, `ky-yeu-co-ban` | `bia-ky-yeu-co-ban.jpg` | 1440 × 1075, 251 930 |
| `pkg-ky-yeu` | `samples` 0–5 | `PACKAGE_PHOTOS["ky-yeu-co-ban"]` | `photosC.ts` `ky-yeu-outdoor-2`, `ky-yeu-stair-1`, `ky-yeu-class-2`, `ky-yeu-stair-4`, `gallery-ky-yeu-1`; `photosA.ts` `mau-ky-yeu-1` | the key + `.jpg`, same order | 520–560 px, 33 873–60 967 each |
| `pkg-tot-nghiep-premium` | `cover` | `PHOTOS_K3["tot-nghiep-premium"]` | `photosK3.ts`, `tot-nghiep-premium` | `bia-tot-nghiep-premium.jpg` | 1440 × 804, 103 863 |
| `pkg-tot-nghiep-premium` | `samples` 0–5 | `PACKAGE_PHOTOS["tot-nghiep-premium"]` | `photosC.ts` `grad-creative-4`, `grad-family-3`, `grad-ceremony-3`, `grad-creative-1`, `grad-family-2`; `photosA.ts` `mau-tot-nghiep-1` | the key + `.jpg`, same order | 520–560 px, 17 271–46 001 each |
| `pkg-chan-dung-cv` | `cover` | `PHOTOS_K3["chan-dung-cv"]` | `photosK3.ts`, `chan-dung-cv` | `bia-chan-dung-cv.jpg` | 1440 × 1075, 115 469 |
| `pkg-chan-dung-cv` | `samples` 0–5 | `PACKAGE_PHOTOS["chan-dung-cv"]` | `photosC.ts` `portrait-m-1`; `photosE.ts` `mat-11`; `photosC.ts` `portrait-f-4`; `photosE.ts` `mat-13`, `gallery-chan-dung-3`; `photosB.ts` `mat-5` | the key + `.jpg`, same order | 520–560 px, 15 727–30 761 each |

`mock/public/catalogue/README.md` has the full list with the SHA-256 of each file, and the sources and licences of both groups of photos in that folder.

What was done and checked:

- Each file is the export's data URI decoded byte for byte (no re-encoding, no download). 24 files, 24 different hashes, 1 165 201 bytes. No key exists in two export modules, so no file has two possible sources. All 24 were decoded and looked at, including `gallery-ky-yeu-1` (girls in white áo dài with backpacks walking down a yellow school corridor, seen from behind) and `gallery-chan-dung-3` (an empty studio set: white backdrop, softbox, wooden stool, nobody in it; kept as the approved sample of the set-up, not of a finished portrait).
- The alts are Vietnamese and start from the export's (`PHOTO_ALT_ALL`, `PHOTO_ALT_C`, `PHOTO_ALT_E`; for a K3 cover, the alt of its `PACKAGE_PHOTOS[…].cover` key), corrected where the picture shows more or less than the export's text.
- Only `services[].cover`, `packages[].cover` and `packages[].samples` changed in `studio.json`. IDs, order, prices, pricing, limits, durations, edited photos, highlights, extras, reviews and descriptions are the same as before.
- The five older PA#2 photos stay in the folder for the tests; the seed no longer uses them.

For the F1 implementation:

- **A visible caption, decided by Hằng.** All 24 are AI-generated illustrations (Google Gemini), and most show generated people. Where F1 shows them (service cards, package cards, K3 cover and samples), the screen shows the sentence `Ảnh minh họa, tạo bằng AI` near them, as the prototype does under the K3 samples. The alt describes the picture; it does not replace the caption. The earlier note here said there were only two ways, a contract field such as `aiGenerated` or a sentence in the alt; a third, the one chosen, is a caption that is part of the screen, which works because every photo the seed uses is from this group. No contract field is added for it.
- None of these pictures is a customer, a reviewer or Linh. A review card shows the reviewer's name (and, in `FacesGrid`, initials), never one of these faces.
- The contract has one package `cover` for both the K2 card and the K3 header, and the covers are the prototype's 1440 px images: the K2 page loads 471 262 bytes of covers. Lazy loading (`loading="lazy"`) and an explicit width and height on the `<img>` are the implementation's call; the files stay as exported.
- File names match `^[a-z0-9-]+\.jpg$` (`mock/catalogue.mjs`); serving and path checks are unchanged.

## Interactions to keep, and how

The export is the reference for look and behaviour; the repository's stack stays React 19, Vite, `BrowserRouter` and plain CSS with the tokens of `client/src/styles/tokens.css`. "Same" below is checked in the browser against the export at 360, 768 and 1280 px, with and without `prefers-reduced-motion`.

| Export component | Behaviour | Dependency in the export | In the repository | How to check it is the same |
| --- | --- | --- | --- | --- |
| `ServicesPage` hero | Full-height dark section; photo layer moves at 0.3 × scroll (parallax), off under reduced motion; gradients over the photo | none (Tailwind classes) | A `useEffect` with a passive scroll listener writing `transform` on a ref; CSS gradients | Scroll at 1280: photo lags the text; reduced motion: no movement |
| `HeroSlideshow`, `SlideDots` | Five slides, cross-fade 1.2 s, slow zoom to 1.08 over 7 s, next slide every 6 s; five dot buttons with a progress line (`slideProgress`); no autoplay under reduced motion; photo shifted right on phones | none | Same state machine in React, CSS transitions and the keyframe. **Add a visible pause/play button** (WCAG 2.2.2, the slides move for more than 5 s); pause also while a dot has focus. Dots keep `aria-label` and gain `aria-current` | Timing by stopwatch; pause stops both the timer and the progress line; Tab reaches dots and pause |
| `FocusReveal` (h1) | Words go from blurred, faded, scaled 1.06 to sharp, 90 ms apart | none | Same split into word spans, inline transition; `IntersectionObserver` hook; reduced motion shows the text at once | The h1 text is whole in the accessibility tree before and after |
| `MaskHeading`, `Reveal` | Lines slide up out of a mask; blocks rise 24 px and fade in, staggered | none | Same, one `useInView` hook (`IntersectionObserver`, threshold) and CSS classes | Each section animates once when scrolled into view |
| `ServiceCard` | Image unveiled by `clip-path` from the bottom, lift and shadow on hover, image zoom 1.05 | none | CSS `clip-path` transition triggered by `useInView`; hover in CSS. Data from `services[]` | Same at 1280; reduced motion: no unveil |
| `ChatSection` | Chat card; signed out: greeting and a sign-in link; signed in: local list, a timer that adds `CHAT_AUTO_REPLY` after 2.2 s | none | Keep the card and its look. **No timer, no automatic reply, no local message list.** In F1: a static studio greeting and one real link. F3 replaces the inside with the customer chat API | No message appears that the API did not send |
| `Gallery` | Five filters with a 300 ms fade; a strip of slices where the active one opens to 60 % (max 380 px), others desaturated; hover opens a slice; autoplay every 3 s, paused on hover; a vertical line follows the active slice; a cursor bubble `Xem`; caption with chip and title; a disabled `Xem toàn bộ thư viện` with a note | none | Same layout math in React (`ResizeObserver`), CSS transitions. Add: each slice focusable (button, `aria-pressed`), arrow keys move the active slice, focus opens it like hover; a pause button for the 3 s autoplay; tap opens a slice on touch screens. Keep the disabled button and note only if the team accepts it (it is not a link to `#`) | Hover, focus and tap all open the same slice; autoplay stops on pause, hover and focus | **Since P13d:** the vertical line is not shown at all (Hằng's decision, 2026-11-28).
| `FacesGrid` | Grid of tiles (art photos, AI portraits, initials); tiles near the pointer grow up to 3× and lose the sepia, neighbours are pushed away (rAF loop); click opens a dialog with the large picture, Escape and `Đóng` close it | none | Same rAF math on refs. Add: focusing a tile moves the "pointer" to its centre so keyboard users get the same magnify; the dialog moves focus in, keeps it there and returns it to the tile. Captions of the initials tiles come from `reviews[]` (`authorName`, service name); portraits keep `Ảnh minh họa, tạo bằng AI` | Mouse and Tab give the same magnify; Escape closes and focus returns |
| `Process` | Four steps; a line draws across in 2.4 s and each number fills in turn | none | Same, CSS transitions with delays from `useInView`. Copy from the export (`đề xuất lịch phù hợp`) | — |
| `YearbookGravity` | 18 polaroids fall in from above, bounce (restitution 0.35), collide and pile up in a box; drag with mouse or touch, dragged card on top; `Thả lại ↻` drops them again; simulation runs only while visible; resize rebuilds; reduced motion lays them out in rows without physics | **`matter-js` 0.20.0** (`Engine`, `Bodies`, `Composite`, `Mouse`, `MouseConstraint`, `Events`): gravity, rotated-box collisions with friction and restitution, walls, dragging by a spring constraint | See *YearbookGravity and `matter-js`* below. Add: each card a focusable button; Enter or Space picks it up and drops it, arrow keys push it, `Thả lại` stays; `touch-action: pan-y` so vertical swipes still scroll the page | Falling, bouncing, stacking and dragging look the same; the page still scrolls on a phone with a vertical swipe on the box | **Since P13d:** no visible hint row and no `Thả lại`; the instructions stay for screen readers.
| `Testimonials` | Quote cards that rise in; a dark call-to-action band | none | Cards from `reviews[]`. One `h2` (the export has a hidden and a visible one). The band keeps its look with a real link (see *CTA*) | — |
| `CustomerLayout`, `Header` | Full-width sections; scroll to top on a new path; guest navigation `Dịch vụ`, `Gói chụp`, `Đăng nhập`, `Đăng ký` | none | See *Layout* below. `Đăng ký` does not exist in the app (F2 has demo accounts only) | — |
| `PackagesPage`, `PackageDetailPage` | Skeleton while loading, error with `Thử lại`, empty; K3 two columns with a sticky price card at 1024 px and wider; `Tất cả gói` back link | none | Through `useApi` and `AsyncView`, data from the API. The skeleton look can be a loading message styled as the export's skeleton, with its shimmer turned off under reduced motion | 360/768/1280; sticky card only on wide screens |

The export's `theme.css` also has `kenburns`, `bubble-in`, `skeleton` shimmer and `scroll-line` animations, all switched off under `prefers-reduced-motion`; the repository keeps the same rule. No effect is switched off for everyone.

### YearbookGravity and `matter-js`

In the export `matter-js` does the whole physics: a world with gravity `y: 1.1`; 18 rectangle bodies 150 × 182 with rounded corners, restitution 0.35, friction 0.6, air friction 0.012; three static walls; collisions between rotated rectangles, so the cards stack and tilt; `MouseConstraint`, a spring that drags the body under the pointer (mouse and touch); `startdrag` to raise the dragged card. The page copies each body's position and angle to the card's `transform` every frame while the section is visible.

| Option | What it takes | Effect |
| --- | --- | --- |
| A. Add `matter-js` 0.20.0, as the export does | Team approval (`AGENTS.md` §2), then its own commit: `client/package.json` and `client/package-lock.json`, a line in `FRONTEND.md` *Libraries* and in `AI-LOG.md`. MIT licence; no dependencies; the npm package is 926 734 bytes unpacked over 38 files (npm registry, `npm view matter-js@0.20.0`). Its size in our built bundle is not measured. It ships as one UMD build, so the whole engine is bundled. The import can be lazy (`import('matter-js')` when the section comes into view) so it does not slow the first paint | Same physics as the export, by construction |
| B. Write the physics in the repository | No dependency. About the same parts by hand: integration, rotated-rectangle collision (separating axis) with impulse, friction and resting contacts, pointer dragging | Possible, but stacking 18 rotated boxes without jitter is the hard part of a physics engine; more code to test, and the result may not match the export |

The block is kept with its drag, fall and collisions in both cases; the implementation must not replace it with a static layout.

**Status (2026-11-28): option A approved by Hằng and prepared.** `matter-js` is in `client/package.json` as exactly `0.20.0`, and `client/package-lock.json` resolves it to `0.20.0` (MIT, no dependencies of its own, the registry's integrity hash). No component imports it yet, so the built bundle does not contain it and its size there is still not measured. Loading it only when the block comes into view, the block itself and the interaction checks belong to the implementation turn; nothing here shows that the physics works in the app.

**Status (2026-11-28, F1 implementation):** `client/src/components/catalogue/YearbookGravity.jsx` imports it with `import('matter-js')` when the block is within 400 px of the screen; Vite puts it in its own chunk (`dist/assets/matter-*.js`, 83 755 bytes, 26.22 kB gzip, as served by `vite preview` when the block came near). Dragging is written in the component with a `Constraint`, not with `Matter.Mouse`, because `Matter.Mouse` cancels every `touchmove` on the box (non-passive listeners with `preventDefault()`), which would stop a phone from scrolling past the block. See *F1 implementation* below for what was checked.

## Layout

`client/src/components/Layout.jsx` (Vy wrote it, Yến added the Admin link) puts every page inside `<main className="container site-main">`, so a page cannot be full width. Proposal (approved by Hằng on 2026-11-28 and done in the F1 implementation, see below; Vy and Yến still to be told):

- The public routes `/`, `/goi` and `/goi/:packageId` get a layout without the `container` and `site-main` padding on `main` (for example a second layout route in `App.jsx`, or a prop or route `handle` that `Layout` reads); every other route keeps today's markup.
- The same header and footer; the guest navigation gains `Gói chụp` (`/goi`); a customer also sees it.
- Scroll to the top when the path changes (the export's `CustomerLayout` does it); `BrowserRouter` does not.
- Nothing changes for `/dang-nhap`, the role homes, `/admin/hoi-thoai` and the not-found page.

## Font

The export loads Playfair Display (also italic) and Be Vietnam Pro from Google Fonts; the app keeps its local fonts (`client/src/assets/fonts/`). The export's `<em>` headings are italic Playfair, which the app does not have, so the browser would slant the upright font. `docs/pa2/assets/fonts/PlayfairDisplay-Italic.ttf` (278 688 bytes) is a variable font, weight 400–900, name table "Playfair Display Italic", version 1.203, licensed under the SIL Open Font License 1.1; the licence text is `docs/pa2/assets/fonts/OFL.txt` and `docs/pa2/assets/README.md` names its source, google/fonts `ofl/playfairdisplay`. Proposal: copy it to `client/src/assets/fonts/` with an `@font-face` (`font-style: italic`, `font-weight: 400 900`) and a row in that folder's README, in its own commit.

**Status (2026-11-28): approved by Hằng and prepared.** The file was copied byte for byte to `client/src/assets/fonts/PlayfairDisplay-Italic.ttf` (same SHA-256 as the PA#2 copy), `client/src/styles/tokens.css` declares it as `Playfair Display`, `font-style: italic`, `font-weight: 400 900`, `font-display: swap` with a local URL, and `client/src/assets/fonts/README.md` lists it. How it renders in a browser has not been checked yet.

Be Vietnam Pro 700 (also in the export's font request) is not in the app; it is used only if a block needs it.

## CTA

| Place in the export | Target there | In F1 |
| --- | --- | --- |
| Hero `Xem gói chụp` | `/#dich-vu` | Scroll to the services section of `/` (a link to `#dich-vu` on the same page, which exists) |
| Hero, `ChatSection`, the dark band of `Testimonials`: `Chat với studio`, `Đăng nhập để chat` | `/chat` or sign-in then `/chat` | `/chat` does not exist yet. Until F3 adds the customer chat, these places keep their design with a link that works: `Xem gói chụp` (`/goi`) for the band and the hero. The chat card keeps its header and the studio's greeting, without an input and without promising a chat that F1 cannot open; its footer links to `/goi`. F3 then replaces the footer with the real way in (sign-in with `next` back to its chat route, or the chat itself) |
| `ServiceCard`, `YearbookGravity`: `Tư vấn gói này`, `Tư vấn kỷ yếu` | `/#chat` with a topic | Link to `/goi/<packageId>` of that service's package, from the API |
| K2 card `Xem chi tiết` | `/goi/:ma` | `/goi/<packageId>` |
| K3 `Gửi yêu cầu đặt lịch`, `Chat với studio về gói này` | `/yeu-cau?goi=…`, `/chat?goi=…` | Not shown in F1. F3 adds them: a booking request sends the package as `request.packageId` in `POST /api/conversations/messages` (body `kind: "bookingRequest"`), not at the top level |
| K2 empty state `Chat với studio` | `/#chat` | Link to `/` |

## F1 implementation (2026-11-28)

Done in `client/src/pages/public/` (`PublicHome.jsx`, `PackagesPage.jsx`, `PackageDetailPage.jsx`), `client/src/components/catalogue/` (one file per export block, `catalogue.css` scoped under `.f1`), `client/src/hooks/` (`useInView`, `useReducedMotion`) and `client/src/api/catalogue.js`. Shared code touched: `App.jsx` (a second layout route for `/`, `/goi`, `/goi/:packageId`, since the correction below `<PublicLayout />`; one `ScrollManager`), `Layout.jsx` (`Gói chụp` for guests and customers; its `wide` prop was removed in the correction), `api/useApi.js` (state tagged with its loader: a new `packageId` shows loading at once; since the correction only the latest request may write the state), `AsyncView.jsx` (optional `loadingView`, for the skeletons). Other screens keep their markup and behaviour.

Differences from the export, and why:

| Export | Here | Why |
| --- | --- | --- |
| Service badge `Phổ biến`, package badges, per-package cover `object-position` | Not shown; one cover position for all | Not in the API; would be hard-coded package data |
| K2 card highlights | Duration, edited photos and, for per-person packages, the headcount range | `GET /api/catalogue` has no highlights; K2 sends one request |
| K3 `Gói khác cùng nhóm` | Not shown | The detail answer does not list other packages, and each service has one package now |
| Prices of extras | No price; "Không tính thêm tiền vào giá gói" | Extras have no price (contract, PO 6) |
| `Chat với studio`, `Tư vấn gói này`, `Gửi yêu cầu đặt lịch`, `Đăng ký` | `Xem gói chụp` (`/goi`, `/#dich-vu`), card links to `/goi/<packageId>` | No chat or request route before F3; no fake route |
| Chat card with timer and automatic reply, `Đang hoạt động` | A static greeting, no input, a link to `/goi` | No reply the API did not send |
| Gallery disabled `Xem toàn bộ thư viện` button | A plain note | No `#` link or fake library |
| FacesGrid captions with reviewer names on photo tiles | Names only on initials tiles; photo tiles say what they show and `Ảnh minh họa, tạo bằng AI` | No AI face tied to a reviewer |
| Testimonials: a hidden and a visible `h2` | One `h2` | One heading per section |
| Breakpoints `md`/`lg`/`xl` (768/1024/1280) | 48rem and 80rem only | `AGENTS.md` §5; between 768 and 1279 px some grids have 2 columns where the export has 3 |
| Polaroids 150 × 182 at every width | Scaled down to 60 % on narrow boxes | 18 full-size cards are three times the area of the 360 px box |
| Added | Pause/play for the gallery autoplay; the hero slides pause on dot focus or selection until resumed and have a persistent pause/play button; gallery slices are buttons with arrow keys, `Ảnh trước`/`Ảnh sau`; FacesGrid roving focus with the same magnify, modal `<dialog>`; polaroids pick up with Enter or Space, move with arrows; touch: hold 180 ms or a sideways swipe drags, a quick vertical swipe scrolls | Keyboard, touch and WCAG 2.2.2 equivalents; default motion unchanged |

Reduced motion: no hero autoplay, zoom or parallax, no gallery autoplay, headings and blocks shown at once, polaroids resting in rows that move only while dragged; all controls stay.

Checked by the assistant in Chrome (Playwright, vite preview + mock, every non-localhost request blocked, none made): the routes opened directly at 360/768/1280 with no horizontal scroll and one `h1` each; interactions with a mouse and the keyboard at 1280; emulated touch at 360 (Chrome device emulation, not a real phone); reduced motion; mock `slow`, `error`, `empty` and `Thử lại`; axe-core; W3C (`checks/validator-f1.txt`); screenshots in `screenshots/`. Not checked: a real phone or tablet, Safari or Firefox, a screen reader, the exact timing and look side by side with the export.

## F1 correction (2026-11-28, after Hằng's visual review)

- **Public header and footer.** `/`, `/goi` and `/goi/:packageId` now use `client/src/components/public/PublicLayout.jsx` with `PublicHeader.jsx`, `PublicFooter.jsx`, `Logo.jsx` and `public.css`, after the export's `Header.tsx`, `Footer.tsx` and `CustomerLayout.tsx`. Sign-in, the role homes, Admin and the not-found screen keep `Layout.jsx`.
  - Header: logo `Grad` + italic `Studio` (Playfair Display), `Trang chủ` (`/`, the export's `Dịch vụ`, renamed at Hằng's request on 2026-11-30) and `Gói chụp` in the middle, the account on the right, the current page underlined (gold over the hero, brand brown on cream), never a filled pill. On `/` it is fixed over the hero, transparent until the page has scrolled more than 40 px, then cream with a rule; on `/goi` and `/goi/:id` it is sticky on cream. Under 48rem the links move into a drawer: a modal `<dialog>` (Escape, `Đóng menu`, a click on the backdrop and every navigation close it; focus returns to `Mở menu`).
  - Footer: on `--sand` (the export's `bg-beige`), logo and the studio line, `Dịch vụ` (the service names of `GET /api/catalogue`), `Tài khoản`, `Liên hệ`, then `© <year> GradStudio` under a rule; one column, two from 48rem, the export's `1.5fr 1fr 1fr 1.3fr` from 80rem.
  - Data: `PublicLayout` loads `GET /api/catalogue` once; K1 and K2 read the same state through `useCatalogue()`, so the footer adds no request there and moving between the three pages sends none. K3 still loads its package and, opened directly, also the catalogue for the footer (two different things). The footer shows `Đang tải dịch vụ…`, `Chưa tải được danh sách dịch vụ.` with its own `Thử lại` (added in the P13c turn below), or `Studio chưa mở dịch vụ nào.` in the other states.

| Export | Here | Why |
| --- | --- | --- |
| `Đăng ký` (header, drawer) | Not shown | No register route or endpoint (F2 has demo accounts only); no fake link. Hằng asked for it on 2026-11-28: blocked, see *F1 follow-up P13d* |
| `Tin nhắn`, `Lịch chụp của tôi`, bell `Thông báo` for a signed-in user; footer `Lịch chụp của tôi` | A customer (since F7): `Tin nhắn` (`/chat`), `Lịch chụp của tôi` (`/lich-chup`, the role home, where sign-in lands without `?next=`) and `Thông báo` (`/thong-bao`, a link, not a bell) in the nav and the drawer; the footer has `Tin nhắn`, `Thông báo nhắc lịch` and `Lịch chụp của tôi`. Another role: its home with its own label (`Trang quản trị`, `Việc của tôi`, `Tài khoản Admin`) | The old `/khach-hang` placeholder only redirects to `/lich-chup`; the bell of the export is a plain link because reminders are a page |
| Chip opens `/ho-so` | Chip opens the role's home (`/lich-chup` for a customer); its name is `<role home label>, <given name>` (`Lịch chụp của tôi, Linh`) | No profile route |
| `Đăng xuất` link to `/dang-nhap?state=da-dang-xuat` | A button: signs out with the app's auth, then `/dang-nhap` | Same behaviour as `Layout.jsx`; the login page has no signed-out notice |
| Desktop navigation from `lg` (1024 px) | From 48rem (768 px); signed in, the chip shows the avatar only below 80rem | `AGENTS.md` §5 allows 48rem and 80rem only; at 768 px with 16 px text the links, the name and `Đăng xuất` do not fit on one row (P13c) |
| Drawer with `document.body.style.overflow = 'hidden'` | Native modal `<dialog>` (background inert, focus kept inside) | Focus handling without locking `body` |
| Studio line with an em dash | A comma | `AGENTS.md` §5 separators rule |
| Studio line, address, phone, hours | The prototype's demo text (`data/customer/gradstudio.ts`, `STUDIO`), written in `PublicFooter.jsx` | No studio endpoint in `docs/api/`; nothing invented |
| Footer text and nav links 14 px (`text-small`) | 16 px (`--text-base`, line height `--leading`) since P13c; the uppercase footer column labels stay 14 px | `AGENTS.md` §5: body text at least 16 px. The labels are headings, like the F1 eyebrows |

- **Hero pause.** The floating `Dừng`/`Phát` pill F1 had added is removed (Hằng's decision, 2026-11-28). Slides, dots and progress, cross-fade, zoom and parallax are unchanged and autoplay stays on by default. What is left: the slides wait while anything in the dots group has focus, and the group's first Tab stop is a `Dừng trình chiếu ảnh` / `Phát trình chiếu ảnh` button clipped like a visually hidden element until it has focus, then drawn above the dots; once pressed, the slides stay paused after focus leaves. It is never `aria-hidden`. Limit: a mouse or touch user without a keyboard has no way to pause the hero, so WCAG 2.2.2 is met only for keyboard users; under reduced motion the hero does not autoplay at all.
- **FacesGrid.** The initials tiles keep full opacity in every state (only photo tiles fade to 0.6 at rest), with the rest filter `grayscale(1) sepia(0.3)`, scale, push and dialog unchanged. Computed contrast of the five tone pairs under the rest filter: 6.78, 11.94, 6.19, 6.92 and 5.51 (before: 3.95, 5.24, 3.78, 4.02, 3.51 at opacity 0.6 over `--ink`). The section heading changed as described in *Notes* above.
- **Anchors.** `.pub-main [id]` has `scroll-margin-top` of the header height plus `--space-4`, so `/#dich-vu` and `/goi#<serviceId>` stop below the sticky or fixed header; the three old per-section values in `catalogue.css` were removed.

## F1 follow-up P13c (2026-11-28)

Called P13b in the first version of these notes and in the turn's report; in Hằng's plan this turn is P13c (P13b is the header and footer correction above). Only the label changed.

- **Footer Thử lại.** When `GET /api/catalogue` fails, the footer's `Dịch vụ` column shows `Chưa tải được danh sách dịch vụ.` and a `Thử lại` button. It calls the `reload` of the catalogue state `PublicLayout` already holds: on K1 and K2 that is the same state as the page's own `Thử lại`, on K3 it reloads the catalogue only (K3's own `Thử lại` reloads the package only). While the request is out the column shows `Đang tải dịch vụ…` (`role="status"`) and the button is gone, so it cannot send twice; focus waits on the column heading. No new automatic request.
- **Type.** Header links, `Đăng nhập`, `Đăng xuất`, the chip name and the footer's text and links are 16 px (`--text-base`). Header links and text actions do not wrap (`white-space: nowrap`). From 48rem to 80rem a signed-in chip shows the avatar only, its name kept for screen readers and in `title`; from 80rem the name is shown, cut with an ellipsis past 8rem. The drawer's chip always shows the name.
- **FacesGrid geometry and focus.** A grown or pushed tile is drawn inside the grid's own box (the smoothed offset is kept, only the drawn x is held back at the edges), so an edge tile at 3× no longer pokes out of the section; at 360 px the page had scrolled sideways by 9–16 px after a tap or keyboard focus on a right-edge tile. Who magnifies: mouse or pen moving over the grid (pointer events, touch excluded) and keyboard focus (`:focus-visible`, including the tile focus returns to after Escape). A tap opens the dialog without magnifying, and the focus it leaves or gets back after `Đóng` is not keyboard focus, so the tile stays at rest. Reduced motion is unchanged (no magnify or push). No `overflow` was hidden anywhere.
- **Scroll restoration.** `components/ScrollManager.jsx` sets `history.scrollRestoration` to `manual` (restored on unmount) and keeps one position per history entry (`location.key`), recorded on every scroll and saved in `sessionStorage` (`gradstudio:scroll`, the last 50 entries; the first entry of a page load, key `default`, in memory only). Back/Forward restore it, retrying each frame until the page is tall enough (K3 loads its package first), for at most 3 s, and stop at the user's first wheel, touch, pointer or key. A new path starts at the top, a query-only change (Admin inbox) keeps the scroll, a hash link scrolls to its section below the header, a bad hash is ignored.
- **Hero pause at PA#3 (superseded for PA#5).** Still no visible pause control; the pause button appears only with keyboard focus. A mouse or touch user without a keyboard cannot pause the hero (WCAG 2.2.2 is not met for them). axe-core finding no violation does not mean the pages meet WCAG as a whole.

## F1 follow-up P13d (2026-11-28)

- **Gallery line.** Hằng first asked for the vertical white line to hide while the mouse is over the strip; after seeing it, she decided to remove it. `f1-gallery-line` and its position math are gone; the slices, the white frame of the open slice, the `Xem` bubble, the filters, autoplay, its pause button and the focus ring are unchanged.
- **Polaroids.**
  - The visible hint row (`Kéo thả ảnh thử xem …`) and `Thả lại` are removed (Hằng's decision, replacing the earlier request to keep the reset). The instructions are a visually hidden note (`#f1-yearbook-hint`) that every card points to with `aria-describedby`. Falling, bouncing, collisions, piling, mouse and touch drag, keyboard pick, move and drop and reduced motion are unchanged; the world is still rebuilt when the box width changes.
  - Cause of the uneven cards, found by measuring the DOM: the photo was a direct child of the card button, which does not clip, and each photo carries a crop with `transform: scale(1.08–1.25)` (`CROPS`, as in the export). In the export the same crop sits inside `Illustration`'s `overflow-hidden` box, so it stays in the photo window; here it spread over the white frame and past the card's edge (up to 10 px on 11 of 18 cards at 768 and 1280 px). The frame was also a fixed 8/8/32 px while the card scales.
  - Now: each card is one button (the physics body's box, `cw × ch`, border-box) with the frame as padding, `10 10 42` at full size scaled with the card (6 6 25.2 at 360 px), and a photo window (`.f1-polaroid-photo`, `overflow: clip`) holding the cropped photo. Frame, window and photo move and rotate together. Measured at 360, 768 and 1280 px, with and without reduced motion: one card size per width (90 × 109 at 360, 150 × 182 from 768), windows 78 × 78 and 130 × 130, no photo visible past its window, the same shadow as the export.
- **Đăng ký: blocked.** No register route, screen or endpoint exists on this branch or on any local ref (`hang/*`, `main`, `yen/a1-hoi-thoai` and every `origin/*` ref, searched for `auth/register`, `/dang-ky`, `RegisterPage`); `docs/api/auth.md` has `POST /api/auth/login` and `GET /api/auth/me` only, and `docs/team/KE-HOACH.md` (`origin/main`) limits F2 to the demo accounts. The header keeps `Đăng nhập` only. To add it, Vy (F2) would first need to add to the contract a register endpoint with its fields, errors and examples, a mock handler, and a `/dang-ky` route and screen, after a team decision since it is outside the F2 scope. Then the header and drawer link to that route.
- **Back to the list.** K2 cards have the id `goi-<packageId>`. K3's `Tất cả gói`, `Xem các gói khác` and the not-found page's `Xem tất cả gói` are ordinary links to `/goi` with `state.returnTo`. ScrollManager remembers which entry each entry was opened from: if the K3 being left was opened from a `/goi` entry, that entry's position comes back (and if the package's card is then off screen, it is scrolled into view); opened directly or after a reload without that origin, the page scrolls to the package's card below the header; an unknown package leaves the list at the top. Browser Back still restores the previous `/goi` entry. No `history.back()`.
- **ScrollManager limits removed.**
  - Entry ids: React Router gives every first entry of a page load the key `default`, so those entries were not saved. Now each entry gets its own id in `history.state` (`gsEntry`), which the browser keeps for a reload and Back/Forward; a URL typed again starts a new document with a new id, so it starts at the top.
  - Waiting for content: instead of giving up after 3 s, a restore or a scroll to a section waits while anything marked `data-loading` is on the page (`AsyncView` now marks its loading state; a `loadingView` is wrapped in a `display: contents` element that carries it), retrying on DOM and size changes (`MutationObserver`, `ResizeObserver`, no timer loop). With nothing loading it stops when the target is reached or after 1 s without change (error, empty or a shorter page). The user's first wheel, touch, pointer or key, and a change of route, stop it.

## Hero text (2026-11-28)

First made on `hang/f3-customer-chat` (`74dba9c`) and brought to F1 on 2026-11-29, because it changes only the F1 hero.

- **Heading lines.** The export's heading has three lines on desktop: `Lưu lại ngày`, italic `ra trường`, `theo cách của bạn`. Here `bạn` fell to a fourth line from 80rem. Measured with the same local Playfair Display files in both (the export's Google Fonts request answered with them), after `document.fonts.ready`, at the same viewport: the export 3 lines at 768, 1024, 1280, 1440, 1520 and 1920 px and 4 at 360; this app 3 lines at 768 and 1024, 4 at 360 and at 1280 and wider. Cause: letter spacing `-0.02em` against the export's `tracking-tight` (`-0.025em`); size (84 px) and block (40rem) were the same. Now: `-0.025em`, line height 1.04 from 80rem (the export's `xl:leading-[1.04]`), and the text block 42rem from 80rem instead of 40rem, because at 84 px the last line filled 40rem to 2–3 px and a slightly wider rendering would break it again. After: 3 lines at 768 to 1920 px (34 px left after `bạn` from 1280), 4 at 360 as in the export, the same with motion on and under reduced motion, no horizontal scroll. Side effect: the three values under the buttons fit on one row from 80rem again, as in the export. No `nowrap`, no hidden overflow; the font, the italic, the focus effect, autoplay, zoom, parallax and the focus-only pause are unchanged.
- **Lead sentence.** Now the export's sentence word for word, em dash included: `Kỷ yếu lớp, tốt nghiệp, chân dung CV — tư vấn ngay trên web, chốt lịch rõ ràng, chọn ảnh trong tài khoản của bạn.` Hằng chose it on 2026-11-28 and asked to keep the em dash, although the separators rule of `AGENTS.md` §5 avoids it elsewhere (the footer's studio line keeps its comma). The hero and yearbook buttons are unchanged.
- **CTA table above.** Since the F3 screens (`65e1236`), `ChatSection` and the dark band of `Testimonials` link to `/chat` for a visitor or a customer and keep `/goi` for other roles; the hero keeps `Xem gói chụp` and `Tất cả gói và giá` (Hằng's decision).

## Enlarged text at 360 px (2026-11-30)

With the browser's default text at 32 px and a 360 px window (345 px inside the scrollbar), `/` was 351 px wide. Three blocks did not fit; the gallery photos were not the cause (each slice clips its photo with `overflow: clip`, so its image never widens the page). Each block now wraps only when its row is too narrow; at 16 px text every measured block keeps its position and size.

| Block | Before | Now |
| --- | --- | --- |
| `Ảnh trước` and `Ảnh sau` under the gallery (`.f1-gallery-steps`) | One row of 356 px, centred, past both edges | `flex-wrap: wrap` and centred: the second button goes under the first |
| Review cards (`.f1-review figcaption`) | The one-column list takes the card's narrowest content, initials beside the longest word of the name: 319 px for 281 px | `flex-wrap: wrap`: the name goes under the initials when it must |
| Service price `Từ 350.000đ/người` (`ServiceCard.jsx`) | No break opportunity; the text passed the card and the page by 2 px | `<wbr>` after the slash, so `người` goes to the next line only when needed; CSS alone could only break inside a word |

At the same size the service title `Tốt nghiệp` (60 px) still ends 2 px past its text box. It stays inside the card's 24 px padding, is not clipped and does not widen the page, so it is left as it is.

### 2026-12-22 — Hero controls for PA#5 and PA#6

[Hằng’s review of #112](https://github.com/hnatzdzy/grad-studio/pull/112#issuecomment-7934854974) revises the 28 November decision above. Keep the playback button visible beside the dots for mouse, touch and keyboard users. Focusing or choosing a dot pauses playback and exposes “Tiếp tục trình chiếu ảnh”. One activation resumes playback. Reduced motion starts paused. The PA#4 submission stays unchanged.
