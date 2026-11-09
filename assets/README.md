# Local assets

## Photos (licensed, no identifiable faces)

Chosen by Vy on 05/11/2026 ("ảnh có giấy phép, không thấy mặt") after reviewing the earlier SVG illustrations. All six come from Wikimedia Commons, were downloaded once, resized and re-compressed (JPEG), and are served locally; the pages make no external request. A short credit line is also printed in the footer of `index.html`.

| File | Used for | Source | Author | Licence |
| --- | --- | --- | --- | --- |
| hero-studio.jpg | `index.html` hero background, decorative (`alt=""`) | [Photographic studio (Unsplash).jpg](https://commons.wikimedia.org/wiki/File:Photographic_studio_(Unsplash).jpg), originally [unsplash.com/photos/aS4Duj2j7r4](https://unsplash.com/photos/aS4Duj2j7r4) | Alexander Dummer | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |
| service-class.jpg | Card *Kỷ yếu lớp* | [Square academic cap (graduation hats).JPG](https://commons.wikimedia.org/wiki/File:Square_academic_cap_(graduation_hats).JPG) | AKS.9955 | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) — resized; the resized copy is under the same licence |
| service-graduation.jpg | Card *Tốt nghiệp* | [Academic Cap Worn by Charles Lindbergh … (page 7).jpg](https://commons.wikimedia.org/wiki/File:Academic_Cap_Worn_by_Charles_Lindbergh_When_Receiving_Honorary_Masters_Degree_from_Princeton_University_-_DPLA_-_aa7449aaa72af3f26d0d2963dd7423b8_(page_7).jpg) (Missouri Historical Society via DPLA) | Cotrell and Leonard (Albany, N.Y.) | Public domain |
| gallery-bouquet.jpg | `index.html` *Thư viện ảnh* | [Bridal bouquet (Unsplash).jpg](https://commons.wikimedia.org/wiki/File:Bridal_bouquet_(Unsplash).jpg), originally [unsplash.com/photos/rEXWtuKw8Rs](https://unsplash.com/photos/rEXWtuKw8Rs) | Tamara Menzi | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) — only hands and flowers visible |
| gallery-campus.jpg | `index.html` *Thư viện ảnh* | [Oxford college campus (Unsplash).jpg](https://commons.wikimedia.org/wiki/File:Oxford_college_campus_(Unsplash).jpg), originally [unsplash.com/photos/A_InfAQM_lU](https://unsplash.com/photos/A_InfAQM_lU) | delfi de la Rua | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) — one person far away, face not recognisable |
| service-portrait.jpg | Card *Chân dung/CV* | [Black Sony camera (Unsplash).jpg](https://commons.wikimedia.org/wiki/File:Black_Sony_camera_(Unsplash).jpg), originally [unsplash.com/photos/vTQMGidHrTE](https://unsplash.com/photos/vTQMGidHrTE) | Dennis Klein | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |

Why these: the brief forbids photos of identifiable people whose rights are unchecked. The hero shows an empty photo studio (softboxes, white backdrop, no people); the *Kỷ yếu lớp* photo shows a crowd far away throwing caps; the other two show only objects. No photo shows a recognisable face.

History: the first hero photo (graduates seen from above, Faustin Tuyambaze, CC0) was replaced the same day because Vy found it too dark. The PA#1 Unsplash photos of people were removed on 05/11 (commit `1f461d1`) and temporarily replaced by four SVG illustrations, which Vy found unsuitable; the SVGs were then deleted. Both remain in Git history. The PA#1 source list `prototype/IMAGE_SOURCES.md` is unchanged.

## Local font

Playfair Display (normal and italic variable fonts) from [Google Fonts' official repository](https://github.com/google/fonts/tree/main/ofl/playfairdisplay), saved in `fonts/` with the SIL Open Font License (`fonts/OFL.txt`). Body text uses Be Vietnam Pro (Light/Regular/Medium/SemiBold, from [google/fonts ofl/bevietnampro](https://github.com/google/fonts/tree/main/ofl/bevietnampro), licence `fonts/OFL-BeVietnamPro.txt`), the same family as our PA#1 Figma prototype. No request to Google Fonts is made.
