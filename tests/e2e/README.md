# E2E smoke test

Runs the real unpacked extension in Chromium and drives the main flows against a
mocked Supabase API. No real database or network is used.

## One-time setup

```bash
mkdir -p /tmp/pw && cd /tmp/pw
npm i playwright@1.65.1
npx playwright install chromium
```

The test launches **Chrome for Testing** (bundled by Playwright) because branded
Chrome 137+ ignores `--load-extension`.

## Run

From the repo root:

```bash
NODE_PATH=/tmp/pw/node_modules \
PLAYWRIGHT_BROWSERS_PATH=/tmp/pw-browsers \
node tests/e2e/run.js
```

If your browser download lives elsewhere, set `CHROME_FOR_TESTING` to the
executable path.

The test needs the license signing key at `tools/license/private-key.pem`
(gitignored). Create it once:

```bash
node tools/license/keygen.js
```

## What it covers

1. Saved-session login, start timer, pause/resume, stop.
2. Side panel quick start, daily worksheet add/complete, next-day check-in.
3. Floating overlay render + pause reaching the timer state.
4. Admin reports chart, weekly timesheets, offline Pro license.
5. Join link → workspace confirmation → sign-in without an invite code.

Screenshots are written to `tests/e2e/artifacts/` (gitignored).

## Mock API

`run.js` intercepts `https://demo.supabase.co/**` and implements the REST/Auth
calls the extension makes (tables, insert/patch, auth token). Extend `baseDb()`
or `handleApi()` when new endpoints are added.
