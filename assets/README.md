# Local assets

## Photos (licensed, no identifiable faces)

Chosen by Vy on 05/11/2026 ("ảnh có giấy phép, không thấy mặt") after reviewing the earlier SVG illustrations. All four come from Wikimedia Commons, were downloaded once, resized and re-compressed (JPEG), and are served locally; the pages make no external request. A short credit line is also printed in the footer of `index.html`.

| File | Used for | Source | Author | Licence |
| --- | --- | --- | --- | --- |
| hero-graduation.jpg | `index.html` hero background, decorative (`alt=""`) | [University graduation (Unsplash).jpg](https://commons.wikimedia.org/wiki/File:University_graduation_(Unsplash).jpg), originally [unsplash.com/photos/32jpXPNlmqY](https://unsplash.com/photos/32jpXPNlmqY) | Faustin Tuyambaze | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |
| service-class.jpg | Card *Kỷ yếu lớp* | [Square academic cap (graduation hats).JPG](https://commons.wikimedia.org/wiki/File:Square_academic_cap_(graduation_hats).JPG) | AKS.9955 | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) — resized; the resized copy is under the same licence |
| service-graduation.jpg | Card *Tốt nghiệp* | [Academic Cap Worn by Charles Lindbergh … (page 7).jpg](https://commons.wikimedia.org/wiki/File:Academic_Cap_Worn_by_Charles_Lindbergh_When_Receiving_Honorary_Masters_Degree_from_Princeton_University_-_DPLA_-_aa7449aaa72af3f26d0d2963dd7423b8_(page_7).jpg) (Missouri Historical Society via DPLA) | Cotrell and Leonard (Albany, N.Y.) | Public domain |
| service-portrait.jpg | Card *Chân dung/CV* | [Black Sony camera (Unsplash).jpg](https://commons.wikimedia.org/wiki/File:Black_Sony_camera_(Unsplash).jpg), originally [unsplash.com/photos/vTQMGidHrTE](https://unsplash.com/photos/vTQMGidHrTE) | Dennis Klein | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |

Why these: the brief forbids photos of identifiable people whose rights are unchecked. The hero shows graduates from above (backs of heads, under a dark overlay); the *Kỷ yếu lớp* photo shows a crowd far away throwing caps; the other two show only objects. No photo shows a recognisable face.

History: the PA#1 Unsplash photos of people were removed on 05/11 (commit `74a667e`) and temporarily replaced by four SVG illustrations, which Vy found unsuitable; the SVGs were then deleted. Both remain in Git history. The PA#1 source list `prototype/IMAGE_SOURCES.md` is unchanged.

## Local font

Playfair Display (normal and italic variable fonts) from [Google Fonts' official repository](https://github.com/google/fonts/tree/main/ofl/playfairdisplay), saved in `fonts/` with the SIL Open Font License (`fonts/OFL.txt`). Body text uses the system Segoe UI/Arial stack. No request to Google Fonts is made.
