# Changelog

## 2.0.0 — unreleased

### Added
- New brand: clock/check mark, wordmark, icon set, self-hosted type, palette.
- Pause/resume, quick start, switch task, offline write queue, badge and
  `Alt+Shift+S` shortcut.
- Previous-task resume: switching or starting a new task records the task you
  left. A “Resume previous” control appears while another task runs and in the
  idle tracker. Resuming reopens the same time entry, so the timer continues
  from the previous elapsed time instead of resetting to zero.
- Chrome side panel, Document Picture-in-Picture always-on-top widget, opt-in
  floating timer pill.
- Reminder engine (forgot start/stop/switch, daily summary) with
  Start/Stop/Snooze notification actions and admin settings.
- Daily worksheet + next-day check-in.
- Weekly timesheet approvals and hours-by-day report chart.
- Offline ECDSA licensing; free extension for unlimited employees; $10 one-time Team licence.
- Join links (`clockroach.work/join#<code>`) and a dedicated join screen.
- Static site (`site/`) and store screenshots/promo (`store/`).
- Data-safety and release tooling: `supabase_security.sql`, backup script,
  version bump, release gate.

### Changed
- Login: workspace remembered, email prefilled, no invite code on sign-in.
- Admin: Settings renamed from “Pest Control”, managers read-only.
- Privacy: fonts bundled, no third-party requests, no analytics.
- Removed the click-roach easter egg from the extension popup.
- Added a full-tab employee dashboard showing the personal timer, today/week/
  month totals and only the signed-in employee's recent entries.
- Side panel now offers “Start new task” and “My dashboard”; the popup has a
  single “Resume last/previous” option instead of duplicate resume controls.
- SQL split into additive migrations vs. RLS hardening for safe rollout.

### Fixed
- Expired-session dead end, Sheets logout, invite-code `{u,k}` mismatch.
- Stored XSS in admin dashboard output.
- Pause-aware durations in popup/admin/background.
- Parent-department deletion failure.

### Security
- Self/admin/manager-scoped employee directory and time-entry reads.
- Admin-only integration secrets in `company_settings`.
- Security-definer `register_employee()` for first-admin bootstrap.
- Server-side reduce-only/last-4 edit trigger.

### Data
- No destructive migration. `supabase_schema.sql` is fresh-install only.
- Backup script: `tools/backup-supabase.mjs`.

## 1.4 and earlier
See the git history: dual backends, invite codes, manager scoping, reminders,
reports, and privacy docs.
