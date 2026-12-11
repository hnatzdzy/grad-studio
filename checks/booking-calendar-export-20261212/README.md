# Booking calendar export verification

Branch: vy/booking-calendar-export. Base: published integration #84 at 1a01e62873d93edc6ba41e574c43bf34fecf96f9. Separate worktree; #91/#93 remain unchanged.

## Scope and order

Hằng's proposal was read from C:/Users/NGUYỄNNHẬTVY/Downloads/DE-XUAT-THEM-LICH-CHUP.md. The user selected a manual .ics download/import snapshot, with no OAuth/sync. Scope/placement was sent to Hằng on #84: https://github.com/NhatVy177/grad-studio/pull/84#issuecomment-7628079191.

- 98f57549: brief/contract before tests/code.
- c343b892: seven failing HTTP tests; no endpoint existed. b5b7f4bb: browser regression fails because the confirmed booking has no download button.
- b49a30c6: separate calendar repository/service/controller/router. One SELECT reads the status, owner and stored milestone/room data consistently. It does not call the booking-detail service that expires payments. No migration, dependency or seed change.
- f5183a47: separate BookingCalendarExport, API client and CSS; BookingDetailPage has one import and one component insertion after Milestones. Existing schedule/payment/gallery sections remain intact.

The API allows only the customer owner of Đã đặt lịch. Each real makeup/shoot milestone becomes a VEVENT, UTC instants preserve Vietnam time, UID uses booking/milestone kind rather than row IDs, and UTF-8 folding respects 75 octets/CRLF. Export includes no account identity/contact, payment or private photo URL. The UI says the file is for manual import and does not auto-update; repeated import behaviour is not promised.

## Actual results

| Check | Result |
| --- | --- |
| New HTTP tests, original baseline | 0/7, endpoint absent |
| New HTTP tests, implementation | 7/7 |
| Full server, Node 22.23.5 / PostgreSQL 17 | 687/687, fail/cancel/skip/todo 0, 194.864 seconds |
| Root mock/log tests | 224/224, fail/cancel/skip/todo 0, 45.095 seconds |
| Browser, real built app/API/file download | 30/30 at 360/768/1280, no runtime errors |
| Production build | Pass; inherited >500kB chunk warning |
| Nu 26.12.9 on three rendered documents | Exit 0, messages [] |
| Original strict contract checker | 178/180, 13/15 files; only calendar.md:35 and gallery.md:443 fail |

Calendar contract failures are reported rather than filtered: its success example returns the expected 200 and real iCalendar body, but strict checking rejects a nonempty non-JSON response when the example omits its body. Gallery has the same inherited failure. Calendar's four JSON refusal examples pass. The original checker, runners, workflow, examples and gates are preserved. HTTP tests separately verify the headers and file content.

The HTTP tests cover missing/invalid/expired session, every other role and another owner with a successful owner control; all forbidden statuses; malformed code/query and a real GET body sent with node:http; exact GS-1024 instants; no-makeup export; stable UIDs through schedule changes; Unicode folding/text injection; coherent reads before/after committed schedule changes; and database snapshots unchanged by export. GS-1024's confirmed test state is prepared with the existing test helper, not a new sandbox payment or a seed-source edit.

Browser verification covers a download in each width with filename and iCalendar bytes, two stable UIDs, a held request preventing duplicate clicks, a 409 message and retry, explicit no-sync notice and Google help, no horizontal scroll, named download action/AX main, and hiding the control for pending/cancelled/completed bookings. The latter two states are prepared through existing Admin cancel/final-link and customer receive APIs on an isolated demo. Screenshots at 360 and 1280 were visually inspected; three raw rendered documents were validated by Nu. This is not a manual screen-reader, cross-browser or real-touch acceptance run.

## Corrections and limits

The first client build caught an accidental name collision with the existing BookingCalendar.jsx. That original schedule component was restored byte-for-byte before any UI commit; the new control is named BookingCalendarExport.jsx. A control-character stripping regex triggered ESLint; the implementation now filters code points instead, without disabling the rule or changing test expectations. The initial combined environment-launch command was rejected by the executor; separate ordinary setup/launch commands succeeded without escalation or repository infrastructure changes.

**Actual Google Calendar import is NOT VERIFIED.** The isolated test browser has no authorised Google account, so no event was inserted into a real Google Calendar. Download/format tests do not count as that acceptance. Human import files are in green/GS-1020-360.ics (and 768/1280); events are on 17 October 2026. Test importing into a separate calendar, inspect Vietnam times, and record duplicate/reimport behaviour before claiming compatibility. The official desktop steps were checked at https://support.google.com/calendar/answer/37118?hl=en. RFC 5545 reference: https://www.rfc-editor.org/rfc/rfc5545.

## Human demo

Preview http://127.0.0.1:5220/lich-chup/GS-1020, Express 3050, PostgreSQL gradstudio_calendar_demo. Sign in as linh@gradstudio.test / demo1234. This dedicated database was reseeded after browser tests so GS-1020 is Đã đặt lịch again and can export; shared demo/review/bell databases were not reset. The temporary OS-temp DB relay established for this session is used because Docker host forwarding was unavailable; no repository infrastructure was changed.

Brief: 2026-12-12 00:01. AI-LOG: 2026-12-12 00:17. No PR creation or merge is authorised.

The green folder's .gitattributes preserves the original .ics CRLF bytes in Git (`*.ics -text`), matching the real HTTP/browser downloads. The rule is local to these evidence files; it does not affect source, checker or gates. Staged blobs were compared against raw local file hashes before the preservation commit.
