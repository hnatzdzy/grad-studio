# mock/public/catalogue/

The catalogue photos of [`docs/api/catalogue.md`](../../../docs/api/catalogue.md). This is the only copy: the mock answers `GET /catalogue/<name>.jpg` from this folder (`mock/catalogue.mjs`), and Vite forwards `/catalogue` to the mock in `server.proxy` and `preview.proxy`, so the root-relative URL in a catalogue answer loads the same file in `npm run dev`, `npx vite preview` and directly on `http://localhost:3001`. Only names that match `^[a-z0-9-]+\.jpg$` and exist here are served.

The folder holds two groups of photos with different sources. What is said about one group does not apply to the other.

## Group 1: licensed photos from PA#2 (not used by the seed since 2026-11-28)

Copies of photos already used and licensed in PA#2 (`docs/pa2/PROTOTYPE.md`, *Image sources*), downloaded from Wikimedia Commons and resized there. Only public-domain and CC0 photos were taken, because the catalogue answer has no field for an author credit; the PA#2 `service-class.jpg` (CC BY-SA 4.0) is left out for that reason. None of these five shows a recognisable face.

Since 2026-11-28 `mock/data/studio.json` no longer points to them. They stay, unchanged, because the builder and serving tests in `mock/test/catalogue.test.mjs` use them (`studio.jpg`, `khuon-vien-truong.jpg`, `mu-tot-nghiep.jpg`, `may-anh.jpg`, `bo-hoa.jpg`).

| File | PA#2 file | Source | Author | Licence |
| --- | --- | --- | --- | --- |
| `studio.jpg` | `hero-studio.jpg` | [Photographic studio (Unsplash).jpg](https://commons.wikimedia.org/wiki/File:Photographic_studio_(Unsplash).jpg) | Alexander Dummer | CC0 1.0 |
| `mu-tot-nghiep.jpg` | `service-graduation.jpg` | [Academic Cap Worn by Charles Lindbergh … (page 7).jpg](https://commons.wikimedia.org/wiki/File:Academic_Cap_Worn_by_Charles_Lindbergh_When_Receiving_Honorary_Masters_Degree_from_Princeton_University_-_DPLA_-_aa7449aaa72af3f26d0d2963dd7423b8_(page_7).jpg) | Cotrell and Leonard (Albany, N.Y.) | Public domain |
| `may-anh.jpg` | `service-portrait.jpg` | [Black Sony camera (Unsplash).jpg](https://commons.wikimedia.org/wiki/File:Black_Sony_camera_(Unsplash).jpg) | Dennis Klein | CC0 1.0 |
| `bo-hoa.jpg` | `gallery-bouquet.jpg` | [Bridal bouquet (Unsplash).jpg](https://commons.wikimedia.org/wiki/File:Bridal_bouquet_(Unsplash).jpg) | Tamara Menzi | CC0 1.0 |
| `khuon-vien-truong.jpg` | `gallery-campus.jpg` | [Oxford college campus (Unsplash).jpg](https://commons.wikimedia.org/wiki/File:Oxford_college_campus_(Unsplash).jpg) | delfi de la Rua | CC0 1.0 |

## Group 2: AI-generated illustrations from the full prototype (used by the seed)

Twenty-four illustrations made with Google Gemini for the GradStudio prototype, taken from the export `figma-make-full-20261128/src/data/customer/`. The evidence is the export itself: `photosA.ts`, `photosB.ts`, `photosC.ts` and `photosE.ts` open with *AI-generated illustration photos (Google Gemini …) … Not photos of real customers*, `photosK3.ts` with *K3 cover photos, one per package (1440px, Gemini images …)*, and the prototype prints `Ảnh mẫu minh họa, tạo bằng AI` under the K3 samples. The Gemini mark (✦) in a corner of each image is kept.

- **Source and licence.** These are AI-generated illustrations, not photographs. No Creative Commons licence and no author is claimed for them; they are not CC0 or public domain by anything recorded here.
- **People.** Most of them show people. The faces are generated: they are not GradStudio customers, not the reviewers in `studio.json -> reviews`, and not Linh or anyone of the GS-1024 story. Never use one as a reviewer's avatar or as the picture of a named person.
- **Not private photos.** None of the customer's shoot photos of the export (`linh-*`, `xem-truoc-*`) or of GS-1020 (`mock/data/previews/`) is here.
- **Visible caption in F1 (decided by Hằng, 2026-11-28).** Wherever the F1 screens show photos of this group (service cards, package cards, the K3 cover and samples), the screen shows the visible sentence `Ảnh minh họa, tạo bằng AI` near them. The `alt` describes the picture and does not replace that sentence. The contract has no field for it (`Photo` is `url` and `alt` only) and none is added for it: these are the only photos the seed uses, so the caption is part of the screen. If the seed ever mixes in real photos, the caption rule has to be decided again.
- **Bytes.** Each file is the JPEG decoded byte for byte from the export's base64 data URI: not re-encoded, not resized, not downloaded again. 24 files, 24 different SHA-256, 1 165 201 bytes in all.

| File | Export module, key | Seed field in `studio.json` | Pixels | Bytes | SHA-256 |
| --- | --- | --- | --- | --- | --- |
| `dich-vu-ky-yeu.jpg` | `photosA.ts` `PHOTOS_A`, `dich-vu-ky-yeu` | `svc-ky-yeu-lop` `cover` | 451 × 560 | 56 770 | `296e3da8113c67aefce7f0ca71b2f337a85cbd13d14cf5aab9658844488e487f` |
| `dich-vu-tot-nghiep.jpg` | `photosA.ts` `PHOTOS_A`, `dich-vu-tot-nghiep` | `svc-tot-nghiep` `cover` | 451 × 560 | 36 737 | `40742ba7de1f68b3ced018a2dcea8c5c0322589a153de60d143c0b49be3bc05b` |
| `dich-vu-chan-dung.jpg` | `photosA.ts` `PHOTOS_A`, `dich-vu-chan-dung` | `svc-chan-dung` `cover` | 451 × 560 | 25 770 | `63c71ad01efeaf75284bccc6da6c236962da0bbd8f891997ca76031630f09de2` |
| `bia-ky-yeu-co-ban.jpg` | `photosK3.ts` `PHOTOS_K3`, `ky-yeu-co-ban` | `pkg-ky-yeu` `cover` | 1440 × 1075 | 251 930 | `a6d3f5be3307280711b8f9f55e14eba2b85273566ac7c1521f8a066fc86cc9aa` |
| `ky-yeu-outdoor-2.jpg` | `photosC.ts` `PHOTOS_C`, `ky-yeu-outdoor-2` | `pkg-ky-yeu` `samples[0]` | 520 × 520 | 60 967 | `b2f88ea1c45ed400bf94930163187e2064ca6f311c018cf739d40207e00fe86e` |
| `ky-yeu-stair-1.jpg` | `photosC.ts` `PHOTOS_C`, `ky-yeu-stair-1` | `pkg-ky-yeu` `samples[1]` | 520 × 520 | 41 558 | `186babb100e6fc14d6db5573b28ca130020c733e888f3ea3c16c7684390386c3` |
| `ky-yeu-class-2.jpg` | `photosC.ts` `PHOTOS_C`, `ky-yeu-class-2` | `pkg-ky-yeu` `samples[2]` | 520 × 520 | 37 896 | `60162f57e20e42d30191c5936fa93ddcfde300ef472b7990e44ee17b776609ae` |
| `ky-yeu-stair-4.jpg` | `photosC.ts` `PHOTOS_C`, `ky-yeu-stair-4` | `pkg-ky-yeu` `samples[3]` | 520 × 520 | 42 135 | `3984391f4142d43560375b1f53fe266c8380f64297d160106d9f4d8cab45dc50` |
| `gallery-ky-yeu-1.jpg` | `photosC.ts` `PHOTOS_C`, `gallery-ky-yeu-1` | `pkg-ky-yeu` `samples[4]` | 520 × 388 | 33 873 | `43abe9507cbd26249b96d4e51b6094a6b0ee78a1127deb8f6f48a8c5c50c88aa` |
| `mau-ky-yeu-1.jpg` | `photosA.ts` `PHOTOS_A`, `mau-ky-yeu-1` | `pkg-ky-yeu` `samples[5]` | 560 × 418 | 51 582 | `4ac04b4851acd063ff7b5df14d0e49704b0570338a89fca4f83f2c9262de3728` |
| `bia-tot-nghiep-premium.jpg` | `photosK3.ts` `PHOTOS_K3`, `tot-nghiep-premium` | `pkg-tot-nghiep-premium` `cover` | 1440 × 804 | 103 863 | `7e7a30b8b5bdfc2490fa4d8971be60d79f2d7e0c7f93707fe8e45f55f9d82f0e` |
| `grad-creative-4.jpg` | `photosC.ts` `PHOTOS_C`, `grad-creative-4` | `pkg-tot-nghiep-premium` `samples[0]` | 520 × 520 | 30 143 | `ccc60203e13b9b2442848f2ae4213c62d608582235130a41d68aef5927a4a817` |
| `grad-family-3.jpg` | `photosC.ts` `PHOTOS_C`, `grad-family-3` | `pkg-tot-nghiep-premium` `samples[1]` | 520 × 520 | 20 054 | `11895f10f939a2c3e51e3d71863722115acd1fb49d2e6b948e32aac83fb59b6a` |
| `grad-ceremony-3.jpg` | `photosC.ts` `PHOTOS_C`, `grad-ceremony-3` | `pkg-tot-nghiep-premium` `samples[2]` | 520 × 520 | 17 271 | `a878e783cbc1d327395f53c422db0d9b050ddb5b5778a2af1dc50fdb7c7a4df5` |
| `grad-creative-1.jpg` | `photosC.ts` `PHOTOS_C`, `grad-creative-1` | `pkg-tot-nghiep-premium` `samples[3]` | 520 × 520 | 32 412 | `d00a706506a033d1f68a72922992b674a457a035389b32ce3d7739f1ec59bb06` |
| `grad-family-2.jpg` | `photosC.ts` `PHOTOS_C`, `grad-family-2` | `pkg-tot-nghiep-premium` `samples[4]` | 520 × 520 | 46 001 | `f246806ee6b04e29f27f8f8ee2ec76a682e48912d415091a5d0ec8d23af29d20` |
| `mau-tot-nghiep-1.jpg` | `photosA.ts` `PHOTOS_A`, `mau-tot-nghiep-1` | `pkg-tot-nghiep-premium` `samples[5]` | 560 × 418 | 34 084 | `62dcad762dc5250ea8bcbc013cd72c0ce56673f12b86fa94bda09e973ba1e106` |
| `bia-chan-dung-cv.jpg` | `photosK3.ts` `PHOTOS_K3`, `chan-dung-cv` | `pkg-chan-dung-cv` `cover` | 1440 × 1075 | 115 469 | `56623ff56d85b0097f4bf3fd437babf27a00537d12d0d30e2049438da9a11ded` |
| `portrait-m-1.jpg` | `photosC.ts` `PHOTOS_C`, `portrait-m-1` | `pkg-chan-dung-cv` `samples[0]` | 520 × 520 | 17 728 | `e84ef64fea826c7a4f99b7aadd88fef75ba4df128975a4b420324ed62483dbcc` |
| `mat-11.jpg` | `photosE.ts` `PHOTOS_E`, `mat-11` | `pkg-chan-dung-cv` `samples[1]` | 520 × 520 | 30 761 | `979e102bacea2166595129ef25724574192bf1fc967f4fcd82c1a38ca54e2b2b` |
| `portrait-f-4.jpg` | `photosC.ts` `PHOTOS_C`, `portrait-f-4` | `pkg-chan-dung-cv` `samples[2]` | 520 × 520 | 21 923 | `b20639f3a0375d0652b74f5d42a622d743b6bbaf5e41b2ecb9301189af71859e` |
| `mat-13.jpg` | `photosE.ts` `PHOTOS_E`, `mat-13` | `pkg-chan-dung-cv` `samples[3]` | 520 × 520 | 15 727 | `509a4b6eaee0d126a5df19f72453747f9c76a592ba6f3f9477c56a4fbe2d0a9e` |
| `gallery-chan-dung-3.jpg` | `photosE.ts` `PHOTOS_E`, `gallery-chan-dung-3` | `pkg-chan-dung-cv` `samples[4]` | 520 × 388 | 20 828 | `928b671da5649ea654214cdc8313114043f76d9c8636584b49d0758e7c7f1a35` |
| `mat-5.jpg` | `photosB.ts` `PHOTOS_B`, `mat-5` | `pkg-chan-dung-cv` `samples[5]` | 560 × 560 | 19 719 | `1cd1bf914a902ad50fdb13ede4345315e7e5fba5747ac3fc31cb0da41e24a2be` |

Notes:

- The prototype's `Illustration.tsx` builds one photo library from `photos.ts`, `photosHero.ts`, `photosA.ts` … `photosE.ts` (a later module wins on a shared key). None of the 21 library keys above exists in more than one module, and the three K3 keys exist only in `photosK3.ts`, so each file has exactly one source.
- The K3 covers are the prototype's 1440 px images. The contract has one package `cover` for both the K2 card and the K3 header, so the K2 page loads the three of them (471 262 bytes).
- `gallery-chan-dung-3.jpg` shows an empty studio set (white backdrop, softbox, wooden stool) with nobody in it. It is a sample of the set-up, not of a finished portrait; it is kept because it is the prototype's choice and was approved, and its alt says what it shows.
- Each file is used once in the seed. A later seed may point several fields to the same file.
