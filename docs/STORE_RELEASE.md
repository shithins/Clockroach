# Chrome Web Store release — 2.0.0

## Before uploading

- [ ] Database backup taken (`backups/`).
- [ ] Additive migration applied and verified (4 columns, entry count unchanged).
- [ ] Old app still works.
- [ ] New build tested against the real workspace (read + one write, test row deleted).
- [ ] `clockroach-2.0.0.zip` built from the final code.
- [ ] No SQL security migration yet — that waits until everyone is on 2.0.

## 1. Upload the package (draft only)

1. Open https://chrome.google.com/webstore/devconsole
2. Select the **Clockroach** item.
3. Open the **Package** tab.
4. Click **Upload new package** (or “Upload”).
5. Choose `/Users/shithin/Clockroach/clockroach-2.0.0.zip`.
6. Wait for validation. Do **not** click Publish yet.

Expected: version `2.0.0`, no errors.

## 2. Store listing

Use `CHROMEWEBSTORE.md` for the text. Upload:

| Asset | File |
|---|---|
| Screenshot 1 | `store/screenshot-1.png` |
| Screenshot 2 | `store/screenshot-2.png` |
| Screenshot 3 | `store/screenshot-3.png` |
| Screenshot 4 | `store/screenshot-4.png` |
| Promo tile | `store/promo-440x280.png` |

- Category: **Productivity**
- Language: English
- Pricing: **Free** (the optional one-time license is an extra the customer can
  buy outside the store; the free tier is fully usable)

## 3. Privacy & permissions

Fill in the justifications from `CHROMEWEBSTORE.md`:

- `storage` — timer state, workspace connection, preferences.
- `alarms` — reminders.
- `notifications` — reminder notifications with actions.
- `sidePanel` — persistent tracker panel.
- `host_permissions: <all_urls>` — the database URL is chosen by the customer
  (Supabase or Apps Script, including self-hosted); the extension only calls
  that configured database.
- Content script on `http/https` — **opt-in** floating timer pill; never reads
  page content.

Privacy policy URL: `https://clockroach.work/privacy` (or the GitHub `PRIVACY.md`
link until the site page is live).
Data collection: **No**.

## 4. Tester strategy

Publishing a new version updates **everyone** who already has the extension, so
do not publish until you are ready for the whole company.

Options for 1–2 testers before publishing:

1. **Unpacked build** (already done): load the folder on the tester’s Mac in a
   separate Chrome profile. Works today.
2. **Separate unlisted test listing** with a different extension ID: testers
   install it, connect with the same invite code. Extra review cycle.
3. **Publish to everyone** only after the owner’s local test passes — the
   additive migration is already applied and the old app still works, so the
   risk is low.

Recommended for this rollout: owner test (done) → upload draft → publish to the
company → verify everyone is on 2.0 → run `supabase_security.sql`.

## 5. After review

1. Publish 2.0.0.
2. On one employee machine, open `chrome://extensions` and confirm version
   `2.0.0` (Chrome updates within minutes; “Update” button forces it).
3. Have 2–3 employees sign in, start/pause/stop a timer.
4. Check Admin reports still show the same totals.
5. When **all** active employees show 2.0.0, run `supabase_security.sql`.
6. Verify a manager can read their team, an employee can see only their own
   entries, and the admin can still see everything.
7. Keep the previous ZIP and the backup until the next release.

## Rollback

- Re-upload the previous package and publish it.
- If a SQL problem appears, restore the backup from `backups/` or Supabase PITR.
- Never delete the project or run `supabase_schema.sql` on the live workspace.

## Review notes

Chrome Web Store may ask about:

- **Broad host permission**: explain the database URL is customer-chosen and
  can be self-hosted Supabase.
- **Content script**: it is opt-in and renders only a timer pill; no page data.
- **Paid feature**: the listing is free; the optional license unlocks unlimited
  employees. The free tier is fully usable.
