# Clockroach 2.0 — implementation status

Last updated: 2026-11-26

## Done

- **Brand**: mark (clock dial completed by a check), wordmark, icon set
  (16/32/48/128/512), palette, type, usage guide — `brand/`.
- **Design system**: tokenised `styles.css`, self-hosted Space Grotesk + IBM Plex
  Mono (no Google Fonts request), flat ink/signal-green theme, light mode,
  toasts/dialogs/empty-state/KPI/chart/worksheet/side-panel components.
- **Timer core**: pause/resume, quick start, switch task, pause-aware duration
  math (`timer-core.js`), shared actions (`timer-actions.js`), `paused_seconds`/
  `paused_at` schema + migration, admin duration/stop respect pause.
- **Always-on surfaces**: Chrome **side panel**, **Document Picture-in-Picture**
  widget (always on top while Chrome is open), opt-in **floating pill** on web
  pages, popup dock button + toggle, toolbar badge and `Alt+Shift+S` shortcut.
- **Reminder engine** (`background.js`): forgot to start / stop / switch, daily
  summary, legacy morning/lunch/evening, notification actions (Start / Stop /
  Snooze), per-day dedupe, quiet hours, admin settings for work hours and timers.
- **Daily worksheet** (`worksheet.js` + side panel): plan today, start a timer
  from a task, next-day check-in (Done / Carry / Skip), personal RLS.
- **Offline queue** (`offline.js`): failed timer writes are queued and replayed
  in order; popup shows a toast and the login flow no longer drops the session
  on a network error.
- **Licensing**: offline ECDSA P-256 keys (`license.js`), keygen/issue CLI in
  `tools/license/`, $10 one-time Team licence per workspace, free extension for unlimited employees,
  admin activate/remove UI, popup Upgrade link.
- **Login**: dedicated join screen, one-time join with confirmation, remembered
  workspace/email, clean sign-in, fixed expired-session dead end, fixed Sheets
  logout, v2 invite payloads, `{url,key}`/`{u,k}` compatibility, external
  handoff from `clockroach.work/join`.
- **Admin**: reports with hours-by-day chart + project legend, weekly
  **timesheet approvals**, smart-reminder settings, license UI, manager
  read-only mode, escaping of all user-supplied text (stored-XSS fix).
- **Security / RLS**: employee directory restricted to self/admin/manager-dept,
  `company_settings` hides `resend_api_key` from non-admins, `register_employee`
  security-definer RPC replaces the “read the whole table” first-admin check,
  server-side trigger enforces reduce-only + last-4 edits, parent-department
  delete rule, manager read policies.
- **Docs / site**: README, SETUP, PRIVACY, CHROMEWEBSTORE rewritten; static
  `site/` with landing, pricing and one-click join page; store screenshots +
  promo tile in `store/`; old ZIP replaced by `tools/build-extension.sh`.
- **E2E**: `tests/e2e/run.js` passes the full flow in Chrome for Testing against
  a mocked Supabase API (login, timer, side panel, worksheet, overlay, admin
  reports/timesheets/license, join link).
- **Data safety / release**: `supabase_migrations.sql` is additive-only;
  `supabase_security.sql` is a separate post-rollout step; no table drops in
  `supabase_schema.sql`; backup script (`tools/backup-supabase.mjs`), version
  bump, release gate, `docs/DATA_SAFETY.md`, `docs/RELEASE_PROCESS.md`,
  `CHANGELOG.md`.

## Manual test checklist (optional — E2E covers the happy path)

**Existing workspace order:** backup → `supabase_migrations.sql` → deploy 2.0 to
everyone → `supabase_security.sql`. Never run `supabase_schema.sql` on it.

1. `chrome://extensions` → Developer mode → Load unpacked → this folder.
2. Fresh popup shows **Join your team's workspace** (paste link / code).
3. Admin → Set up a workspace → Supabase → run `supabase_schema.sql` →
   sign up. The first account becomes admin through `register_employee`.
4. Add employees; free tier blocks the 4th until a license is activated.
5. Start → pause → resume → stop. Duration excludes paused time.
6. Close/reopen popup: state restored; sign out and back in: email prefilled.
7. Side panel: timer + Today plan + **Pop out** (Chrome 116+).
8. Enable **Floating timer on web pages**; pill appears and can pause/stop.
9. Turn the database offline (devtools) mid-timer: start/stop still works;
   reconnect and reload — the queue syncs.
10. Admin → Timesheets: pick a person + week, load, approve.
11. Admin → Reports: run a report; check the hours-by-day bars and legend.
12. Run `supabase_migrations.sql` on an existing project, then re-run it
    (idempotent).
13. Deploy `site/` to `clockroach.work`; open `join#<code>` with the extension
    installed — it should connect without pasting.
14. Run `node tools/backup-supabase.mjs` once against staging and confirm the
    JSON row counts match the admin CSV.

## Known limitations / next

- The Supabase SQL is syntax-parsed with the real PostgreSQL grammar
  (`tests/sql/validate.py` → pglast) but has not been executed against a live
  Postgres here. Run it on a staging project before production.
- E2E uses a mocked Supabase API, not a real project; test one real workspace
  before publishing.
- Google Sheets workspaces: pause state is local-only on old sheets; the daily
  worksheet and offline queue are Supabase-first.
- Store screenshots/promo tile are generated in `store/`; the checkout URL on the
  pricing page is a placeholder until Lemon Squeezy/Paddle is set up.
- Manager role is read-only; scoped write policies are a later enhancement.
- Host permissions remain `<all_urls>` (needed for arbitrary self-hosted
  Supabase URLs); narrowing to optional host permissions is a follow-up.
- License private key lives at `tools/license/private-key.pem` (gitignored);
  back it up before issuing real licenses.
