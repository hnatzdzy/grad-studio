# mock/data/previews/

The seeded preview photos of the historical booking GS-1020 ([`docs/api/gallery.md`](../../../docs/api/gallery.md), [`docs/api/staff-jobs.md`](../../../docs/api/staff-jobs.md)). `mock/previews.mjs` reads them once at start, next to the metadata in `../previews.json`, and serves them only through `GET /api/previews/{photoId}` with a Bearer token. They are private booking photos: they are not served as static files like `mock/public/catalogue/`.

The file name is the server's `photoId`. The bytes are JPEG; `Content-Type` comes from the file's first bytes, as for an upload. `uploadedAt` in `../previews.json` is seed data written for this fixture (the afternoon of the 17/10/2026 shoot), not a recorded upload.

## Source

AI-generated illustrations, not photos of real people. Nguyễn Thị Trúc Hằng made them with Google Gemini for the team's Figma Make prototype, from the prompts in `figma-make/PROMPT_GEMINI_ANH.md` of her workspace (outside this repository), whose rules ask for no visible faces, no text, no logos and no watermark. The small ✦ mark Gemini puts in a corner is kept. The originals are 2048 × 2048 PNG files (named `.jpg` in that folder); each was converted to RGB, resized to 800 × 800 and saved as JPEG quality 80 with Pillow, without metadata.

| File | Gemini original |
| --- | --- |
| `ph-GS-1020-001.jpg` | `xem-truoc-1.jpg` |
| `ph-GS-1020-002.jpg` | `xem-truoc-2.jpg` |
| `ph-GS-1020-003.jpg` | `xem-truoc-3.jpg` |
| `ph-GS-1020-004.jpg` | `xem-truoc-4.jpg` |
| `ph-GS-1020-005.jpg` | `xem-truoc-5.jpg` |
| `ph-GS-1020-006.jpg` | `xem-truoc-6.jpg` |
| `ph-GS-1020-007.jpg` | `xem-truoc-7.jpg` |
| `ph-GS-1020-008.jpg` | `xem-truoc-8.jpg` |
| `ph-GS-1020-009.jpg` | `xem-truoc-9.jpg` |
| `ph-GS-1020-010.jpg` | `xem-truoc-10.jpg` |
| `ph-GS-1020-011.jpg` | `xem-truoc-11.jpg` |
| `ph-GS-1020-012.jpg` | `xem-truoc-12.jpg` |

The prompts describe a graduation shoot; GS-1020 is a `Chân dung CV` booking. Hằng chose this set on 28/11/2026 because it was made for previews and shows no face; no CV portrait set without faces exists.
