> **Historical analysis of Clockroach v1.4 (2026-08-11).** For the 2.0 implementation see `docs/IMPLEMENTATION_STATUS.md` and `brand/README.md`.

# Clockroach — Complete Project Deep-Dive

> Source: [github.com/shithins/Clockroach](https://github.com/shithins/Clockroach) · cloned to `/Users/shithin/Clockroach`
> Analyzed commit `0cf960a` (2026-08-11, `main`) · report generated 2026-11-24

---

## 1. Snapshot

| Property | Value |
|---|---|
| Repository | `shithins/Clockroach` (public, single owner) |
| Tagline | "Project work hours and employee effort tracker" |
| Type | **Chrome Extension (Manifest V3)** + **Google Apps Script Web App** + **Supabase (Postgres) schema** |
| Version | `1.4` (`manifest.json:4`) |
| Stack | Vanilla HTML/CSS/JS (no framework, no build step); Google Apps Script (V8); PostgreSQL/Supabase |
| Size | 18 tracked files, ~7,400 lines of source; JS ≈ 164 KB, HTML ≈ 76 KB, CSS ≈ 24 KB, SQL ≈ 6 KB |
| Commits | 41, all by `shithins` (two git identities) · 2026-07-06 → 2026-08-11 |
| History / artifacts | No tags, no releases, no CI, no tests, **no LICENSE**, no `package.json`. `clockroach-extension.zip` (1.19 MB) and `icon.png` (1024×1024, 1.1 MB) are committed to the repo. |
| Store | Chrome Web Store ID `acnlacpclalmgflndfbgmnfdlgbgeeja` (URL returns HTTP 200) |
| Docs | `README.md` is 2 lines; `SETUP.md`, `PRIVACY.md`, `CHROMEWEBSTORE.md`, `guide.html` are the real documentation |

There are two unrelated same-named repos on GitHub (`fakhriaunur/clockroach` — a Shell time-sync tool; `Emperoach/clockroach` — a Python staff-attendance app). **This report covers `shithins/Clockroach`**, which matches the local folder name and the project description.

---

## 2. What it actually is (mental model)

Clockroach is a **decentralised, serverless employee time tracker**. There is no Clockroach server. The extension talks **directly** from the browser to a database the customer owns:

1. **Google Sheets mode (easy)** — the customer copies a template spreadsheet, deploys a bound Apps Script Web App ("Execute as: Me", "Access: Anyone"), and pastes the Web App URL into the extension. The extension then reads/writes sheets via `fetch`.
2. **Supabase mode (SQL)** — the customer creates a Supabase project, runs `supabase_schema.sql`, and pastes Project URL + anon key. The extension uses Supabase Auth (email/password) + PostgREST + Row-Level Security.

The product has two surfaces:
- **Popup** (`popup.html` / `popup.js`, 330 px wide) — the employee: start/stop timer, dashboard, edit last-4 durations, notifications, theme.
- **Admin dashboard** (`admin.html` / `admin.js`) — opened as a full tab (`chrome.runtime.getURL('admin.html')`): reports/CSV, employees, projects, departments, task presets, and "Pest Control" settings.

---

## 3. Repository anatomy

| File | Lines | Role |
|---|---:|---|
| `manifest.json` | 20 | MV3 manifest, v1.4 |
| `background.js` | 107 | Service worker: stale-timer alert + scheduled reminder alarms |
| `popup.html` / `popup.js` | 352 / 1,401 | Employee popup: auth, timer, dashboard, edit modal, roach easter egg |
| `admin.html` / `admin.js` | 604 / 1,807 | Admin tab: 6 sub-views + 4 edit modals |
| `config.js` | 420 | **API client layer**: `GoogleAPI` + `SupabaseAPI`. Shared by both pages. |
| `gas_backend.js` | 201 | *Current* Google Apps Script backend (generic table CRUD API) |
| `Code.gs` | 523 | *Legacy* Apps Script backend (domain-specific actions). **Unused by current UI — stale.** |
| `supabase_schema.sql` | 173 | Postgres schema, RLS policies, seed data |
| `styles.css` | 1,197 | Design system: dark/light glass theme, components, roach animations |
| `guide.html` / `guide.js` | 426 / 9 | Standalone onboarding/user guide (own inline CSS, theme-aware) |
| `PRIVACY.md` | 50 | Chrome Web Store privacy policy |
| `CHROMEWEBSTORE.md` | 94 | Store listing copy + asset checklist (stale: says v1.0, draft) |
| `SETUP.md` | 47 | Setup steps **(stale: references a non-existent `apps-script/Code.gs` and the legacy 5-tab design)** |

Data flow: `popup.html`/`admin.html` → `config.js` (`GoogleAPI`/`SupabaseAPI`) → fetch → Apps Script Web App **or** Supabase REST/Auth. `background.js` reads `chrome.storage.local` only.

---

## 4. Architecture

```
┌──────────────────────────── Chrome Extension (MV3) ────────────────────────────┐
│                                                                                │
│  popup.html ── popup.js ─┐                                                     │
│  admin.html ── admin.js ─┼── config.js ──┬── GoogleAPI ──fetch──► Apps Script   │
│  guide.html  ── guide.js ┘               │                        Web App       │
│                                          └── SupabaseAPI ─fetch──► Supabase      │
│                                                                  Auth + REST   │
│  background.js (service worker)                                                │
│    • alarm 'staleTimerCheck'  (every 30 min while a timer runs)                │
│    • alarm 'notificationTick' (every 1 min; compares HH:MM to settings)        │
│    • chrome.notifications                                                    │
│                                                                                │
│  chrome.storage.local: backend_type, supabase_{url,anon_key,token,refresh},   │
│    token expiry, spreadsheet_id, sheets_user_email, theme, runningTimer,      │
│    company_settings cache, lastShownNotification                              │
└────────────────────────────────────────────────────────────────────────────────┘
```

### 4.1 Google Sheets topology

```
Extension ──GET  <webapp>?table=Employees ─────────────► doGet(e)
Extension ──POST <webapp> {action, table, data, ...} ───► doPost(e)
                                                         ├─ insert  → appendRow
                                                         ├─ update  → setValue by rowNum or queryCol
                                                         └─ delete  → deleteRow
                                                         ↳ getOrCreateSheet() auto-creates missing tabs
```

`gas_backend.js` is a **generic** API: `getSheetData()` returns each row as an object plus `_rowNum` (1-indexed sheet row), which the client relies on for Sheets-mode updates/deletes. `getOrCreateSheet()` knows the six table headers and auto-creates tabs. Inserting an `Employees` row triggers a `MailApp.sendEmail` welcome mail with the Web App URL as the "invite code".

`Code.gs` is the **pre-refactor** backend (`getEmployee`, `startTimer`, `getReport`, `archiveOldEntries`, `sendForgottenTimerEmails`, monthly/yearly automation triggers). It is not called by today's UI and its `listAll` doesn't return `_rowNum`, so following `SETUP.md` (which says paste `Code.gs`) would break the extension.

### 4.2 Supabase topology

```
Extension ──POST {url}/auth/v1/token?grant_type=password ─► access_token + refresh_token
          ──GET  {url}/rest/v1/<table>?select=*           ─► rows (Bearer token + apikey)
          ──POST/PATCH/DELETE {url}/rest/v1/<table>       ─► CRUD (RLS enforced)
          ──POST {url}/auth/v1/recover                    ─► password reset email
```

`SupabaseAPI.verifyToken()` silently refreshes the JWT when it is within 2 minutes of expiry, using `supabase_refresh_token` from `chrome.storage.local` (`config.js:171-201`).

---

## 5. Data model

Six logical tables, identical in payload shape across both backends:

| Table | Columns (Sheets header arrays in `popup.js:37-43`, `admin.js:23-30`) |
|---|---|
| `Employees` / `employees` | `employee_id, email, name, department, role, active` |
| `Departments` / `departments` | `department_id, department_name, parent_department` |
| `Projects` / `projects` | `project_id, project_name, department, active` |
| `TaskPresets` / `task_presets` | `task_id, task_name, department, active` |
| `TimeEntries` / `time_entries` | `entry_id, employee_email, project_id, project_name, department, task_description, start_time, end_time, duration_minutes` |
| `CompanySettings` / `company_settings` | `setting_key, setting_value` |

Relationships (Supabase, `supabase_schema.sql`):
- `departments.parent_department → departments.department_name` (self-FK, name-based)
- `employees.department → departments.department_name` (SET NULL on delete)
- `task_presets.department → departments.department_name` (SET NULL on delete)
- `time_entries.employee_email → employees.email` (CASCADE on delete)
- `projects.department` is a **comma-separated text list** (e.g. `"Development, Marketing"`) — no join table.

Key design characteristics:
- **Name-based foreign keys** rather than IDs for departments. Renaming a department relies on `ON UPDATE CASCADE` in Supabase; in Sheets mode nothing cascades, and `employees.department` / `project.department` strings silently orphan.
- **Denormalisation**: `project_name` and `department` are copied into each time entry at write time, so reports survive later renames.
- **Deep department hierarchy**: `parent_department` supports arbitrary nesting; `admin.js:258-277` computes full paths (`A > B > C`) and recursive children, with cycle protection only in the *edit* dropdown.
- IDs are client-generated `Math.random().toString(36).substring(2,10)` (8 chars) — not UUIDs.

---

## 6. Auth & onboarding flows

### 6.1 First run (`popup.js:74-138`)
1. Reads `backend_type` and credentials from `chrome.storage.local`.
2. Falls back to `DEFAULT_BACKEND` / `DEFAULT_SUPABASE_URL` / `DEFAULT_SUPABASE_ANON_KEY` in `config.js` (all empty by default) so an org can pre-bake config.
3. No backend → unified login. Stored session → silent re-login.

### 6.2 Google Sheets login (`popup.js:192-219`)
The user types **any email** into the form plus the Web App URL. The extension fetches the whole `Employees` sheet and checks that the email exists and `active` is truthy. **No password, no Google OAuth, no token.** The email string itself is the identity. (`chrome.identity`/`oauth2` were removed from the manifest in v1.0 — see git history.)

### 6.3 Supabase login / activation (`popup.js:511-651`, `config.js:203-306`)
- Invite code = base64 of `{url, key}` generated in the admin sidebar (`admin.js:176-177`).
- `connectToWorkspace()` decodes it and probes `/auth/v1/token?grant_type=password` with a dummy user; a 400 counts as "reachable".
- Try **sign-in** → load employee row. If missing and the workspace is empty (or has no active admin), the user is auto-created as **admin owner** (`popup.js:583-599`).
- Otherwise fall back to **sign-up** (`SupabaseAPI.signUp`), which creates the Supabase Auth user, then verifies the email exists and is active in `employees`. Error text is mapped ("already registered" → "Invalid login credentials").
- Token + refresh token + expiry persisted; `loginWithSupabase` re-reads the employee row and blocks inactive accounts.
- **Forgot password** → `/auth/v1/recover`.

### 6.4 Roles
`admin` | `manager` | `employee`.
- Popup: `adminLink` shown only when `role === 'admin'` (`popup.js:262-266`).
- Admin page: requires `admin` **or** `manager` (`admin.js:196-204`); managers get scoped views (their department only) and lose the "Pest Control" tab (`admin.js:208-212`).

---

## 7. Employee features (popup)

- **Tracker tab**: department-filtered project `<select>`; task description with `<datalist>` of department task presets; Start/Stop. Timer circle renders `HH:MM:SS` from `start_time`. State is server-reconstructed on popup open (no local timer trust).
- **Dashboard tab**: "This Week" / "This Month" hour totals (Monday-based week), recent completed entries, sort toggle, per-entry duration, pencil button on the **latest 4 entries**.
- **Edit modal**: can only **reduce** duration (hours + minutes), never increase; recalculates `end_time = start_time + newDuration`. This "Clockify-style" rule is enforced **client-side only** and again in legacy `Code.gs` (unused); the live backends don't enforce it.
- **Theme**: dark default, light toggle persisted in `chrome.storage.local`.
- **Notifications**: `background.js` fires end-of-day/2-hour stale alerts for a running timer, plus four configurable workplace reminders (morning, lunch start, lunch end, evening) matched to the minute.
- **Easter egg**: clicking any control spawns an animated SVG cockroach carrying a clock (`popup.js:1315-1399`, `styles.css:1080-1190`), plus "roach spinner" loaders. `guide.js` is just theme bootstrapping for the guide tab.

---

## 8. Admin dashboard

| Tab (`data-tab`) | Capabilities |
|---|---|
| **Reports & Analytics** | Filters: employee, multi-select projects, department, start/end date; quick presets (Today, Yesterday, This Week, Last Week, This Month, Last Month, Last 3 Months); totals in `HH:MM:SS`; "By Employee"; "By Project & Contributors"; daily breakdown (only when one employee + one project selected); sortable detail table; **CSV export**. |
| **Employees** | Add (email/name/department/role), edit modal, activate/deactivate, delete, live "Tracking / Offline" status with elapsed time, manager "Stop Timer", header counts `Tracking / Active / Total`. |
| **Projects** | Add with multi-department checkboxes, edit modal, activate/deactivate, delete. |
| **Departments** | Add with optional parent (nested hierarchy), edit (path display + loop-protected parent list), delete. |
| **Task Presets** | Add, edit, delete, department scope. |
| **Pest Control (Settings)** | KPIs (weekly hours, active employees tracking, active projects), tracking-compliance progress bars (target 20 h/week, bottom 5), cold-project list, and a settings accordion: company name, invitation delivery (mailto vs **Resend API** with key/sender), global notification schedule, and a double-confirm "Delete Company Workspace" that wipes every table row. |

Data access is abstracted by `dbListAll/dbInsert/dbUpdate/dbDelete` (`admin.js:75-113`), which map logical names to Supabase table names and branch on `backendType`. Managers get client-side department filtering on departments, employees, projects, tasks, and reports.

---

## 9. Timer, notifications & reliability mechanics

- **Start** (`popup.js:924-972`): inserts an open `TimeEntries` row (`end_time` null), caches `runningTimer = {entry_id, started_at}` in storage, creates `staleTimerCheck` alarm every 30 min.
- **Stop** (`popup.js:974-1011`): updates `end_time` + `duration_minutes` (rounded minutes), clears alarm + cache.
- **Recovery**: on popup open, an open entry for the user is detected from the DB and the running UI is restored — resilient to browser restarts.
- **Admin Stop Timer**: computes duration from timestamps and patches the entry.
- **Stale filtering**: entries with `start_time` older than 16 h are treated as stale (excluded from "tracking" counts).
- **Reminders**: `notificationTick` runs every 60 s, reads cached `company_settings`, compares `HH:MM`, deduplicates per day via `lastShownNotification`.

---

## 10. Design system

- Dark-first "glass" theme via CSS custom properties (`:root`), light variant on `body.light-theme`. Indigo/emerald/rose accents, Inter font imported from Google Fonts.
- Components: buttons, tabs, cards, sidebar layout, tables, badges, multiselect, accordions, timer ring, stat cards, modals, roach loader/spinner, click-roach animation.
- The branding is a cockroach holding a clock; the settings tab is literally named "Pest Control".
- Inline styles are used heavily inside HTML/JS strings (no CSS-module discipline); `guide.html` carries its own duplicated token block.

---

## 11. Security & privacy analysis

*(Severity is my assessment, not the vendor's. Evidence is `file:line` at commit `0cf960a`.)*

| # | Sev | Finding | Evidence |
|---|---|---|---|
| S1 | **Critical** | **Stored XSS from employee → admin.** Employee-controlled `task_description` is interpolated into admin HTML without escaping; `admin.js` has no `escapeHtml` (popup does). Combined with `host_permissions: <all_urls>`, injected script running in `chrome-extension://…/admin.html` can read the Supabase JWT from `chrome.storage.local` and POST it anywhere. | `admin.js:446`, `admin.js:964`, `admin.js:1016`; no sanitizer in `admin.js`; `manifest.json:8-10`; contrast `popup.js:1301` |
| S2 | **Critical/High** | **Google Sheets mode has no authentication at all.** Identity = a typed email string checked against a readable sheet. The Apps Script Web App is deployed with access "Anyone", so the URL (the "invite code") grants **full read/write** of every table to anyone who has it. No password, token, signature, or rate limit. | `popup.js:192-219`, `popup.js:545-563`, `gas_backend.js` `doGet/doPost`, `SETUP.md` |
| S3 | High | **Over-broad Supabase RLS.** `employees` SELECT is `using (true)` → any authenticated user (including a self-signed-up outsider with the invite code) can dump the whole staff directory (PII). `company_settings` SELECT is also `true` → the **Resend API key** stored there is readable by every employee. | `supabase_schema.sql:86-87`, `158-162` |
| S4 | High | **"Clockify-style limits" are client-side only.** Supabase UPDATE policy lets a user rewrite *any* field of their own entries (inflate durations, change `start_time`); the "last 4 / reduce-only" rule lives only in the popup. Sheets mode likewise accepts arbitrary `update` posts. | `supabase_schema.sql:127-130`; rule only at `popup.js:1220-1231`; legacy server check in unused `Code.gs:301-347` |
| S5 | High | **`manager` role is broken in Supabase mode.** `is_admin()` checks `role = 'admin'` only, so managers cannot write employees/projects/departments/tasks (the admin UI still offers those buttons → alerts) and cannot read others' `time_entries` (the reports tab filters client-side but the rows never arrive). Works only in Sheets mode. | `supabase_schema.sql:63-74,117-133`; `admin.js:196`, `admin.js:843-846` |
| S6 | Medium | **Workspace takeover on a fresh/unpopulated DB.** First authenticated user to sign up when `employees` is empty becomes `admin`; re-running `supabase_schema.sql` starts `DROP TABLE … CASCADE` (data wipe) and re-opens that window. Invite code is only base64 of URL+anon key. | `popup.js:583-599`; `supabase_schema.sql:6-11`, `89-94` |
| S7 | Medium | Secrets in a shared table (`resend_api_key` in `company_settings`) plus stored in `chrome.storage.local` in plaintext; no encryption. | `admin.js:1752-1758`; `schema:151-162` |
| S8 | Medium | `<all_urls>` host permission is far wider than needed (Supabase URL + `script.google.com` would suffice) and the store-justification table omits it. Store review and enterprise-blocklisting risk. | `manifest.json:8-10`; `CHROMEWEBSTORE.md:60-68` |
| S9 | Low | No session revocation/list, no brute-force throttling (Supabase defaults aside), no audit log of admin actions or duration edits. | — |
| S10 | Low | `departments.parent_department` FK lacks `ON DELETE SET NULL`, so deleting a parent department with children errors; `employees.department` SET NULL silently unassigns staff. | `supabase_schema.sql:17,24` |
| S11 | Low | Privacy claims ("no data collected") are mostly fair, but `employees`/`settings` readability by any authenticated account is a real exposure the policy doesn't mention. | `PRIVACY.md`; `supabase_schema.sql:86-87,158-159` |

---

## 12. Verified bugs & inconsistencies

| # | Bug | Evidence | Impact |
|---|---|---|---|
| B1 | `$('supabaseSigninForm')` is referenced but **does not exist** in `popup.html` → TypeError in the error paths of `loginWithSupabase`. | `popup.js:236,246` vs `popup.html` | On token expiry/deactivation the user sees "Session expired" but **no sign-in form** — dead end. |
| B2 | Dead Google Sign-In path calls `GoogleAPI.getAuthToken(true)`, which is **not defined** in `config.js`. The button is always hidden. | `popup.js:399-423,408`; `config.js` | Vestigial code; throws if ever reached. |
| B3 | Logout in Sheets mode calls `chrome.identity.removeCachedAuthToken`, but `identity` is **not in the manifest** → throws, caught, page reloads **without clearing** `backend_type`/`sheets_user_email` → instantly re-authenticates. | `popup.js:1284-1299`; `manifest.json:7` | "Logout" is a no-op in Sheets mode. |
| B4 | Invite-code decode mismatch: admin encodes `{url, key}`; forgot-password decodes `{u, k}`. | `admin.js:176-177` vs `popup.js:487-488` | Reset password fails with "Invalid Workspace Invitation Code" on fresh installs. |
| B5 | `adminLink` is shown only for `role === 'admin'`, yet `admin.html` explicitly supports managers. | `popup.js:262-266`; `admin.js:196` | Managers can't reach the panel from the UI (must open `chrome-extension://…/admin.html` manually). |
| B6 | `sheetLink.href` is set to the **Apps Script Web App URL**, labelled "Google Sheet". | `popup.js:212` | Opens a JSON error page instead of the spreadsheet. |
| B7 | Duration is computed two different ways: popup stores rounded `duration_minutes`; admin reports recompute `end_time − start_time` (seconds), ignoring `duration_minutes`. | `popup.js:983`; `admin.js:1076-1079` | Sub-minute discrepancies; entries with missing `end_time` count as 0 in reports but may have a duration. |
| B8 | `quickWeek` is Sunday-based; weekly stats and `quickLastWeek` are Monday-based. | `admin.js:1106-1113` vs `admin.js:1617-1622`, `popup.js:1069-1073` | "This Week" preset disagrees with dashboard totals. |
| B9 | UTC date slicing (`toISOString().slice(0,10)`) for date filters. | `admin.js:1089-1155` | In IST (+05:30) the "Today" boundary is shifted by 5.5 h; early-morning entries land on the wrong day. |
| B10 | Reminder schedule is read from a `company_settings` cache written only when the popup opens. | `popup.js:320`; `background.js:56-58` | Settings changes don't reach the service worker until each employee reopens the popup. |
| B11 | No server-side uniqueness for "one open timer per employee"; start checks only the list fetched at login. Two popups/tabs can create two open entries. | `popup.js:346,924-965`; no partial unique index in `supabase_schema.sql` | Duplicate open timers; admin picks the first match. |
| B12 | Reports fetch **all** `time_entries` and filter client-side. | `admin.js:840` | Fine for a small team; O(n) network + memory at scale (and Sheets payload limits). |
| B13 | CSV injection: values starting with `= + - @` are not prefixed; newlines in task text break rows. | `admin.js:1044-1073` | Opening exports in Excel can execute formulas. |
| B14 | `guide.html` contains literal Markdown `**bold**` inside HTML (pasted from Markdown). | `guide.html:344,352,374-376,397,402-404,416` | Asterisks render verbatim. |
| B15 | `getDepartmentFullPath` has no cycle guard (only the edit dropdown prevents new cycles). | `admin.js:258-267` | Corrupt data ⇒ infinite recursion / stack overflow. |
| B16 | `icon.png` is 1024×1024 / 1.1 MB but the manifest declares a 128 px icon; the store pack is 1.19 MB. | `manifest.json:17-19`; `icon.png`; `clockroach-extension.zip` | Unnecessarily heavy CRX, slow load. |
| B17 | Admin's department delete doesn't reassign children (see S10). | `admin.js:353-367` | FK error surfaced as raw alert. |
| B18 | `Code.gs` and `SETUP.md` describe a different backend than the one the UI calls. | `SETUP.md:7`; `Code.gs` vs `config.js`/`gas_backend.js` | A new deployer following SETUP.md gets a broken install. |

---

## 13. Documentation drift / release readiness

- `SETUP.md` — **stale**: references `apps-script/Code.gs` (doesn't exist), `initSheets`, 5 tabs with sample data. Current path is the copy-template + `gas_backend.js` flow described in `popup.html`/`guide.html`.
- `CHROMEWEBSTORE.md` — **stale**: version history only lists 1.0 (draft), while the manifest is 1.4; permissions table omits `host_permissions`; all three screenshots are still "Not created"; contact email is `shithin@example.com`; publisher "Clockroach Team".
- `README.md` — 2 lines; the real intro lives in `guide.html` and `CHROMEWEBSTORE.md`.
- `PRIVACY.md` — decent, but doesn't disclose that authenticated workspace members can read the employee directory and the settings table (S3).
- No `LICENSE` on a public repo (= all rights reserved by default), no tests, no CI, no linter config, no versioning/tags.
- Repo hygiene: build artifacts (`clockroach-extension.zip`) and a 1 MB PNG are tracked; `.gitignore` only ignores `.DS_Store`.

Store listing itself appears live (HTTP 200) despite the doc saying "Draft".

---

## 14. Prioritised recommendations

**Must fix before wider rollout**
1. **S1 XSS**: escape all dynamic strings in `admin.js` (at minimum `task_description`, `project_name`, `department`, names, emails) or build DOM nodes with `textContent`. Consider narrowing `host_permissions` to the configured backend domain at runtime.
2. **S2 Sheets auth**: require at least a per-workspace shared secret / HMAC in the Apps Script calls, or move Sheets users to a real auth flow. At minimum, document Sheets mode as trusted-LAN-only.
3. **S3 RLS**: restrict `employees` SELECT to co-workers in the same department (or self + admins), and move `resend_api_key` out of `company_settings` into a secrets store / admin-only table.
4. **S4 server-side edit limits**: enforce "reduce-only, last-4" in Supabase via a `SECURITY DEFINER` RPC or a trigger, not just the popup.
5. **S5 managers**: either grant managers a dept-scoped RLS policy or hide manager write actions; align `adminLink` visibility.

**Should fix**
6. B1 null-deref dead end; B3 real logout (add `identity` back or clear storage); B4 invite-code key mismatch; B6 Sheet link.
7. B7/B8/B9 unify duration + week-start + local-date logic in one helper.
8. B10 push settings updates to the service worker (`chrome.storage.onChanged`).
9. B11 partial unique index on open entries (`create unique index … on time_entries(employee_email) where end_time is null`).
10. B12 server-side date/department filtering for Supabase reports; paginate.

**Polish**
11. Refresh `README.md`, `SETUP.md`, `CHROMEWEBSTORE.md`; delete or clearly mark `Code.gs` as legacy; add `LICENSE`; add a `package.json` with a lint script; stop tracking the ZIP; resize `icon.png` to 128×128; create screenshots; fill real support email.
12. Replace `Math.random()` IDs with `crypto.randomUUID()`.
13. Add a `parent_department` delete rule (`ON DELETE SET NULL`) and cycle validation at write time.

---

## 15. How to run it locally (as designed)

1. `chrome://extensions` → Developer mode → **Load unpacked** → select the repo folder (it is the extension root).
2. Pick a backend in the popup and follow the in-app wizard:
   - **Supabase**: create project → paste `supabase_schema.sql` in the SQL editor → disable "Confirm email" → paste URL + anon key → first signup becomes admin.
   - **Google Sheets**: copy the template spreadsheet → Extensions ▸ Apps Script → paste `gas_backend.js` → Deploy ▸ Web app (Execute as Me, Anyone) → paste URL.
3. Sign in with an email that exists (and is active) in `employees`.
4. Admin panel: `chrome-extension://<extension-id>/admin.html`.

There is no build, install, or test step — the repo folder **is** the unpacked extension.

---

## 16. One-paragraph summary

Clockroach is a self-hosted, serverless employee time tracker shipped as a Manifest V3 Chrome extension (v1.4) that talks directly to either a Google Sheets + Apps Script Web App backend or a Supabase Postgres instance. It offers a polished dark/light employee popup (timer, dashboard, reduce-only edits of the last four entries, scheduled reminders, a cockroach easter egg) and a six-tab admin dashboard (reports + CSV, employees with live tracking status, projects, nested departments, task presets, and a "Pest Control" settings/compliance view). The architecture is genuinely decentralised and the UX is well-developed, but the security model is thin: Sheets mode has no real authentication, Supabase RLS is broader than intended, the advertised edit limits are client-side only, and an unescaped employee-supplied task description gives a stored-XSS path into the admin page — alongside several smaller wiring bugs (dead Google-auth path, broken Sheets logout, invite-code mismatch, manager-role gaps). It reads like a capable, fast-moving solo internal-tool build rather than a hardened product.
