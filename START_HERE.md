# START HERE

## In one sentence

The new Clockroach is **ready on this Mac**, but **nothing has been uploaded**, and
**no company time data has been changed or deleted**.

## Why you see “405”

The links in the chat point to **files on your Mac** (for example
`docs/DATA_SAFETY.md`). The chat window tries to open them like a web page. They are
not web pages — they are documents — so the chat shows an error (405/404).

**That error has nothing to do with your company data or the app.** The files are fine.

## Open the files the normal way

1. Open **Finder**.
2. Press **Command + Shift + G**.
3. Paste this exact path:

```
/Users/shithin/Clockroach
```

4. Press **Enter**.
5. Double-click **START_HERE.md** (this file), then read
   **docs/DATA_SAFETY.md**.

## What is safe right now

- ✅ The company’s live Supabase database was **not touched**.
- ✅ No time entries were deleted or changed.
- ✅ Nothing was pushed to GitHub.
- ✅ Nothing was published to the Chrome Web Store.
- ✅ The previous version of the extension is still what employees use.

## The safe order (do not skip)

1. **Back up** the company database.
2. **Test** on a copy (staging).
3. **Update** the app for everyone.
4. **Only then** turn on the stricter access rules.

The exact steps are in `docs/DATA_SAFETY.md` and `docs/RELEASE_PROCESS.md`.

## What is new, in plain words

- New logo and a cleaner design.
- Pause / resume, quick start, switch task.
- The timer can stay visible: side panel, small always-on-top window, or a floating bar on web pages.
- Reminders: forgot to start, forgot to stop, forgot to switch, end-of-day summary.
- Plan your day; the next day it asks what you finished.
- Admin: reports, charts, and weekly timesheet approval.
- Invite employees with a link instead of a long code.
- Free up to 3 active employees; $2.99 once for unlimited.

## How to test it safely

Open `docs/HOW_TO_TEST.md` (same folder). The short version:

1. Use a new Chrome profile called **Clockroach Test**.
2. Open `chrome://extensions` → Developer mode → **Load unpacked** → this folder.
3. Click the Clockroach icon → **Explore with demo data**.

Demo mode uses sample data only. It cannot touch the company database.

## What I need from you

Tell me **which link showed 405**, or simply reply:

> walk me through it

…and I’ll give you one step at a time, with nothing technical, starting with the
backup.
