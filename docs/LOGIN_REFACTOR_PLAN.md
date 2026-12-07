> **Superseded** by the approved 2.0 plan. Join/sign-in separation now ships in `popup.js`; this file is kept for history.

# Login & Onboarding Refactor — Plan

**Status:** proposal (no code changed)
**Scope:** Chrome Web Store build, Supabase backend today, public tool later
**Author:** analysis of `main` @ `0cf960a` · 2026-11-24

---

## 1. Problem

Employees see the **Workspace Invitation Code** field on the login screen. New employees must paste a base64 blob (Supabase URL + anon key) before they can sign in, and several report seeing it repeatedly. It reads as an error to non-technical staff, and it will not survive a public launch.

### What the code does today

- On first run `init()` finds no `backend_type` and calls `showUnifiedLogin(null)` ([popup.js:108-137](../popup.js#L108-L137)).
- `showUnifiedLogin(null)` renders the **invite textarea + name + email + password + submit all at once** ([popup.js:140-189](../popup.js#L140-L189)). This is the screen employees see.
- `connectToWorkspace()` decodes the code and persists `backend_type / supabase_url / supabase_anon_key` to `chrome.storage.local` ([popup.js:426-464](../popup.js#L426-L464)).
- On every later open, the workspace config is read back and `showUnifiedLogin('supabase')` hides the invite field — **email + password only** ([popup.js:124-137](../popup.js#L124-L137)).

So the intended behaviour is "invite once, then normal login". If employees see it repeatedly, the stored workspace is being lost or never persisted in their build.

### Why "every time" is happening — hypotheses to verify

| # | Hypothesis | Why it fits | How to confirm |
|---|---|---|---|
| H1 | **Published store build is older than HEAD.** The invite-code flow was introduced on 2026-07-10 (`0b6a0af`), and `CHROMEWEBSTORE.md` still says v1.0/draft. | If the live build predates the storage-persistence change, it may ask every time. | Compare `chrome://extensions` version with `manifest.json` 1.4; check Store listing version. |
| H2 | **Employees click the reset cog.** The unlabelled gear next to Logout is `resetBackendBtn`, which deletes `backend_type`, URL, key and token ([popup.js:910-921](../popup.js#L910-L921)). | It looks like a settings button; one click wipes the workspace. | Ask an affected employee; add a confirm message and a diagnostics view. |
| H3 | **Fresh Chrome profile / device / reinstall / guest mode.** Extension storage is per-profile. | Common with shared or managed machines. | Check which profile they use; ask if it asks after every Chrome restart or only on new machines. |
| H4 | **Popup session restore throws and they recover by resetting.** `loginWithSupabase`'s error path references a non-existent `$('supabaseSigninForm')` ([popup.js:236,246](../popup.js#L236)), so after a token expiry the popup can show an error with no sign-in form. | The only escape is reset → invite again. | Reproduce with an expired/revoked refresh token. |
| H5 | **Invite email says "paste this code"**, so employees re-paste even when a workspace already exists (the UI shows the field again after H2/H4/H3). | Copy drives the behaviour. | Read a sent invite email; replace with a link. |
| H6 | **Two installs** (unpacked + store). Different extension IDs → different storage partitions. | Each ID has its own `chrome.storage.local`. | Ask for `chrome://extensions` screenshot; remove duplicate installs. |

**Deliverable of the verification step:** one confirmed root cause per affected employee cohort (probably H2 + H4 + H5), and the published version pinned. Do not ship the refactor before this, or we may fix the wrong layer.

---

## 2. Design principle

> **Joining a workspace is a one-time act. Signing in is a recurring act. They must be different screens.**

```
                    ┌──────────────────┐
                    │   No workspace   │
                    └────────┬─────────┘
                             │  (join once)
              ┌──────────────┼───────────────┐
              ▼              ▼               ▼
      Open invite link  Enter invite code  Create workspace
      (join.html)       (collapsed link)   (manager setup)
              └──────────────┼───────────────┘
                             ▼
                    ┌──────────────────┐
                    │ Workspace saved  │◄──────────┐
                    └────────┬─────────┘           │
                             ▼                     │
                    ┌──────────────────┐           │
              ┌─────│  Session valid?  │           │
              │     └────────┬─────────┘           │
         yes  ▼              ▼ no                  │
   ┌──────────────┐   ┌──────────────────┐         │
   │ Tracker app  │   │  Sign-in screen  │─────────┘
   └──────────────┘   │ "Acme Corp"      │  switch workspace
                      │ email prefilled  │
                      └──────────────────┘
```

Invite code never appears on the sign-in screen. It only appears on the join screen, behind "Have an invite code?".

---

## 3. Target UX

### 3.1 Join screen (only when no workspace)

```
🐜 Clockroach
──────────────
Join your team's workspace

[  Open invitation link  ]   ← primary; explains to click the link in the email
   Already installed? The link connects automatically.

▸ Have an invite code?       ← collapsible, secondary (H5 fix)

──────────────
Manager?  Set up a new workspace →
```

- Copy no longer says "paste this code" as the primary action.
- After a link join, the popup opens **already on the sign-in screen**, with a toast "Joined Acme Corp".

### 3.2 Sign-in screen (workspace known, no session)

```
🐜 Clockroach            [Acme Corp]   ← workspace chip
──────────────
Welcome back
jane@acme.com                ← prefilled, editable
[ password ]
              Forgot?
[ Sign in ]
──────────────
Continue as jane@acme.com    ← one-tap when email + refresh token exist
Not your workspace? Switch   ← replaces the cog; asks before clearing
```

- Supabase: silent refresh token auto-resume already works; the screen only appears when refresh fails.
- Google Sheets mode: no password; "Continue as jane@…" is the primary button.
- First-time invited employee: same form, but button reads **"Activate & sign in"** and asks for name + password once (existing sign-in→sign-up fallback in [popup.js:566-622](../popup.js#L566-L622) is reused).

### 3.3 Workspace switcher (public tool)

- Store `workspaces[]`; sign-in screen has a workspace picker when more than one exists.
- "Join another workspace" reuses the join screen.
- "Leave workspace" removes one entry after confirmation (with the current reset behaviour, but explicit and confirmed).

### 3.4 Company/internal channel

Bake `DEFAULT_BACKEND='supabase'`, `DEFAULT_SUPABASE_URL`, `DEFAULT_SUPABASE_ANON_KEY` into the internal build ([config.js:1-5](../config.js#L1-L5)). `init()` already seeds storage from these defaults, so **the join screen never renders**. Publish this as an **unlisted/private** store item so the company's database URL is not exposed in the public listing.

---

## 4. Data model

Keep the existing session keys to minimise blast radius. Add one workspace record; migrate lazily.

```js
// chrome.storage.local
workspace = {
  v: 1,
  id: 'supabase:<sha256(url)[0:12]>',
  type: 'supabase' | 'sheets',
  url, key,                    // supabase only
  name,                        // from invite payload; refreshed from company_settings after sign-in
  joinedVia: 'link' | 'code' | 'default' | 'legacy',
  joinedAt: <epoch ms>
}

pendingWorkspace = { ...same shape }   // written by join.html, confirmed by popup

// unchanged during migration (compat shims):
backend_type, supabase_url, supabase_anon_key,
supabase_token, supabase_refresh_token, supabase_token_expiry,
supabase_user_email, sheets_user_email, spreadsheet_id,
theme, runningTimer, company_settings, lastShownNotification
```

**Migration** (`migrateLegacyWorkspace()` on first init after update):
- If `workspace` missing but `backend_type` present → build `workspace` from old keys, `joinedVia:'legacy'`.
- If only `pendingWorkspace` → render join confirmation.
- Write `workspace` back; keep old keys for one release; remove in 1.6.

**Workspace name:** carried in the invite payload (`n`). Pre-sign-in the extension cannot read `company_settings` (RLS requires auth), so the name must travel with the invite. For legacy workspaces, fall back to the Supabase host (`abcd.supabase.co`) or "Your workspace"; refresh from `company_settings.company_name` after sign-in.

---

## 5. Technical design

### 5.1 Invite payload (v2, backwards compatible)

```json
{ "v": 2, "t": "supabase", "u": "https://xyz.supabase.co", "k": "<anon key>", "n": "Acme Corp" }
```

- Base64url-encoded in the code / URL fragment (fragment keeps it out of server logs).
- `decodeInvite()` accepts: v2 `{v,t,u,k,n}`, v1 `{url,key}`, and the stray `{u,k}` shape currently decoded in the forgot-password handler ([popup.js:487-488](../popup.js#L487-L488)) — fixing that mismatch in the same pass.
- Validate: `https://` (allow `http://localhost` only in dev), URL length < 2 KB, `n` length ≤ 60, key non-empty.
- Link format: `https://<JOIN_HOST>/join.html#<base64url>`.

### 5.2 Join link flow (global solution)

```
Employee clicks link in invite email
        │
        ▼
https://<host>/join.html#<code>          static page, no server
        │  chrome.runtime.sendMessage(<STORE_EXT_ID>, {type:'clockroach.join', code})
        ▼
background.js  chrome.runtime.onMessageExternal
        │  validate sender.origin == JOIN_HOST, validate payload
        ▼
chrome.storage.local.set({ pendingWorkspace })
        │  respond {ok:true, name}
        ▼
join.html: "✅ Acme Corp connected. Click the Clockroach icon."
        │
        ▼
popup opens → sees pendingWorkspace → "Join Acme Corp (xyz.supabase.co)?" [Join] [Cancel]
        │
        ▼
save workspace → sign-in / activate screen
```

- **Confirmation step is mandatory** — a malicious/prefetched link could point at an attacker's Supabase and phish a company password. Never silently activate a workspace from a message.
- `pendingWorkspace` is the only thing an external page may write; it cannot switch an active workspace.
- Store ID is public and hardcoded in `join.js`; add `?ext=<id>` for unpacked testing.

### 5.3 Manifest additions

```json
"externally_connectable": {
  "matches": ["https://<JOIN_HOST>/*"]
}
```

No new `permissions`. Keep the ID stable (store build already is; add `"key"` only if a second unpacked channel is ever needed).

### 5.4 Admin-side invite generation

- `config.js`: `JOIN_BASE_URL` (e.g. `https://clockroach.app/join.html` or `https://shithins.github.io/Clockroach/join.html`) and `STORE_URL` constants. Empty ⇒ fall back to copy-code.
- `admin.js` sidebar ([admin.js:66-72](../admin.html#L66-L72) / [admin.js:174-189](../admin.js#L174-L189)):
  - "Copy invite link" (primary) and "Show code" (secondary).
  - Invite email (mailto + Resend templates, [admin.js:532-596](../admin.js#L532-L596)) switches to: Install → **click this link** → set password.
- Payload includes `n` = `company_settings.company_name` (already loaded in the Nest tab).

### 5.5 Code structure

New `workspace.js` (loaded by popup, admin, and background):
- `decodeInvite`, `encodeInvite`, `buildJoinLink`
- `getWorkspace`, `saveWorkspace`, `clearWorkspace`, `migrateLegacyWorkspace`, `getPendingWorkspace`
- `workspaceId`, `validateWorkspace`

`popup.js` router becomes explicit:
```
init() → migrate → pending? renderJoinConfirm()
                 : workspace? (session? renderApp() : renderSignIn())
                 : renderJoin()
```
Existing markup in `popup.html` is reorganised into `#joinView`, `#signInView`, `#mainView`, `#joinConfirmView`. `showUnifiedLogin()` is deleted (its 3 modes collapse into join / confirm / sign-in).

---

## 6. File-by-file change list

| File | Change | Size |
|---|---|---|
| `workspace.js` (new) | invite codec, storage, migration, id | ~150 lines |
| `popup.html` | split auth views into join / confirm / sign-in sections; remove invite from sign-in | ~60 lines touched |
| `popup.js` | new router; `renderJoin`/`renderSignIn`; prefill email; remember email; switch-workspace confirm; remove `showUnifiedLogin`; fix `supabaseSigninForm`; fix Sheets logout | ~250 lines touched |
| `admin.html` | invite card: link + code buttons | ~15 lines |
| `admin.js` | link generation; email templates; payload name | ~60 lines touched |
| `config.js` | `JOIN_BASE_URL`, `STORE_URL`, `DEFAULT_SHEETS_URL`; keep `DEFAULT_*` | ~15 lines |
| `manifest.json` | `externally_connectable` | 3 lines |
| `background.js` | `onMessageExternal` handler → pending workspace; keep alarms | ~40 lines |
| `join.html` / `join.js` (new) | hosted one-click page | ~120 lines |
| `docs/` | this plan + runbook | — |

No framework, no build step required. Total ≈ 700 lines, mostly mechanical.

---

## 7. Phases & effort

| Phase | Work | Est. | Exit criteria |
|---|---|---|---|
| **0. Verify** | confirm H1–H6 on real installs; pin published version; add temporary diagnostics view | 0.5 d | Root cause documented per cohort |
| **1. Stop the bleeding (internal)** | bake `DEFAULT_*`; repackage; publish **unlisted/private**; email employees "update the extension" | 0.5 d | No invite prompt for internal staff |
| **2. Persistence + sign-in separation** | `workspace.js`, router, sign-in screen, reset→switch confirm, prefill email, fix H4 | 1.5 d | Invite never shown when workspace exists; token-expiry recovers to sign-in |
| **3. Join links** | `join.html`, `externally_connectable`, pending+confirm, admin link/email | 1.5 d | New employee joins from email link with zero paste; confirmation shown |
| **4. Public polish** | workspace picker, switch/leave, name refresh, copy pass, guide refresh | 1 d | Multi-workspace works; guide updated |
| **5. Security prerequisites for public** | RLS fixes, server-side edit limits, manager role, admin XSS escaping, Sheets-mode policy | 2–3 d | See §9 |
| **6. Test & ship** | Playwright E2E, manual matrix, version 1.5, staged publish | 1.5 d | All acceptance criteria pass |

Phases 2–4 are the answer to the reported issue. Phase 5 is a **launch gate for public**, not optional.

---

## 8. Testing

- **Unit (node, no framework):** `decodeInvite` accepts v2/v1/`{u,k}`, rejects http in prod, rejects oversized/invalid payloads; `migrateLegacyWorkspace` produces a workspace from each legacy key combination; `buildJoinLink` round-trips.
- **E2E (Playwright + local mock Supabase):** run a tiny Node server that implements `/auth/v1/token`, `/auth/v1/signup`, `/auth/v1/recover`, `/rest/v1/*` with the schema's RLS semantics; load the unpacked extension (`--load-extension`), open `chrome-extension://<id>/popup.html`.
  - join via code → sign in → close popup → reopen → lands in app (no invite)
  - join via link message → confirm → activate → sign in
  - expired refresh token → sign-in screen (H4 regression)
  - reset/switch workspace → confirmation → join screen
  - sign out → sign-in screen with email prefilled
  - session survives a full browser restart
- **Manual matrix:** fresh profile, existing 1.4 user (migration), store update, Sheets mode, manager role, offline/failed fetch.
- **Store:** verify `externally_connectable` review note; confirm no new permission prompt.

---

## 9. Security review of this design

| Topic | Decision |
|---|---|
| Join link contains URL + anon key | Same exposure as today's code. Acceptable only with airtight RLS. Link is unguessable-ish but **not single-use without a server** — document it. |
| Malicious join link | `pendingWorkspace` + explicit confirmation showing host and name; never auto-activate. |
| External page writes storage | Only `pendingWorkspace`; strict origin check (`sender.origin`), payload validation, size caps, no code execution. |
| Phishing through fake join page | Only your hosted `join.html` origin is in `externally_connectable`; the store listing and invites must link only there. |
| Workspace spoofing by name | Show the host next to the name; name is display-only. |
| Public-launch gate | Fix the audit findings first: employee-directory read access, `company_settings` hiding the Resend key, server-side edit limits, manager RLS, admin XSS escaping, and drop/harden Sheets mode. Joining is only as safe as the database behind it. |

---

## 10. Rollout & rollback

- Ship as **1.5.0**; store updates propagate automatically; storage migration runs once, keeps old keys.
- Keep `showUnifiedLogin` path behind a one-release fallback? No — but keep legacy key reading so a rollback to 1.4 still finds its config.
- Internal channel: publish the pre-baked build first (Phase 1) to stop the pain, then move the public listing to the join-link build.
- Rollback: previous store package is re-publishable; migration is additive (old keys retained), so downgrade is safe for one release.

---

## 11. Acceptance criteria

1. After the first successful join, **no invite/URL field appears** on any later popup open, browser restart, sign-out, or token expiry.
2. A new employee can go from email link → installed → signed in **without pasting anything**.
3. Sign-in screen shows workspace name and prefilled email; "Continue as …" is one click.
4. Token expiry lands on the sign-in screen (no dead end, no reset needed).
5. The gear no longer silently destroys the workspace; switching/leaving requires confirmation.
6. `decodeInvite` handles v2 + both legacy shapes; migration verified on a real 1.4 profile.
7. Public build passes the §9 security gate.

---

## 12. Decisions needed before implementation

1. **Published version** — what version is live on the Store today? (drives H1 and whether Phase 1 alone fixes most reports)
2. **Join page host** — GitHub Pages for now, or a domain you control? (public tool should own the domain; `externally_connectable` must list it)
3. **Public launch gate** — is RLS/XSS hardening (Phase 5) in scope for this round, or is the goal only internal relief first?
4. **Google Sheets mode** — keep it in the public build, or internal-only / deprecate? (it has no real auth)
5. **Invite link lifetime** — static forever is the only option without a server; accept that, or plan a small workspace-registry service later?
