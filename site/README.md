# clockroach.work (static site)

Deploy these files to `clockroach.work` (GitHub Pages, Netlify, Vercel, or the
current host).

- `index.html` — landing
- `pricing.html` — free / $10 Team licence; set `CHECKOUT_URL` to the Lemon
  Squeezy/Paddle checkout link when it is live
- `join.html` — one-click workspace handoff. It sends
  `{type:'clockroach:workspace', code}` to the extension via
  `chrome.runtime.sendMessage`. The extension ID is hardcoded as
  `acnlacpclalmgflndfbgmnfdlgbgeeja`; the manifest lists
  `https://clockroach.work/*` in `externally_connectable`.

The invitation email/admin panel can share links in the form:

`https://clockroach.work/join#<workspace-code>`

Codes are self-contained (Supabase URL + anon key + workspace name), so the
page never talks to a Clockroach server.
