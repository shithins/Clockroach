# Chrome Web Store submission — Clockroach

> Readable PDF: [docs/CHROMEWEBSTORE.pdf](docs/CHROMEWEBSTORE.pdf)

**Package:** `clockroach-2.0.0.zip`  
**Version:** 2.0.0 (current public listing: 1.4)  
**Last updated:** 2026-12-07  
**Category:** Productivity  
**Language:** English  
**Visibility:** Public

## Listing

**Name**
Clockroach — Private Time Tracker

**Short description** (≤132 characters)
Private, self-hosted time tracking. Your hours live in your own database, not ours.

**Detailed description**
Clockroach is time tracking for teams that cannot send timesheet data to a third
party. It connects directly to a database your company owns — a Supabase project
or Google Sheets + Apps Script — so the publisher never sees your hours, your
projects, or your people.

Track work without surveillance:
• Start, pause, resume, and stop a timer; resume the previous task after an
  emergency switch and continue from its previous elapsed time.
• Quick resume of the last task, a full employee dashboard, and a personal
  today/week/month summary with only that employee's entries.
• Keep the timer in view with a popup, Chrome side panel, an always-on-top
  mini widget, or an opt-in floating pill on web pages.
• Reminders for forgot-to-start, forgot-to-stop, and forgot-to-switch, plus a
  daily summary. Notifications have Start / Stop / Snooze actions.
• Plan the day with a personal daily worksheet and check in on yesterday
  (Supabase workspaces, Team licence).
• Admin dashboard with reports by employee, project, department, and date,
  hours-by-day chart, CSV export, weekly timesheet approvals, live tracking
  status, and team settings. Managers are read-only and scoped to their team.
• Offline-safe timer writes, a toolbar badge with running minutes, and an
  Alt+Shift+S start/stop shortcut.
• Dark and light themes; keyboard-friendly.

Privacy by architecture:
• No Clockroach account, no analytics, no telemetry.
• Data is stored only in the database your admin configures.
• Fonts are bundled; the extension makes no third-party requests.
• Licences are verified offline — no phone-home.

Pricing:
• Free: one workspace, unlimited employees, timer, projects, pause/resume,
  personal dashboard and history, offline-safe entries, team setup and CSV of
  your own time.
• Team: $10 one-time. Unlimited workspaces, manager reports, daily worksheet
  and check-in, smart reminders, weekly approvals, advanced exports and the
  desktop app. The personal employee dashboard is included free.

Requires Chrome 116+ (side panel and Document Picture-in-Picture).

**Single purpose**
Tracks working hours and writes them directly to the organisation's own
database or private spreadsheet.

## Graphics & assets

| Asset | Dimensions | Status | Filename |
|---|---|---|---|
| Store icon | 128×128 PNG, flattened (no transparency) | Ready | `store/store-icon-128.png` |
| Screenshot 1 | 1280×800 | Ready | `store/screenshot-1.png` — tracker + privacy |
| Screenshot 2 | 1280×800 | Ready | `store/screenshot-2.png` — manager reports |
| Screenshot 3 | 1280×800 | Ready | `store/screenshot-3.png` — side panel surfaces |
| Screenshot 4 | 1280×800 | Ready | `store/screenshot-4.png` — one-link onboarding |
| Promo tile | 440×280 | Ready | `store/promo-440x280.png` |

Regenerate screenshots:

```bash
for s in 1 2 3 4; do
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" \
    --headless=new --hide-scrollbars --no-sandbox \
    --user-data-dir=/tmp/roach-store --virtual-time-budget=1800 \
    --window-size=1280,800 \
    --screenshot="$PWD/store/screenshot-$s.png" \
    "file://$PWD/store/slides.html?s=$s"
done
```

## Permissions justification

| Permission | Justification |
|---|---|
| `storage` | Persists timer state, theme, reminder preferences, workspace connection and local session. |
| `alarms` | Runs forgot-to-start/stop/switch and daily-summary checks on a schedule. |
| `notifications` | Shows reminders with Start/Stop/Snooze actions. |
| `sidePanel` | Shows the persistent tracker in Chrome's side panel. |
| `host_permissions: <all_urls>` | The user's admin chooses the database URL (Supabase or Apps Script); it can be any domain, including self-hosted Supabase. The extension only calls that configured database. |
| `content_scripts` on http/https | Renders the opt-in floating timer pill. Off by default; it does not read page content. |

No `identity`, `tabs`, `history`, `cookies`, `webRequest`, or remote-code
permissions. The employee dashboard opens as an extension page; it does not use
the `tabs` permission.

## Privacy & data use

**Does the extension collect user data?** No. Time entries, names, and emails are
written directly to the database the customer configures. The publisher operates
no server that receives this data.

### Data-use certification
- [x] Data is NOT sold to third parties
- [x] Data is NOT used for purposes unrelated to the core functionality
- [x] Data is NOT used for creditworthiness or lending purposes

**Privacy policy:** https://github.com/shithins/Clockroach/blob/main/PRIVACY.md
The production copy will also be at https://clockroach.work/privacy after the
website upload.

## Pricing disclosure

The extension is free for one workspace and unlimited employees. The optional
$10 one-time Team licence unlocks unlimited workspaces, manager tools, worksheet,
reminders and approvals. No subscription and no per-seat fee. Checkout is outside
the extension; the extension verifies the offline key locally.

## Reviewer instructions

1. Install the extension and click the toolbar icon.
2. On the workspace setup screen choose **Explore with demo data**.
3. Start a task, pause/resume, then use **Switch** and **Resume previous**.
4. Open the side panel, the employee dashboard, and the admin demo to verify the
   main surfaces. No Clockroach account, server, or network setup is required.

`<all_urls>` is used only to call the database URL chosen by the workspace
admin. The opt-in floating pill content script does not read page content.

## Distribution

- Visibility: Public
- Regions: All regions
- Pricing: Free with optional one-time Team upgrade

## Developer info

- Publisher: Clockroach
- Contact: shithin@clockroach.work
- Support: https://clockroach.work
- Website: https://clockroach.work

## Version history

| Version | Date | Changes |
|---|---|---|
| 2.0.0 | 2026-12-07 | New brand/site, Team licensing, employee dashboard, previous-task resume with continued elapsed time, one resume control, side-panel Start new, always-on-top widget, offline queue, worksheet/check-in, approvals, security hardening. |
| 1.4 | 2026-08-11 | Interactive roach animation, manager scoping, notifications. |
| 1.0 | 2026-07-13 | Initial release: Google Sheets + Supabase, timer, admin reports. |

## Submission checklist

1. Upload `clockroach-2.0.0.zip` to the existing Clockroach listing.
2. Confirm version **2.0.0** is higher than the public **1.4**.
3. Paste the detailed description above.
4. Replace store screenshots and promo tile with the current files.
5. Confirm privacy policy, support, and website URLs.
6. Confirm data-use answers (no collection).
7. Confirm no new permission warnings (storage, alarms, notifications, sidePanel, all_urls, content script only).
8. Submit for review.
9. After approval, publish; do not change the existing 1.4 listing until then.

## Post-submission notes

- Chrome review can take hours to several days.
- The live site is still the previous Hostinger build until the new `clockroach-site-2026-12-07.zip` is uploaded.
- The new extension does not require a database migration; the 2.0 columns are already on the live Supabase project.
