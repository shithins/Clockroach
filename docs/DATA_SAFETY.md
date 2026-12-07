# Data safety — do not lose the company workspace

The current company data lives in **your** Supabase project (or Google Sheet).
The extension update does not move or delete it. The only things that touch the
database are the SQL files you choose to run:

| File | What it does | Safe on existing data? |
|---|---|---|
| `supabase_migrations.sql` | Adds pause/approval columns, the worksheet table + its RLS, `register_employee()`, the edit trigger, and the department FK. No table/row deletion. | **Yes** — run before deploying 2.0 |
| `supabase_security.sql` | Tightens RLS (employee directory, settings secret, manager reads). Access rules only; no row changes. | Only **after** every employee is on 2.0 |
| `supabase_schema.sql` | Fresh-install schema. Creates all tables from scratch. | **No** — fresh projects only |

`supabase_schema.sql` no longer contains `DROP TABLE` statements, but it is still
a fresh-install file. Never use it to “reset” or upgrade the company workspace.

## 1. Back up first (required)

Pick at least one:

1. **Supabase dashboard → Database → Backups** — confirm daily backups/PITR are
   on for the project. This is the fastest full restore path.
2. **Local JSON backup** (run from the repo, uses an admin login):
   ```bash
   SUPABASE_URL=https://xxxx.supabase.co \
   SUPABASE_ANON_KEY=eyJ... \
   SUPABASE_EMAIL=admin@company.com \
   SUPABASE_PASSWORD='...' \
   node tools/backup-supabase.mjs
   ```
   Writes `backups/<timestamp>/*.json` (gitignored). Treat those files as
   confidential: they contain names, emails, time entries, and possibly the
   workspace's Resend API key.
3. **pg_dump** (if you have the database connection string):
   ```bash
   pg_dump "postgresql://postgres:...@db.xxxx.supabase.co:5432/postgres" \
     --data-only --table='public.*' -f backups/clockroach-data.sql
   ```
4. **Google Sheets workspace**: File → Make a copy (and keep it), or download
   the sheet as `.xlsx`.

Also export the current Admin → Reports CSV for a human-readable copy.

## 2. Staging first

Do not test migrations on the live project first.

1. Duplicate the Supabase project (or create a free staging project).
2. Run `supabase_migrations.sql` there.
3. Deploy the 2.0 extension against staging (`config.js` defaults or the join
   flow with the staging URL).
4. Run the E2E + manual checklist.
5. Only then repeat on production.

## 3. Production rollout order

```
backup
  → supabase_migrations.sql          (additive; old extension keeps working)
  → deploy 2.0 to testers
  → deploy 2.0 to every employee
  → supabase_security.sql            (tightens RLS)
  → monitor for 24–48h
```

Why this order: the **old** extension’s invite flow reads the entire employee
table. Tightening RLS before everyone is on 2.0 can break new hires. The 2.0
extension works with both the old and the new policies, so it can be rolled out
in between.

## 4. Verify after migration

- Admin → Reports loads, totals match a pre-migration CSV.
- Time entries count matches the backup (`time_entries.json` length).
- Start/pause/stop still writes (check Supabase table browser).
- One employee can sign in, one admin can approve a week.
- `worksheet_tasks` table exists (2.0 only).

## 5. Rollback

- **Schema problem**: restore the Supabase backup/PITR snapshot taken in step 1.
- **RLS problem**: the security file changes policies only; you can re-apply the
  previous permissive policies if needed, but prefer restoring the database
  backup and fixing forward.
- **Extension problem**: re-upload the previous `clockroach-<version>.zip` to
  the Chrome Web Store and confirm `chrome://extensions` shows the old version.
  Keep at least the last two ZIPs outside git.
- No migration in these files deletes rows, so ordinary rollback should not
  require data restore.

## 6. Never do this

- Run `supabase_schema.sql` on the company project.
- Run `supabase_security.sql` before the old extension is fully replaced.
- Edit/delete rows in `time_entries` by hand without a backup.
- Commit `backups/`, `.env`, license private keys, or the ZIP to git.
