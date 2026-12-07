# Clockroach

**Private, self-hosted time tracking.** A Chrome extension for teams that want
timesheets without sending their hours to a third party.

Clockroach talks directly to a database your company owns — either a Supabase
project or a Google Sheets + Apps Script web app. There is no Clockroach server
holding your data, no per-seat fees, and no activity surveillance.

## What's inside

- **Timer** with pause/resume, quick resume of the previous task (continuing
  elapsed time), and offline-safe state.
- **Always-on surfaces**: a Chrome side panel, a Document Picture-in-Picture
  mini widget that floats above other apps, and an optional floating timer pill
  on web pages.
- **Employee dashboard**: a full-tab personal view with the live timer, today/
  week/month hours, and only that employee's recent time entries.
- **Smart reminders**: forgot to start, forgot to stop, forgot to switch task,
  daily summary. Notifications have actions (Start / Stop / Snooze) and run
  even when the popup is closed.
- **Daily worksheet** (Supabase workspaces): plan today's tasks, start timers
  from them, and check in on yesterday. Personal by default — managers never
  see worksheet content.
- **Admin dashboard**: reports by employee/project/department/date with a
  hours-by-day chart and CSV export, weekly **timesheet approvals**, live
  tracking status, employees/projects/departments/task presets, and workspace
  settings. Managers get a read-only view scoped to their department.
- **Offline-safe writes**: timer start/pause/stop are queued locally when the
  database is unreachable and replayed when it comes back.
- **Badge + shortcut**: the toolbar badge shows running minutes; `Alt+Shift+S`
  starts/stops the timer without opening the popup.
- **Invite links**: `https://clockroach.work/join#<code>` hands the workspace to
  the extension in one click; the admin panel copies the link for emails.
- **Privacy-first by architecture**: data lives in the customer's database;
  fonts are bundled (no third-party requests); no analytics; no Clockroach
  accounts.
- **One-time license** verified offline with a signed key. No phone-home.

## Install (development)

1. Open `chrome://extensions`, enable **Developer mode**.
2. **Load unpacked** and select this folder.
3. Pick a backend in the popup and follow the wizard:
   - **Supabase**: create a project, run `supabase_schema.sql`
     (or `supabase_migrations.sql` for an existing install), disable
     "Confirm email", paste the project URL + anon key.
   - **Google Sheets**: copy the template, paste `gas_backend.js` into the
     sheet's Apps Script, deploy as a Web App (Execute as: Me, Access: Anyone),
     paste the URL.

The folder is the unpacked extension; there is no build step.

## Repo layout

| Path | Purpose |
|---|---|
| `manifest.json` | MV3 manifest (popup, side panel, service worker, overlay) |
| `popup.html/js` | Employee popup |
| `sidepanel.html/js` | Persistent tracker + daily plan |
| `overlay.js` | Opt-in floating timer pill on web pages |
| `background.js` | Reminder engine + notification actions |
| `admin.html/js` | Admin dashboard |
| `config.js` | Default config, API clients, license public key |
| `timer-core.js` | Shared timer math (pause-aware) |
| `timer-actions.js` | Start/pause/stop writes shared by all surfaces |
| `worksheet.js` | Daily plan + check-in helpers |
| `license.js` | Offline license verification |
| `supabase_schema.sql` | Fresh Supabase install |
| `supabase_migrations.sql` | Additive upgrades for existing installs |
| `supabase_security.sql` | RLS hardening — run only after rollout |
| `brand/` | Logo, icon set, palette, usage rules |
| `icons/` | Extension icons 16–512 px |
| `fonts/` | Self-hosted Space Grotesk + IBM Plex Mono |
| `tools/license/` | Key generation + license issuing scripts |
| `tools/backup-supabase.mjs` | Local JSON backup of a workspace |
| `tests/` | SQL grammar check + real-browser E2E |
| `docs/DATA_SAFETY.md` | No-data-loss migration and backup guide |
| `docs/RELEASE_PROCESS.md` | Test/rollout checklist per version |

## Privacy

- Time data is stored only in the database the customer configures.
- The extension makes network requests only to that database.
- No analytics, no telemetry, no Clockroach account.
- Floating overlay is opt-in and never reads page content.
- See `PRIVACY.md`.

## Pricing

The Chrome extension is free for **unlimited employees** and one workspace. A **one-time $10 Team licence**
unlocks unlimited workspaces, manager reports, worksheet, reminders, approvals, advanced exports and the desktop app. License keys are verified offline with
ECDSA P-256; nothing is sent to a server.

Issue a license locally:

```bash
node tools/license/issue.js --plan pro --email buyer@example.com
```

## Data safety

The update never deletes existing rows. Existing workspaces run
`supabase_migrations.sql` (additive), then deploy 2.0, then
`supabase_security.sql`. Back up first; see [docs/DATA_SAFETY.md](docs/DATA_SAFETY.md).

## Testing

- **Static checks**: `node --check` on every `.js` file; manifest/DOM id checks;
  PostgreSQL grammar parse of the SQL (`tests/sql/validate.py`).
- **Unit-ish checks**: timer pause math, offline queue, offline license verify
  (see `docs/IMPLEMENTATION_STATUS.md`).
- **Real browser E2E**: `tests/e2e/run.js` runs the unpacked extension in
  Chrome for Testing against a mocked Supabase API — login, timer pause/resume,
  side panel, worksheet, overlay, admin reports/timesheets/license, and join
  links. Setup and run instructions are in `tests/e2e/README.md`.
- **Release gate**: `tools/release.sh` runs syntax, SQL parse, E2E, and builds
  the versioned ZIP. See [docs/RELEASE_PROCESS.md](docs/RELEASE_PROCESS.md).

## License

No open-source license has been chosen yet. Until one is added, all rights are
reserved by the author.
