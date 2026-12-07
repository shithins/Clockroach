#!/usr/bin/env bash
# Interactive backup wrapper. Secrets stay in this terminal; they are not sent
# to the chat or stored in shell history.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

echo "Clockroach backup"
echo "You need: Project URL, anon public key, and an admin email/password."
echo

read -r -p "Supabase Project URL: " SUPABASE_URL
read -r -p "Supabase anon public key: " SUPABASE_ANON_KEY
read -r -p "Admin email: " SUPABASE_EMAIL
read -r -s -p "Admin password (hidden): " SUPABASE_PASSWORD
echo
echo

SUPABASE_URL="$SUPABASE_URL" \
SUPABASE_ANON_KEY="$SUPABASE_ANON_KEY" \
SUPABASE_EMAIL="$SUPABASE_EMAIL" \
SUPABASE_PASSWORD="$SUPABASE_PASSWORD" \
node tools/backup-supabase.mjs

echo
echo "Done. Keep the backup folder safe; it contains personal data."
