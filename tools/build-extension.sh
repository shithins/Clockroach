#!/usr/bin/env bash
# Build a clean Chrome Web Store zip from this folder.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OUT="$ROOT/dist"
VERSION="$(python3 -c "import json;print(json.load(open('$ROOT/manifest.json'))['version'])")"
rm -rf "$OUT"
mkdir -p "$OUT"
FILES=(
  manifest.json popup.html popup.js admin.html admin.js sidepanel.html sidepanel.js employee.html employee.js
  overlay.js background.js config.js timer-core.js timer-actions.js worksheet.js
  license.js offline.js demo-backend.js SETUP.md supabase_schema.sql supabase_migrations.sql supabase_security.sql CHANGELOG.md styles.css guide.html guide.js PRIVACY.md README.md
)
for f in "${FILES[@]}"; do cp "$ROOT/$f" "$OUT/"; done
cp -R "$ROOT/icons" "$OUT/icons"
cp -R "$ROOT/fonts" "$OUT/fonts"
rm -f "$ROOT/clockroach-$VERSION.zip"
(cd "$OUT" && zip -qr "$ROOT/clockroach-$VERSION.zip" .)
echo "Built $ROOT/clockroach-$VERSION.zip"
unzip -l "$ROOT/clockroach-$VERSION.zip" | tail -3
