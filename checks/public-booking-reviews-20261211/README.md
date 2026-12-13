# Public booking-review display, 11 December 2026

Branch: `vy/booking-reviews`, starting at `ce43419`. This follow-up connects the already implemented public review API to the catalogue UI. It creates no new endpoint, contract, dependency, seed change, PR or merge.

## Authorised UI scope

Vy explicitly authorised edits to the review-only parts of Hằng's UI. Hằng was notified before source edits on [PR #84](https://github.com/NhatVy177/grad-studio/pull/84#issuecomment-7613992194). This comment is a scope handoff, not a review/approval/merge of that PR.

- PublicHome.jsx supplies real booking reviews to the existing testimonials and initials grid. FacesGrid.jsx and its effects remain unchanged. Its names no longer come from catalogue seed quotes.
- Testimonials.jsx keeps its existing cards and call-to-action band, adding the real rating/date and shared author rendering.
- PackagesPage.jsx displays reviews after the package cards within each existing service group. There is no new service route.
- PackageDetailPage.jsx replaces only its old quote-rendering block. Reviews are explicitly labelled as reviews of the package's service, not claimed as package-only reviews.
- New PublicBookingReviews.jsx, usePublicReviews.js and public-reviews.css provide the independent review list, rating/name/date, loading/error/Retry/empty states and safe long-text wrapping.

Each service ID comes from GET catalogue/package data. All review reads use `GET /api/reviews?serviceId=...`, without hard-coded service IDs. Home covers all current services, with one filtered request per service; it waits for all settled requests before exposing Retry, then sorts new reviews by date descending and ID ascending. The existing cached catalogue response is not used as a review cache. Returning to a page reads reviews again, including SPA navigation after submission.

Legacy catalogue quotes, API output, seed and server code are unchanged. No quote is treated as a rated/verified booking review, no Admin reply is added, and no price, extras, sample-photo, chat or booking action is changed. The existing review contract described a separate future F1 handoff; this request and the notification above supply that handoff without changing its API semantics.

## Verification

| Check | Actual result | Evidence |
| --- | --- | --- |
| Initial browser regression on the old built UI | FAIL: package detail never requested the service-filtered review API | `red/browser-results.json`, committed before production edits |
| Updated real built-app browser checks | 45/45, no JavaScript exceptions | `results/browser-results.json`, `browser.mjs` |
| Responsive views | Home, service groups and package detail at 360/768/1280, no horizontal overflow | Nine named screenshots/rendered HTML documents |
| Nu HTML Checker | Ten documents, exit 0, no messages | `results/w3c.json`, including the empty-detail document |
| Root mock/log tests | 224/224, 17 suites, no failures/skips/cancellations/todo, 46.654 seconds | `root-tests.txt` |
| Build | Passed; inherited large-chunk warning remains | Terminal `npm run build --prefix client` |
| Style/lint | `npm run check` passed before commits | Terminal output and AI-LOG |

The first red assertion was committed in `4314519`, after the brief in `329266a`. Additional home-error and SPA-revisit cases were green coverage added during implementation; they are not claimed as initial red tests. One lint failure in the new harness was an undeclared URL global; importing URL from node:url corrected the harness before its commit.

Browser checks use the actual built app, Express and PostgreSQL on an isolated QA database. The fixture signs in as the existing demo accounts, sets GS-1022's final link, receives the photos and posts one real review (4 stars). The comments include HTML-like text and a long word to check that React escapes it and the UI wraps it. They are created through the approved API, not added to source or shared seed data. These are automated QA submissions, not human reviews or fresh sandbox evidence.

The checks verify guest reads with no Authorization header; empty lists without quote fallback; loading/error/Retry while package/services remain visible; no repeated request while loading; actual new review visibility after SPA revisit and reload; name, rating, text and exact timestamp; correct service grouping; public fields without private booking/account output; literal markup without execution; and all three views at all three widths. The harness records 41 filtered guest review reads over the complete scenario, not 41 reads on one visit. Browser-only GET error/holding supplies adverse states; production API behaviour is unchanged.

Local Nu HTML Checker 26.12.9 (e927f78) reuses the temporary official tool from the prior review tasks, not an app dependency. Captured HTML is checked not to contain tokens. This is automated markup/browser evidence, not a human Accessibility-pane, screen-reader, 200% text or cross-browser audit.

Root/build/browser tools used Windows Node v24.12.0. No backend code or contract changed, so the earlier 692/692 server and 21/21 review-contract results were not rerun or relabelled as fresh results here. No claim is made that the inherited full PA#4 binary checker gate is resolved. Historical mock/PA#3 contracts are unchanged; the B5 review UI requires the real Express API.

## Reproduce against isolated QA

The recorded QA API is port 3018, the built preview port 5188, database `gradstudio_public_reviews_qa` in the task PostgreSQL 17 container on port 55446. The preview overrides its API proxy to 3018 at startup; committed Vite configuration is unchanged. The separate QA launcher/upload folder is in OS temp and no JWT/merchant secret is committed.

```sh
npm run build --prefix client
# Seed only the isolated QA database using the existing seed command/logic first.
node checks/public-booking-reviews-20261211/browser.mjs
npm test
npm run check
```

The browser run requires a fresh QA database without a booking review; it completes and reviews the seeded GS-1022 using real endpoints. Before repeating, reseed only that QA database, never the human demo or another teammate's database. It must not target ports 3017/5187. Initial red/green reports are separate; the old red report is preserved.

## Manual web left running

The original human demo remains on `http://127.0.0.1:5187`, proxying API 3017 and its original database. No demo reset, review edit/deletion or fixture copy was performed. It already had one submitted Tốt nghiệp review when this task began; the new UI reads that original data. Refresh the page to load the rebuilt assets. Guest access does not require signing in.

- Home's existing review section: `http://127.0.0.1:5187/#danh-gia`.
- Tốt nghiệp service group: `http://127.0.0.1:5187/goi#svc-tot-nghiep` (review after its package cards).
- Premium detail review section: `http://127.0.0.1:5187/goi/pkg-tot-nghiep-premium#danh-gia`.

These URLs document the current demo's API-provided IDs; no such IDs were added to UI source. No PR or merge.
