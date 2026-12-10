# S4 ownership and role audit

## Scope and result

Reviewed the newest published integration at task start, `hang/pa4-staff-gallery-api`
`aeffe7c5e12fa55ea03a117354aaae5ba82fb76c` (#84). Worktree branch `vy/s4-audit`
starts at that exact SHA. It does not silently merge another branch's unpublished work.

The endpoint table has 46 method/path pairs: four public endpoints and 42 protected ones.
The public endpoints are login, registration, catalogue and package detail; they do not
require a signed-in caller. The protected route inventory below was checked against
`server/src/routes/`, services/repository ownership predicates and HTTP tests.

On Node 22/PostgreSQL 17, 20 relevant test files passed **308/308**, with zero failures,
cancellations, skipped or todo cases, in 94.228 seconds. This includes seven new cases.
The new file also passed 7/7 independently. The raw combined result is
[`selected-tests.tap`](selected-tests.tap).

No authorization defect was reproduced in the exercised requests. The additions cover
specific actors/IDs from the rubric and missing direct guard assertions. They were green
on the published implementation from their first execution; they are retrospective
coverage, not new evidence of test-first implementation. Existing test files, production
source, contract and seed are unchanged.

## Rubric S4 matrix

Paths are prefixed by `/api`. Denials use a known existing resource, and a successful
caller is exercised. In particular the photo refusal is paired with actual image bytes
for the owner, so an absent route/file cannot count as ownership enforcement.

| Rubric request | HTTP request | Expected denial | Successful control and evidence |
| --- | --- | --- | --- |
| customer2 reads GS-1024 | GET bookings/GS-1024 | 403 | Linh reads the same booking; f7-api.test.js, “F7 reads and payments enforce role and ownership before changing data” |
| customer2 pays its deposit | POST payments with GS-1024/deposit | 403 | Linh creates the real payment attempt; R8-PO37-live-checkout.test.js covers deposit and remaining, including a foreign-customer request |
| customer2 chooses its photos | PUT bookings/GS-1024/selection | 403, data unchanged | New S4-rubric-gaps.test.js, “S4 customer2 cannot choose GS-1024 photos while Linh saves the same valid choice”; Linh saves exactly the same photo IDs, 200 |
| customer2 reads Linh's chat | GET conversations/conv-linh-pending | 403 | S4-ownership.test.js, “S4 customer2 cannot read Linh chat and Linh cannot read customer2 chat”; both owners succeed |
| staff3 updates GS-1024's job | PATCH staff/jobs/job-GS-1024-shoot | 403, data unchanged | New S4 staff3 update case; Tuấn sends the same valid status and gets 200 |
| staff3 adds previews | POST staff/jobs/job-GS-1024-shoot/photos | 403, no rows/files added | New S4 staff3 upload case; Tuấn uploads the same valid PNG and gets 201 |
| Linh creates a booking | POST admin/bookings | 403, booking list unchanged | bookings-admin.test.js, generated “create rejects missing or invalid tokens and all non-admin accounts”; Admin creates successfully |
| Linh changes a booking | PATCH admin/bookings/GS-1024/schedule | 403, booking list unchanged | Same file, generated schedule guard case; Admin changes the schedule successfully |
| Linh cancels a booking | POST admin/bookings/GS-1024/cancel | 403, booking list unchanged | Same file, generated cancel guard case; Admin cancels successfully |
| Linh adds a final link | PUT admin/bookings/GS-1022/final-link | 403, booking list unchanged | Same file, generated final-link guard case; Admin stores the link successfully |
| Thảo creates an Admin | POST admin/accounts | 403 | admin.test.js, “F11 S4 every endpoint refuses missing authentication and every non-superadmin role before validation”; valid Superadmin creation and persistence in the following account test |
| Thảo changes settings | PUT admin/settings | 403 | Same F11 guard case, with Superadmin save/read-back cases in admin.test.js |
| No token opens GS-1024 preview | GET previews/ph-GS-1024-001 after a valid upload | 401 | New S4 preview case first uploads through production HTTP, then Linh reads back identical PNG bytes with 200 |
| customer2 opens GS-1024 preview | Same existing preview | 404 NOT_FOUND | Same new case; row/file state stays unchanged and owner read returns the real bytes |
| Customer list isolation | GET bookings | Only caller's bookings | f7-api.test.js, “F7 lists only caller bookings, newest code first, with historical snapshots and no internal data”; Linh's expected booking IDs and customer2's empty list |
| Staff list isolation | GET staff/jobs | Only assigned jobs | staff-jobs.test.js, “F8 Tuấn lists his jobs only” and “F8 Mai sees only her make-up jobs; a staff member with no job gets an empty list” |

Supplementary conversation protections already exist in S4-ownership.test.js:
own-only lists, cross-owner message append and cross-owner proposal answers. Both writes
have successful owner controls; refusal snapshots preserve conversations, proposals and
messages. R5 and S5 retain their existing GS-1020 controls alongside the literal GS-1024
checks added here.

## Protected endpoint inventory

Each row identifies the allowed role, the meaningful ownership scope, and the test files
covering authentication/role refusal and legitimate operations. An Admin's studio-wide
booking access and Superadmin account/settings access do not have a separate customer
owner restriction. `auth/me` permits all authenticated roles.

| Method/path under /api | Allowed role and ownership scope | HTTP evidence |
| --- | --- | --- |
| GET auth/me | Any signed-in user, own profile | auth.test.js (“me answers who the token belongs to”, missing/unknown/locked/deleted tokens); require-auth.test.js |
| GET availability/resources | admin, studio-wide | availability-api.test.js (“only an Admin may read the resources or run the check”, resources success) |
| POST availability/check | admin, studio-wide | availability-api.test.js, same role matrix and valid check cases |
| GET admin/bookings | admin, studio-wide | bookings-admin.test.js, generated list guard and successful list |
| POST admin/bookings | admin, studio-wide | bookings-admin.test.js, generated create guard and 201 control |
| GET admin/bookings/{code} | admin, studio-wide | bookings-admin.test.js, generated detail guard and successful detail |
| PATCH admin/bookings/{code}/schedule | admin, studio-wide | bookings-admin.test.js, generated schedule guard and successful change |
| POST admin/bookings/{code}/cancel | admin, studio-wide | bookings-admin.test.js, generated cancel guard and successful cancel |
| PUT admin/bookings/{code}/final-link | admin, studio-wide | bookings-admin.test.js, generated final-link guard and saved link |
| GET bookings | customer, own bookings | f7-api.test.js, list and role/ownership cases |
| GET bookings/{code} | customer, own booking | f7-api.test.js, role/ownership case including GS-1024 |
| GET admin/conversations | admin, studio-wide | conversations-admin.test.js, generated list protection and successful Admin list |
| GET admin/conversations/{id} | admin, studio-wide | conversations-admin.test.js, detail protection and detail controls; conversations-admin-po36.test.js S4 invalidated detail |
| POST admin/conversations/{id}/messages | admin, studio-wide | conversations-admin.test.js, reply protection and successful reply |
| POST admin/conversations/{id}/proposals | admin, studio-wide | conversations-admin.test.js, proposal protection and successful proposal |
| GET conversations | customer, own threads | conversations-customer.test.js role matrix; S4-ownership.test.js own-only list |
| GET conversations/{id} | customer, own thread | conversations-customer.test.js role matrix; S4-ownership.test.js cross-owner reads and 200 controls |
| POST conversations/messages | customer, own/routed thread | conversations-customer.test.js “F3 401 and 403 before anything else”; S4-ownership.test.js append refusal and 201 control |
| POST conversations/{id}/proposal-answers | customer, own proposal | conversations-customer.test.js F6 validation/auth; S4-ownership.test.js foreign refusal followed by owner 201 |
| GET admin/accounts | superadmin | admin.test.js F11 guard and account list |
| POST admin/accounts | superadmin | admin.test.js F11 guard and valid account creation |
| PATCH admin/accounts/status | superadmin | admin-status.test.js S4 bulk refusal and successful lock/unlock |
| GET admin/settings | superadmin | admin.test.js F11 guard and successful settings read |
| PUT admin/settings | superadmin | admin.test.js F11 guard and successful settings save/read-back |
| GET bookings/{code}/gallery | customer, own booking | R5-photo-choice.test.js, “only the owning customer” and successful gallery |
| PUT bookings/{code}/selection | customer, own booking/photos | R5-photo-choice.test.js; new S4-rubric-gaps.test.js literal GS-1024 choice with owner 200 |
| POST bookings/{code}/receive | customer, own booking | R6-steps.test.js, “who may press it” pairs refusals with a ready owner 200 |
| GET previews/{photoId} | customer owner or assigned staff | S5-upload.test.js JPEG bytes/roles; new S4 GS-1024 PNG read with owner 200 |
| GET admin/notifications | admin | admin-notifications.test.js, authenticated Admin-only list |
| PUT admin/notifications/{id}/read | admin, own read receipt | admin-notifications.test.js, explicit read, wrong roles, owner success, retry and independent Khôi state |
| POST payments | customer, own booking | f7-api.test.js auth/roles; R8-PO37-live-checkout.test.js foreign-customer refusal and successful order creation |
| GET payments/providers | customer | New S4 provider-discovery test, 401/403 with legitimate customer 200; R8-zalopay.test.js configured provider response |
| GET payments/{id} | customer, own payment | f7-api.test.js, role/ownership and owner read |
| POST payments/vnpay/confirm | customer, own payment | f7-api.test.js, role/ownership and verified owner confirmation |
| POST payments/zalopay/confirm | customer, own payment | New S4 401/403 guard case; R8-zalopay.test.js foreign refusal and verified exact owner confirmation; R8-provider-policy.test.js ownership/provider isolation |
| GET reminders | customer, own reminders | f7-api.test.js role matrix and own/foreign lists |
| GET staff/jobs | staff, own assignments | staff-jobs.test.js, list auth/roles and Tuấn/Mai/staff3 isolation |
| GET staff/jobs/{id} | staff, own assignment | staff-jobs.test.js, another-staff/role refusals and actual GS-1024 detail |
| PATCH staff/jobs/{id} | staff, own assignment | staff-jobs.test.js; new literal staff3/GS-1024 refusal with Tuấn 200 |
| PATCH staff/jobs/{id}/editing | staff, own edit assignment | staff-jobs.test.js “who and which job” plus successful editing/version cases |
| POST staff/jobs/{id}/editing/report | staff, own edit assignment | New S4 report guard/foreign-staff test with assigned staff 200; staff-jobs.test.js successful completion/retry |
| POST staff/jobs/{id}/photos | staff, own shoot assignment | S5-upload.test.js auth/role/job-owner refusals and JPEG 201; new literal staff3/GS-1024 case |

JWT signature/expiry/locked-account mechanisms are exercised in auth.test.js and
require-auth.test.js. Routers use that same requireAuth middleware. This is an endpoint
inventory with selected concrete HTTP controls, not a claim that every token mutation
was separately sent to every method/path.

The added ZaloPay guard test deliberately checks validation precedence using an empty
body for the legitimate customer (400). Its successful payment counterpart is the
existing R8-zalopay.test.js case “R8 refuses a foreign or malformed ZaloPay result and
credits only a verified exact amount once”, rerun in the same audit. A route that is
missing cannot satisfy the strict 401/403/400 assertions in the guard case.

## Reproduce and limits

The 20 files run with Node 22.23.5 and PostgreSQL 17 on a dedicated
`gradstudio_s4_audit_test` database. They use their existing seed reset helpers and
an isolated temporary upload directory. Payment gateway responses in R8 tests are
simulated by the existing test fixtures; application requests are real HTTP.

```sh
cd server
node --test --test-concurrency=1 \
  test/S4-ownership.test.js test/S4-rubric-gaps.test.js \
  test/auth.test.js test/require-auth.test.js test/availability-api.test.js \
  test/bookings-admin.test.js test/conversations-admin.test.js \
  test/conversations-admin-po36.test.js test/conversations-customer.test.js \
  test/f7-api.test.js test/R8-PO37-live-checkout.test.js \
  test/R8-zalopay.test.js test/R8-provider-policy.test.js \
  test/admin.test.js test/admin-status.test.js test/admin-notifications.test.js \
  test/R5-photo-choice.test.js test/R6-steps.test.js \
  test/S5-upload.test.js test/staff-jobs.test.js
```

Set DATABASE_URL and APP_NOW as in the project setup; never point tests at a demo database.
The new tests supplement existing, initially-green authorization behavior. There is no
new production implementation or test-expectation change. This audit is not a new
full-suite benchmark, browser run, live gateway run or final merge approval.
