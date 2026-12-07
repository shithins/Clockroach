# Release process — test every version before it reaches the team

## Rules

1. **Nothing is pushed or published until you sign off.** The current work sits
   in the local working tree; no commits/pushes were made.
2. **Every version is built and tested** with the same gate before distribution.
3. **Data safety comes before features** — back up the database before any SQL.
4. **The previous version stays installable** so you can roll back.
5. **Employees get updates through the Chrome Web Store**, not by reinstalling
   ZIPs. Internal testers can use an unlisted build first.

## Versioning

- Semantic version in `manifest.json` (currently `2.0.0`).
- `node tools/version-bump.js patch|minor|major` updates it.
- Add an entry to `CHANGELOG.md` for every build you hand out.
- The package is `clockroach-<version>.zip` via `tools/build-extension.sh`.

## Per-version checklist

1. **Freeze**: finish code changes; no half-merged features.
2. **Bump** version and write the changelog entry.
3. **Static gate**:
   ```bash
   SKIP_E2E=0 tools/release.sh
   ```
   Runs `node --check`, manifest validation, SQL grammar parse, E2E, and the
   build.
4. **Database gate** (only when SQL changed):
   - Back up production (`docs/DATA_SAFETY.md`).
   - Run the new SQL on a staging duplicate.
   - Run the migration twice (idempotence).
   - Verify counts against the backup.
5. **Manual gate** (10 minutes):
   - Fresh install → join link → sign in.
   - Start → pause → resume → stop.
   - Side panel + Pop out + overlay toggle.
   - Worksheet add/check-in.
   - Admin reports/timesheets.
   - Reminder settings.
6. **Internal testers** (1–3 people):
   - Upload the ZIP as a draft/unlisted Chrome Web Store build, or load the
     unpacked ZIP locally.
   - Confirm login, timer, and that no data is missing.
7. **Rollout**:
   - Publish the store version (or update the unlisted listing).
   - Employees update automatically; verify one machine shows the new version
     in `chrome://extensions`.
   - Run `supabase_security.sql` only after every employee is on 2.0.
8. **Monitor** for 24–48h: support messages, Supabase logs, timer writes.
9. **Archive**: keep the previous two ZIPs and the backup until the next release.

## Publishing to the Chrome Web Store

- Upload the ZIP to the existing listing (same extension ID, so
  `chrome.storage.local` and sessions survive).
- Use **draft/unlisted** first, then public.
- Store updates propagate automatically; no employee action is needed.
- Keep the previous package for rollback (`chrome://extensions` → developer
  mode → Load unpacked for testers; store rollback for everyone else).

## Rollback

- Extension: re-upload the previous ZIP; verify version.
- Database: restore the backup/PITR snapshot; re-run the matching SQL version.
- Never “fix” a bad migration by deleting rows.

## Current release status

- Version: `2.0.0` (uncommitted, not published).
- E2E: passing (`tests/e2e/README.md`).
- SQL: additive migration + security file syntax-validated; not yet executed on
  production.
- Store screenshots/promo: `store/`.
- Site: `site/` (deploy to `clockroach.work`, then set the checkout URL).
