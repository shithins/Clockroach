#!/usr/bin/env bash
# Local pre-release gate. Does not upload or publish anything.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"
VERSION="$(python3 -c "import json;print(json.load(open('manifest.json'))['version'])")"
echo "== Clockroach $VERSION pre-release =="

echo "-- JS syntax"
for f in *.js tools/*.js tools/*.mjs tests/e2e/run.js; do
  [ -f "$f" ] || continue
  node --check "$f" >/dev/null
done

echo "-- Manifest"
python3 -m json.tool manifest.json >/dev/null

echo "-- SQL grammar (optional, needs pglast)"
if [ -x /tmp/pgvenv/bin/python ]; then
  /tmp/pgvenv/bin/python tests/sql/validate.py
else
  echo "   skipped (no /tmp/pgvenv; see tests/sql/validate.py)"
fi

if [ "${SKIP_E2E:-0}" != "1" ] && [ -d /tmp/pw/node_modules ]; then
  echo "-- E2E"
  NODE_PATH=/tmp/pw/node_modules PLAYWRIGHT_BROWSERS_PATH=/tmp/pw-browsers node tests/e2e/run.js
else
  echo "   E2E skipped (set SKIP_E2E=0 and install Playwright to run)"
fi

echo "-- Package"
bash tools/build-extension.sh

echo
echo "Upload candidate: clockroach-$VERSION.zip"
echo "Before publishing: backup DB, run supabase_migrations.sql on staging,"
echo "then follow docs/RELEASE_PROCESS.md."
