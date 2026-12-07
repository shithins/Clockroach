#!/usr/bin/env node
/* Issue a Clockroach license key.
   Usage: node tools/license/issue.js --plan pro --email buyer@example.com
   Requires tools/license/private-key.pem (create it with keygen.js). */
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

function arg(name, fallback) {
  const i = process.argv.indexOf('--' + name);
  return i >= 0 && process.argv[i + 1] ? process.argv[i + 1] : fallback;
}
const b64url = buf => Buffer.from(buf).toString('base64url');

const plan = arg('plan', 'pro');
const email = arg('email', '');
const keyPath = path.join(__dirname, 'private-key.pem');
if (!fs.existsSync(keyPath)) {
  console.error('Missing private-key.pem. Run keygen.js first.');
  process.exit(1);
}
const privateKey = crypto.createPrivateKey(fs.readFileSync(keyPath));
const payload = { v: 1, plan, issued: new Date().toISOString(), sub: email || undefined };
const data = Buffer.from(JSON.stringify(payload));
const sig = crypto.sign('sha256', data, { key: privateKey, dsaEncoding: 'ieee-p1363' });
console.log(`${b64url(data)}.${b64url(sig)}`);
