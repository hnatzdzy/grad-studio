# mock/data/previews/

The preview photo bytes of the store in `mock/previews.mjs`. The metadata (`photoId`, `bookingCode`, `uploadedAt`) and the saved photo choices are in `../previews.json`. `schedule.mjs` parses `../previews.json` at start together with the other files of `mock/data/`. The store validates that seed and loads these image bytes once, when a module first imports `previews.mjs`; a wrong entry makes that import throw with an error naming the entry (see `mock/README.md`). `server.mjs` does not import the store yet, so starting the mock does not validate the preview seed or load its image bytes. The file name is the `photoId` plus `.jpg`; the type is decided by the first bytes.

There is no route that serves these files yet, and they are not static files: they are private booking photos and must only be served by a handler that checks the caller.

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
