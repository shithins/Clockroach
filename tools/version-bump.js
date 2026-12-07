#!/usr/bin/env node
/* Bump the extension version in manifest.json.
 * Usage: node tools/version-bump.js patch|minor|major|2.1.0
 */
const fs = require('fs');
const path = require('path');

const file = path.join(__dirname, '..', 'manifest.json');
const manifest = JSON.parse(fs.readFileSync(file, 'utf8'));
const arg = process.argv[2];
if (!arg) {
  console.error('Usage: node tools/version-bump.js patch|minor|major|x.y.z');
  process.exit(1);
}

let [major, minor, patch] = manifest.version.split('.').map(Number);
if (arg === 'patch') patch += 1;
else if (arg === 'minor') { minor += 1; patch = 0; }
else if (arg === 'major') { major += 1; minor = 0; patch = 0; }
else if (/^\d+\.\d+\.\d+$/.test(arg)) [major, minor, patch] = arg.split('.').map(Number);
else { console.error('Unknown version:', arg); process.exit(1); }

manifest.version = `${major}.${minor}.${patch}`;
fs.writeFileSync(file, JSON.stringify(manifest, null, 2) + '\n');
console.log(`Version -> ${manifest.version}`);
