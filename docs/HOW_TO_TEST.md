# How to test Clockroach (without touching company data)

There is no public test website. Clockroach is a Chrome extension, so you test it
by loading the folder into Chrome. Do this in a **separate Chrome profile** so the
company’s current extension, login, and data stay exactly as they are.

## Easiest: Demo workspace (about 2 minutes)

No database, no Supabase, no company data. Sample company only.

1. Open **Chrome**.
2. Click the **profile icon** (top-right) → **Add** → **Continue without an account**.
3. Name it `Clockroach Test`. A new Chrome window opens.
4. In that window, open:
   ```
   chrome://extensions
   ```
5. Turn on **Developer mode** (top-right).
6. Click **Load unpacked**.
7. Select this folder:
   ```
   /Users/shithin/Clockroach
   ```
8. Pin Clockroach: click the puzzle-piece icon → pin.
9. Click the Clockroach icon → **Explore with demo data**.

You should land on a sample workspace called **Acme Studio (Demo)**.

![Demo workspace](images/demo-mode.png)

## What to try

- **Timer:** pick a project, type a task, Start → Pause → Resume → Stop.
- **Side panel:** click the panel icon in the popup header. Start the last task,
  add a task to Today, and click **Pop out — always on top** (Chrome 116+).
- **Floating pill:** in the popup, tick **Floating timer on web pages**, start a
  timer, then open any website. A small timer pill appears bottom-right.
- **Admin:** click **Admin Panel** in the popup. Try Reports, Timesheets, and
  Settings.
- **Reset:** click **Reset demo** in the popup header to restore the sample data.
- **Leave demo:** click the gear (Switch workspace) to remove the demo workspace.

Demo mode never calls the network and never reads or writes the company’s
database.

## If Chrome asks for permissions

Chrome may say the extension can “read and change data on all sites”. That is
needed because the extension talks to the database URL chosen by the admin
(Supabase or Apps Script) and optionally shows the floating timer. In demo mode
it does not contact any site.

## Where things are

| What | Path |
|---|---|
| Extension folder (load unpacked) | `/Users/shithin/Clockroach` |
| Test package | `/Users/shithin/Clockroach/clockroach-2.0.0.zip` |
| Simple overview | `/Users/shithin/Clockroach/START_HERE.md` |
| Data safety | `/Users/shithin/Clockroach/docs/DATA_SAFETY.md` |
| Release process | `/Users/shithin/Clockroach/docs/RELEASE_PROCESS.md` |

## Testing with your real data (later, optional)

Do not point a test build at the company workspace until you have backed it up.
When ready, the safe way is:

1. Create a **copy** of the company Supabase project (staging).
2. Run `supabase_migrations.sql` on the staging copy.
3. Load the extension in the test profile, choose **Supabase**, and connect it to
   the staging URL + key.
4. Sign in and test. The company workspace is untouched.

The production rollout order (backup → additive migration → deploy 2.0 → security
migration) is in `docs/DATA_SAFETY.md`.
