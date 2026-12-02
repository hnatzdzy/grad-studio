# PA#3 criterion 4 — Form validation

Chrome checked the production build of `3dabdcb` on 2 December 2026. Each group used a fresh mock and local preview on dynamically allocated loopback ports. The separate demo on port 5179 and its data were untouched. All checks here are assistant-run.

## Results

111 of 112 assertions passed across 20 scenarios. The 24 layout assertions cover both chat composers, at 360, 768 and 1280 px, with browser default text of 16 and 32 px. The thread's Chrome Accessibility tree named the textbox *Tin nhắn cho studio*. Before the change, the chat label was clipped to 1 × 1 px on the same browser. Afterward, it is visible immediately above the field in both chat views.

| Form | What the browser checked | Evidence |
| --- | --- | --- |
| Sign-in and registration | Malformed e-mail blocked locally. The mock returned 401 for a wrong password and 400 for a duplicate customer e-mail. Entered values remained. | [Auth requests and assertions](auth.json) |
| Customer chat, booking request, photo choice | Empty and overlong chat drafts, missing booking-request date, no photo selection, error messages tied to the matching controls, values retained, and duplicate sends blocked. Retrying chat returned 201 and cleared the sent draft. | [Customer requests and assertions](customer.json) |
| Admin clash check, booking creation, rescheduling and final link | Local validation and retention passed. A clash with Mai came back from the mock and appeared in words. The check for associating a clash-check API field error with the time fields failed. | [Admin requests and assertions](admin.json) |
| Staff preview upload | A 13-byte text file named `wrong-content.jpg` and a 2,097,153-byte file with a JPEG signature each produced zero upload requests. A queued JPEG stayed after a controlled 400 and a valid JPEG sent to the mock returned 201. | [Upload requests and assertions](staff.json) |
| Superadmin creates Admin and changes settings | Missing account fields, duplicate Admin e-mail from the mock, and a reminder window whose end precedes its start. API messages were linked to fields and values remained after rejection. | [Superadmin requests and assertions](superadmin.json) |
| Both chat composers | Visible at normal text and 200% browser text. No horizontal page overflow in these views at the widths tested. | [16 px](layout.json), [32 px](large.json), [360 px screenshot](chat-label-360.png) |

The isolated proxy recorded request methods, paths, status and timing. Selected requests were held for 900 ms to exercise submission while a write was pending. An `injected` response is a deliberately produced contract-shaped 400 to test the client. It does not count as a response from the mock. Login, duplicate e-mail, the clash response and successful chat/upload requests called the actual mock.

## Remaining issue

On `/admin/hoi-thoai?conversationId=conv-linh-pending`, as Thảo, fill the date and time and click **Kiểm tra lịch**. With a 400 and `details.fields["items[0].start"]` from `POST /api/availability/check`, the UI shows the message in a general alert. Neither **Ngày chụp** nor **Giờ bắt đầu** references the message through `aria-describedby`. The mock's schedule validation uses the same field key for an invalid start. Retrying with the normal mock preserves the entered values and shows the expected clash. The criterion 4 draft score stays at 8/10 because the upper band requires a field association for API 400 messages.

`npm run check`, all 209 mock tests and the client build passed.

## Follow-up: A1 start-time rejection (2 December 2026)

`40da997` associates `items[n].start` from an availability `400` with **Giờ bắt đầu**. This resolves the field-association issue described above on the follow-up branch.

- Chromium used the production build, a fresh isolated mock and a local proxy that injected a contract-shaped `400`. Before the fix, the four focused cases failed. After the fix, all 35 assertions passed across four cases.
- At 360, 768 and 1280 px the message was visible next to the time input, `aria-invalid` and `aria-describedby` identified it, focus returned to the field, and the entered date and time were retained. `items[1].start` was also mapped to the time field. A message with no field stayed in the general alert.
- After retrying against the real mock, the field error cleared and the planner still explained Mai's clash and offered the 13:00/14:00 alternative. The Admin form suite passed 30/30 assertions across the planner, booking creation, rescheduling and the final link.
- The client build and 209 mock tests passed. Nu HTML Checker 26.11.28 reported zero errors in the rendered 360 px field-error state. These are assistant-run checks.
