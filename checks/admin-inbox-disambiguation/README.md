# Admin inbox duplicate-row verification

The baseline uses the production build at `1742f72` and a fresh isolated mock. Linh submitted a request and accepted Thảo's proposal through the app. Thảo then saw two identical rows labelled **Nguyễn Thùy Linh**, **Gói Tốt nghiệp Premium** and **Đã chốt lịch** at 360, 768 and 1280 px. Their accessible names were identical as well. Each row opened a different conversation. [Before results](before.json), [before screenshot](before-1280.png).

The browser checks also verified cancellation of GS-1022, a written rescheduling conflict and then a successful reschedule of GS-1023, and sign-in as Superadmin, Admin-account creation and reminder-settings save. [Baseline regression results](baseline-regressions.json)
