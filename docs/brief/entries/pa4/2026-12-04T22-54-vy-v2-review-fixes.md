### 2026-12-04 22:54 — Vy — V2: fixes after Hằng's review of pull requests #70 and #71

Tool: Claude Code (Claude Opus 5.5)

Vy's prompt:

> oke làm đi, chọn theo hướng sửa luôn dữ liệu mẫu, đổi nhắc của GS-1022 thành "Đã gửi" (coi như đã gửi hôm 22/10). Như vậy sẽ không có email vô lý nào. Bạn không cần nhắn Yến, mình tự sửa trong PR #71.

It approves the plan the assistant proposed in the previous reply, quoted here because the prompt refers to it:

> - Đổi base #71 sang `main`.
> - Sửa mục 1 (bắt buộc), cùng mục 2, 3, 6 và hai góp ý V1 (chặn `npm test` chạy trên CSDL không có đuôi `_test`, thêm `closeAllConnections` khi tắt server).
> - Sửa seed `rem-1` thay cho việc nhắn Yến.
> - Mỗi mục làm test trước, chạy đỏ, rồi mới sửa code.
> - Push xong comment nhờ Hằng approve lại.

The items are those of Hằng's reviews: #71 item 1 (the refusal message of `answerProposal`), item 2 (`createJobsForBooking` on a booked booking), item 3 (a suggestion that still clashes between items), item 6 (`setBookingState` uses the real clock); #70 item 1 (`npm test` can erase the demo database) and item 3 (`shutdown()` can hang on keep-alive connections).
