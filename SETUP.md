# Self-Hosted Time Tracker Setup — Clockroach 2.0

Clockroach has no build step. The repository folder is the unpacked extension.

## 1. Load the extension

1. Open `chrome://extensions` and enable **Developer mode**.
2. **Load unpacked** → select this repository folder.
3. Pin the extension. Open it: you will see the join / sign-in screen.

## 2. Create a workspace (manager, Supabase — recommended)

1. Click **Set up a new workspace** in the popup.
2. Choose **Supabase** and follow the in-app guide:
   - Create a project at supabase.com.
   - Open **SQL Editor** and run `supabase_schema.sql` **only for a brand-new
     project**. For an existing workspace follow the upgrade section below.
   - Open **Authentication → Providers → Email** and turn **Confirm email** off.
   - Open **Project Settings → API** and copy the **Project URL** and the
     **anon public key** into the wizard.
3. Sign up in the extension with your admin email. The first account becomes
   the workspace admin.
4. Open **Admin Panel → Settings → License & Billing** and activate your
   license (see below).

## 3. Create a workspace (Google Sheets — legacy)

1. Copy the template spreadsheet linked in the popup.
2. In the sheet: **Extensions → Apps Script**, paste `gas_backend.js`, save.
3. **Deploy → New deployment → Web app**: Execute as **Me**, access
   **Anyone**. Copy the Web App URL into the popup.
4. Add employee emails in the `Employees` sheet (or via the admin panel).

Sheets workspaces are supported but do not offer the daily worksheet, and they
have weaker authentication. Supabase is recommended.

## 4. Invite employees

- **Supabase**: open the Admin Panel and copy the **Workspace Invite Code**
  from the sidebar. Send it with the install link. The employee pastes it once;
  the workspace is remembered and later logins are email + password only.
- **Google Sheets**: send the Web App URL; employees paste it once.

## 5. License (unlimited employees)

The Chrome extension is free for one workspace with unlimited employees. A
one-time $10 Team licence adds manager reports, daily worksheet, smart
reminders, timesheet approvals, advanced exports and the desktop app. Team
includes unlimited workspaces.

```bash
# once: generate the signing keypair (private key stays local)
node tools/license/keygen.js

# issue a key for a buyer
node tools/license/issue.js --plan pro --email buyer@example.com
```

Paste the key into **Admin Panel → Settings → License & Billing**. Verification
is offline; nothing is sent to a server.

## 6. Optional: always-on timer

- Click the panel icon in the popup header to open the **side panel**.
- In the side panel, **Pop out — always on top** opens a Document
  Picture-in-Picture mini widget (Chrome 116+). It stays above other apps while
  Chrome is running.
- Enable **Floating timer on web pages** in the popup to show a draggable pill
  on sites you visit.

## Upgrading an existing workspace (data-safe)

Read `docs/DATA_SAFETY.md` first. Do **not** run `supabase_schema.sql` on an
existing workspace.

1. **Back up**: Supabase dashboard backup, or
   `node tools/backup-supabase.mjs` (see `docs/DATA_SAFETY.md`).
2. **Additive migration**: run `supabase_migrations.sql` in the SQL editor.
   It only adds columns/functions/tables and is safe to re-run. The current
   extension keeps working.
3. **Deploy 2.0**: publish/update the extension and confirm every employee is
   on 2.0 (`chrome://extensions`).
4. **Security migration**: run `supabase_security.sql`. This tightens RLS and
   should only happen after step 3 — the old extension's invite flow depends on
   the older policies.
5. Verify reports, entry counts, and one new login. Monitor for 24–48h.

Release steps are in `docs/RELEASE_PROCESS.md`.
