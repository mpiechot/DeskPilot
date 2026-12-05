# DesktopPilot services

The DesktopPilot dashboard has a full-height shortcuts/keypad region at left, a compact scrolling Services table at upper right, and an intentionally empty lower-right region. The settings dialog owns scheduling controls. Themes are selected from Settings > Theme and the renderer remembers the selection.

## Hobbyhimmel Calendar Sync

The registered service is disabled initially. The account address is deliberately not included in the public repository. Set the exact recipient and target calendar ID (primary means the authenticated Google account's primary calendar) in Services > Settings. Save, then switch the service on.

This initial implementation assumes the mail account is available via Gmail or Google Workspace Gmail. Other mailbox providers need an additional adapter. Enable Gmail API and Google Calendar API in your own Google Cloud project, configure an OAuth consent screen and create a Desktop app OAuth client. In DesktopPilot > Services > Settings enter that client's ID and secret, then select Connect Google in browser. Approve Gmail read-only and Calendar event permissions yourself. The local loopback redirect uses state and PKCE. Refresh credentials are encrypted with Electron safeStorage (Windows DPAPI), stored separately per profile and never sent to ChatGPT. Disconnect removes local credentials and attempts Google revocation. Google grants mailbox-wide read permission; DeskPilot restricts its requests using the configured recipient and subject. A consent screen in External Testing may require renewed authorization after seven days. The initial implementation uses one Google account for Gmail and calendar (shared writable calendars are supported).

The Gmail search applies recipient and booking-subject filters server-side, then retrieves only To and Subject headers and independently validates the exact recipient. No message bodies or other mailbox messages are fetched by the application. Each distinct Gmail message ID is counted as one booking/person; this is an explicit assumption until representative booking and cancellation formats are known. Duplicate deliveries with distinct IDs, group bookings and cancellations are not handled yet. Ledger data (message IDs and normalized booking times) stays in the profile's desktop-services.json file. Development and Productive profiles have separate files. The first run scans matching mail history, including past Saturdays. Use an isolated test calendar when first enabling.

Appointments are grouped by normalized machine, date, and exact time; Berlin time is used. Calendar events with the same title/start/end are updated, preserving other description text, rather than duplicated. The absolute person count is derived from the durable ledger, so retrying does not increment counts. More than one matching existing event produces an error instead of choosing one arbitrarily.

Service timing uses local PC time, with an interval and selected weekdays/time window (including overnight windows) or a once-per-startup rule. The weekday filter for bookings is independent of the service schedule. Closing the window normally hides DeskPilot in the tray; the main process continues running the service. Quitting DeskPilot or switching the computer off stops it; this is not yet a Windows system service or auto-start installer change.

## Verification

Run npm run test:services, npm run test:theme, npm run build, npm run lint and the isolated renderer smoke checks. Verify the compact layout at 1525x546 and the supported minimum window size. A live test requires explicit local OAuth setup and a test calendar.
