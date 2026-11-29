# mock/data/previews/

The preview photo bytes of the store in `mock/previews.mjs` ([`docs/api/gallery.md`](../../../docs/api/gallery.md), [`docs/api/staff-jobs.md`](../../../docs/api/staff-jobs.md)). The metadata (`photoId`, `bookingCode`, `uploadedAt`) and the saved photo choices are in `../previews.json`. `schedule.mjs` parses `../previews.json` at start together with the other files of `mock/data/`. `server.mjs` imports the store, so starting the mock validates that seed and loads these image bytes once; a wrong entry stops the start with an error naming the entry (see `mock/README.md`). The file name is the `photoId` plus `.jpg`; `Content-Type` comes from the file's first bytes, as for an upload.

They are private booking photos, not static files like `mock/public/catalogue/`: they are served only through `GET /api/previews/{photoId}`, which checks the caller's Bearer token and access.

## GS-1020

Twelve previews of the historical booking GS-1020, no saved choice. `uploadedAt` in `../previews.json` is seed data written for this fixture (the afternoon of the 17/10/2026 shoot), not a recorded upload. Sources in the table under **Source**.

## GS-1022

Three previews of the finished booking GS-1022 (shoot 22/10/2026 14:00–16:00) and its saved choice, `ph-GS-1022-003` then `ph-GS-1022-001`, saved 17:30, before the remaining payment `pay-9002` was created at 18:00. Times are seed data written for this fixture, not recorded uploads.

These are **reused seed illustrations, not uploads and not photos of the customer An**. The bytes are copied unchanged from three files Hằng added in commit `1e3979b` on the branch `hang/customer-staff-mock`:

| File | Same bytes as (branch `hang/customer-staff-mock`) | Gemini original |
| --- | --- | --- |
| `ph-GS-1022-001.jpg` | `mock/data/previews/ph-GS-1020-001.jpg` | `xem-truoc-1.jpg` |
| `ph-GS-1022-002.jpg` | `mock/data/previews/ph-GS-1020-002.jpg` | `xem-truoc-2.jpg` |
| `ph-GS-1022-003.jpg` | `mock/data/previews/ph-GS-1020-004.jpg` | `xem-truoc-4.jpg` |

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
