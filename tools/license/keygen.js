#!/usr/bin/env node
/* Generate an ECDSA P-256 keypair for Clockroach licenses.
   Writes tools/license/private-key.pem (gitignored) and prints the public JWK
   to paste into config.js as LICENSE_PUBLIC_KEY. */
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const out = path.join(__dirname, 'private-key.pem');
if (fs.existsSync(out) && !process.argv.includes('--force')) {
  console.error('private-key.pem already exists. Use --force to overwrite.');
  process.exit(1);
}
const { privateKey, publicKey } = crypto.generateKeyPairSync('ec', { namedCurve: 'prime256v1' });
fs.writeFileSync(out, privateKey.export({ type: 'pkcs8', format: 'pem' }));
fs.chmodSync(out, 0o600);
console.log('private key written to', out);
console.log('public JWK (paste into config.js):');
console.log(JSON.stringify(publicKey.export({ format: 'jwk' })));
