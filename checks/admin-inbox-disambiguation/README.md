# Admin inbox duplicate-row verification

The baseline uses the production build at `1742f72` and a fresh isolated mock. Linh submitted a request and accepted Thảo's proposal through the app. Thảo then saw two identical rows labelled **Nguyễn Thùy Linh**, **Gói Tốt nghiệp Premium** and **Đã chốt lịch** at 360, 768 and 1280 px. Their accessible names were identical as well. Each row opened a different conversation. [Before results](before.json), [before screenshot](before-1280.png).

The browser checks also verified cancellation of GS-1022, a written rescheduling conflict and then a successful reschedule of GS-1023, and sign-in as Superadmin, Admin-account creation and reminder-settings save. [Baseline regression results](baseline-regressions.json)

## After the change

The build at `a998ef4` shows **Mã hội thoại: conv-linh-1024** and **Mã hội thoại: conv-linh-pending** beneath the two matching rows. Only those two rows have a code in this fixture. Both codes are part of the buttons' accessible names. At 360, 768 and 1280 px, each row stayed taller than 44 px and the document had no horizontal scroll. Selecting each row by its visible code opened the corresponding conversation. [After results](after.json), [after screenshot](after-1280.png), [full browser run](journey-after.json).

With Chromium's default text set to 32 px, the labels fit at all three widths. The conversation list still showed loading, error with Retry, and empty states using the isolated mock's query overrides. Nu HTML Checker reported zero messages on the rendered inbox snapshot. [Reflow and mode results](reflow-and-modes.json), [HTML validation](rendered-w3c.json).

The same browser run passed 18/18 checkpoints with no manually opened URLs, including GS-1024 receipt, cancellation, rescheduling, Admin account creation and Superadmin settings.
