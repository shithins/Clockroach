# Store assets

Generated with headless Chrome from `slides.html` and `promo.html`.

| File | Size | Use |
|---|---|---|
| `screenshot-1.png` | 1280×800 | Tracker + privacy promise |
| `screenshot-2.png` | 1280×800 | Admin reports + chart |
| `screenshot-3.png` | 1280×800 | Side panel / always-on surfaces |
| `screenshot-4.png` | 1280×800 | One-link onboarding |
| `promo-440x280.png` | 440×280 | Promo tile |
| `store-icon-128.png` | 128×128 | Flattened store icon (no alpha) |

Regenerate:

```bash
for s in 1 2 3 4; do
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" \
    --headless=new --hide-scrollbars --no-sandbox \
    --user-data-dir=/tmp/roach-chrome --virtual-time-budget=1500 \
    --window-size=1280,800 \
    --screenshot="$PWD/store/screenshot-$s.png" \
    "file://$PWD/store/slides.html?s=$s"
done
```

The screenshots use mocked data from `brand/preview/`; replace with real captures
after a final QA pass if the UI changes.
