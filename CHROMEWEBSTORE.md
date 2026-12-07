# Chrome Web Store Listing — Clockroach

> Last updated: 2026-11-26 · Version 2.0.0

## Store Listing

**Extension Name**
Clockroach — Private Time Tracker

**Short Description**
Private, self-hosted time tracking. Your hours live in your own database, not ours.

**Detailed Description**
Clockroach is time tracking for teams that cannot send timesheet data to a
third party. It connects directly to a database your company owns — a Supabase
project or a Google Sheets + Apps Script web app — so the publisher never sees
your hours, your projects, or your people.

Track time without surveillance:
• Start, pause, resume, and stop a timer; quick-start the last task.
• Keep the timer in view with a side panel, an always-on-top mini widget, or an
  opt-in floating pill on web pages.
• Reminders for forgot-to-start, forgot-to-stop, and forgot-to-switch, plus a
  daily summary. Notifications have Start / Stop / Snooze actions and work with
  the popup closed.
• Plan the day with a personal daily worksheet and check in on yesterday
  (Supabase workspaces).
• Admin dashboard with reports by employee, project, department, and date,
  a hours-by-day chart, CSV export, weekly timesheet approvals, live tracking
  status, and team settings. Managers are read-only and scoped to their team.
• Offline-safe timer writes, a toolbar badge with running minutes, and an
  Alt+Shift+S start/stop shortcut.
• Dark and light themes; keyboard-friendly.

Privacy by architecture:
• No Clockroach account, no analytics, no telemetry.
• Data is stored only in the database your admin configures.
• Fonts are bundled; the extension makes no third-party requests.
• Licences are verified offline — no phone-home.

Pricing: free for up to 3 active employees. A one-time $2.99 licence unlocks
unlimited employees per workspace. No per-seat fees, no subscription.

Requires Chrome 116+ (side panel, Document Picture-in-Picture).

**Category**
Productivity

**Single Purpose**
Tracks and aggregates employee working hours directly into the organisation's
own database or private spreadsheet.

**Primary Language**
English

## Graphics & Assets

| Asset | Dimensions | Status | Filename |
|---|---|---|---|
| Store icon | 128×128 PNG | ✅ Ready | `icons/icon-128.png` |
| Screenshot 1 | 1280×800 | ✅ Ready | `store/screenshot-1.png` — tracker + privacy promise |
| Screenshot 2 | 1280×800 | ✅ Ready | `store/screenshot-2.png` — admin reports + chart |
| Screenshot 3 | 1280×800 | ✅ Ready | `store/screenshot-3.png` — side panel / always-on surfaces |
| Screenshot 4 | 1280×800 | ✅ Ready | `store/screenshot-4.png` — one-link onboarding |
| Promo tile | 440×280 | ✅ Ready | `store/promo-440x280.png` |

## Permissions Justification

| Permission | Type | Justification |
|---|---|---|
| `storage` | permissions | Persists the timer state, theme, reminder preferences, workspace connection, and session on the device. |
| `alarms` | permissions | Runs the reminder checks (forgot to start/stop/switch, daily summary) on a schedule. |
| `notifications` | permissions | Shows timer reminders with Start/Stop/Snooze actions. |
| `sidePanel` | permissions | Shows the persistent tracker in Chrome's side panel. |
| `host_permissions: <all_urls>` | host | The user's database URL is chosen by their admin (Supabase or Apps Script) and can be any domain, including self-hosted Supabase. The extension only calls that configured database. |
| `content_scripts` on `http/https` | content | Renders the **opt-in** floating timer pill. It is off by default and never reads page content. |

No `identity`, `tabs`, `history`, `cookies`, or `webRequest` permissions.

## Privacy & Data Use

**Does the extension collect user data?** No. Time entries, names, and emails are
written directly to the database the customer configures. The publisher operates
no server that receives this data.

### Data Use Certification
- [x] Data is NOT sold to third parties
- [x] Data is NOT used for purposes unrelated to the extension's core functionality
- [x] Data is NOT used for creditworthiness or lending purposes

## Pricing Disclosure

The extension is free for up to 3 active employees. An optional one-time licence
($2.99) unlocks unlimited employees. Payment is handled by a third-party checkout;
the extension verifies the resulting key offline.

## Privacy Policy

**URL:** https://github.com/shithins/Clockroach/blob/main/PRIVACY.md
(also host at https://clockroach.work/privacy)

## Distribution

**Visibility:** Public
**Regions:** All regions
**Pricing:** Free with optional one-time upgrade

## Developer Info

**Publisher Name:** Clockroach
**Contact Email:** shithin@clockroach.work
**Support URL:** https://clockroach.work
**Website:** https://clockroach.work

## Version History

| Version | Date | Changes |
|---|---|---|
| 2.0.0 | 2026-11-26 | New brand + icon set, pause/resume, side panel, always-on-top widget, opt-in floating timer, smart reminder engine with actions, daily worksheet + check-in, offline licensing, invite links, privacy hardening, XSS/RLS fixes. |
| 1.4 | 2026-08-11 | Interactive roach animation, manager scoping, notifications. |
| 1.0 | 2026-07-13 | Initial release: Google Sheets + Supabase backends, timer, admin reports. |
