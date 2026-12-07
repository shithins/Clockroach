#!/usr/bin/env node
/* Back up a Clockroach Supabase workspace to local JSON files.
 *
 * Usage:
 *   SUPABASE_URL=https://xxxx.supabase.co \
 *   SUPABASE_ANON_KEY=eyJ... \
 *   SUPABASE_EMAIL=admin@company.com \
 *   SUPABASE_PASSWORD=... \
 *   node tools/backup-supabase.mjs
 *
 * Uses an admin account's session; RLS still applies. Files are written to
 * ./backups/<timestamp>/ and are gitignored because they contain PII and may
 * contain the workspace's Resend API key.
 */
import fs from 'node:fs';
import path from 'node:path';

const URL = (process.env.SUPABASE_URL || '').replace(/\/+$/, '');
const KEY = process.env.SUPABASE_ANON_KEY || '';
const EMAIL = process.env.SUPABASE_EMAIL || '';
const PASSWORD = process.env.SUPABASE_PASSWORD || '';

if (!URL || !KEY || !EMAIL || !PASSWORD) {
  console.error('Missing env. Required: SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_EMAIL, SUPABASE_PASSWORD');
  process.exit(1);
}

const TABLES = [
  'employees',
  'departments',
  'projects',
  'task_presets',
  'time_entries',
  'worksheet_tasks',
  'company_settings'
];

const stamp = new Date().toISOString().replace(/[:.]/g, '-');
const dir = path.join(process.cwd(), 'backups', stamp);
fs.mkdirSync(dir, { recursive: true });

const authRes = await fetch(`${URL}/auth/v1/token?grant_type=password`, {
  method: 'POST',
  headers: { apikey: KEY, 'Content-Type': 'application/json' },
  body: JSON.stringify({ email: EMAIL, password: PASSWORD })
});
if (!authRes.ok) {
  console.error('Login failed:', authRes.status, await authRes.text());
  process.exit(1);
}
const session = await authRes.json();
const token = session.access_token;
if (!token) {
  console.error('Login returned no access token. Is email confirmation enabled?');
  process.exit(1);
}

const summary = {};
for (const table of TABLES) {
  const res = await fetch(`${URL}/rest/v1/${table}?select=*`, {
    headers: { apikey: KEY, Authorization: `Bearer ${token}` }
  });
  if (!res.ok) {
    const text = await res.text();
    console.warn(`- ${table}: skipped (${res.status}) ${text.slice(0, 120)}`);
    summary[table] = { error: res.status };
    continue;
  }
  const rows = await res.json();
  fs.writeFileSync(path.join(dir, `${table}.json`), JSON.stringify(rows, null, 2));
  summary[table] = Array.isArray(rows) ? rows.length : 0;
  console.log(`- ${table}: ${Array.isArray(rows) ? rows.length : 0} rows`);
}

fs.writeFileSync(path.join(dir, 'manifest.json'), JSON.stringify({
  exported_at: new Date().toISOString(),
  supabase_url: URL,
  tables: summary
}, null, 2));

console.log(`\nBackup written to ${dir}`);
console.log('These files contain personal data and possibly secrets. Do not commit or share them.');
