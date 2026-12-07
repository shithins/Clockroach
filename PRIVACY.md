# Privacy Policy — Clockroach Self-Hosted Work Time Tracker

Last updated: 2026-11-26

Clockroach is a Chrome extension that talks directly to a database your
organisation owns. The Clockroach publisher does not receive, store, or sell
your time-tracking data.

## 1. What data the extension processes

- **Account details**: your name, email address, department, and role, as
  entered by your workspace administrator.
- **Time entries**: project, task description, start/end time, duration, and
  pause information.
- **Daily worksheet** (optional, Supabase workspaces): task titles you plan for
  the day and whether you marked them done. This is **personal by default**;
  administrators cannot read worksheet content.
- **Approvals**: when an admin approves a week, that entry records the approving
  admin's email and a timestamp.
- **Manager visibility**: managers can see time entries in their own department
  (never other departments), and cannot edit employees, projects, or settings.
- **Preferences**: theme, reminder settings, and the floating-timer toggle,
  stored in Chrome's extension storage on your device.
- **Authentication**: a Supabase session token if your workspace uses Supabase.

## 2. Where data is stored

Clockroach has no backend of its own for time data. Everything is written
directly to the database configured by your workspace administrator:

- **Supabase**: your organisation's Supabase project.
- **Google Sheets**: your organisation's spreadsheet, via its Apps Script Web
  App.

The extension only contacts that configured database. It does not route data
through any Clockroach server or third-party analytics service.

## 3. Fonts and third-party requests

The extension bundles its fonts (Space Grotesk and IBM Plex Mono) locally. It
does not load fonts, scripts, images, or analytics from third-party servers.

## 4. Licensing

Paid licences are verified **offline** with a public key shipped in the
extension. Activating a licence does not send your email, licence key, or usage
data anywhere.

## 5. Reminders and notifications

Reminders are generated locally in the browser from your workspace settings and
your own timer state. Notification content never leaves your device.

## 6. Activity and surveillance

Clockroach records time entries and short task descriptions only. It does not
take screenshots, log keystrokes, monitor applications or URLs, track location,
or measure idle time. The optional floating timer reads nothing from the page it
appears on.

## 7. Data sharing and retention

We never share, sell, or rent data. Your time logs remain in your
organisation's database for as long as your administrator keeps them. Contact
your workspace administrator for access, correction, or deletion. Removing a
workspace from the extension deletes only the local connection, not the data.

## 8. Contact

- Email: shithin@clockroach.work
- Website: https://clockroach.work
- Repository: https://github.com/shithins/Clockroach
