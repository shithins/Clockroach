# Desktop app — paid distribution notes

The desktop app and always-on-top widget are part of the $10 one-time Team
licence. The Chrome extension remains free and open source.

## Distribution

- Build signed macOS/Windows binaries and distribute them **only to licence
  holders** (download link after purchase).
- Keep the desktop source in a **private repository**. The current local
  `desktop/` folder is ignored by the public repo; move it to the private repo
  before release.
- The app currently builds and works, but **does not yet require a licence
  key**. Do not distribute the paid build until an offline key screen is added.

## Licence gate to add before release

1. First-run screen: paste the Team licence key.
2. Verify the ECDSA P-256 signature locally with the public key from
   `config.js` (or a Node equivalent).
3. Store the key in the OS keychain/encrypted config.
4. If invalid/missing, show the pricing page; do not connect to the workspace.
5. No phone-home, no licence server.

## Pricing page CTA

The pricing page currently uses an email fallback for the Team licence. Replace
it with the Lemon Squeezy/Paddle checkout URL when the product is live, and
deliver the desktop download link + key after purchase.
