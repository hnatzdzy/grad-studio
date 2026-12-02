# Catalogue build and GS-1024 check

Verified on 2 December 2026 with Chromium and fresh local mock processes. The production preview used SPA fallback and forwarded only `/api`. Chromium blocked requests to other origins.

## Catalogue images

| Screen | Browser measurements at 360, 768 and 1280 px | Before | After |
| --- | --- | --- | --- |
| Home (`/`) | 0/3 photos decoded before, 3/3 after at each width | [Screenshot](before-home.png) | [Screenshot](after-home.png) |
| Package list (`/goi`) | 0/3 decoded before, 3/3 after at each width | [Screenshot](before-packages.png) | [Screenshot](after-packages.png) |
| Premium package (`/goi/pkg-tot-nghiep-premium`) | 0/7 decoded before, 7/7 after at each width | [Screenshot](before-detail.png) | [Screenshot](after-detail.png) |

- Before the change (`a8e493e`), all 24 image URLs in the catalogue API returned `200 text/html` from the SPA fallback. [Before HTTP and browser results](before.json)
- After the change (`4977519`), the build packaged 29 permitted JPEGs from the source directory. The 24 URLs referenced by the current catalogue all returned `200 image/jpeg` and their bytes matched the source images by SHA-256. All nine browser checks had one `h1` and no horizontal document scroll. [After HTTP and browser results](after.json)
- The rendered home, package list and package detail at 1280 px produced zero Nu HTML Checker messages. The package list also showed loading, empty and error states on separate mock restarts. Retry recovered after the mock returned to normal mode. [Rendered W3C results](rendered-w3c.json), [mock mode results](mock-modes.json)

## Booking GS-1024

The final run passed all 13 business steps, with zero manually opened URLs after landing at the public home. Role changes used the app's sign-out and sign-in controls. GET requests in the harness verified server state. The booking, payment attempts and other writes came from the app.

| Part | Result |
| --- | --- |
| Request and reply | Linh submitted a new request in chat for 09:00. Thảo replied, checked the clash and sent a new proposal. The planner showed “Mai bận 08:00–12:00”. |
| Agreement and booking | Linh accepted the new proposal. Thảo created GS-1024 on that thread with make-up at 13:00–14:00 and the shoot at 14:00–16:00. |
| Deposit | The first 540,000 VND attempt failed and the booking stayed `Chờ cọc 30%`. Linh returned from the result page through its booking link and paid successfully, reaching `Đã đặt lịch`. The reminder showed the 13:00 make-up milestone. |
| Assigned work and gallery | Mai and Tuấn completed their respective jobs from the staff schedule. Tuấn uploaded a JPEG through the file chooser. Linh selected it and paid the 1,260,000 VND remainder. |
| Handoff and receipt | Tuấn sent the internal link from the editing job. Thảo opened GS-1024 from the booking list and published the prefilled link. Linh followed the booking's receipt link and used **Nhận ảnh**. The API and UI showed `Hoàn thành`. |

[Step results and navigation](gs-1024-journey.json) · [Mock request log](gs-1024-mock-requests.txt) · [Completed booking screenshot](gs-1024-completed.png)

After agreement, two Admin inbox rows for Linh show the same package and status. Opening both from the inbox distinguished the seed thread from the thread used in this run. The final file link was an example URL. The check verified that the app displayed it and accepted receipt through the mock. Admin cancellation, rescheduling and the separate Superadmin scenario were outside this run.

The local gates passed: `npm run check`, `npm test` (209/209) and the production client build. The build reported the existing chunk-size advisory.
