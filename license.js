/**
 * Clockroach offline license.
 * Key format: base64url(payload) + "." + base64url(ECDSA P-256 signature).
 * Verified locally with WebCrypto; nothing is sent anywhere.
 */
(function (global) {
  'use strict';

  const STORAGE_KEY = 'license';

  function b64urlToBytes(value) {
    const normalized = String(value).replace(/-/g, '+').replace(/_/g, '/');
    const padded = normalized + '==='.slice((normalized.length + 3) % 4);
    const raw = atob(padded);
    const bytes = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
    return bytes;
  }

  async function verify(key) {
    const parts = String(key || '').trim().split('.');
    if (parts.length !== 2) throw new Error('That does not look like a license key.');
    const payloadBytes = b64urlToBytes(parts[0]);
    const signature = b64urlToBytes(parts[1]);
    const payload = JSON.parse(new TextDecoder().decode(payloadBytes));

    const publicKey = await crypto.subtle.importKey(
      'jwk', LICENSE_PUBLIC_KEY,
      { name: 'ECDSA', namedCurve: 'P-256' },
      false,
      ['verify']
    );
    const valid = await crypto.subtle.verify(
      { name: 'ECDSA', hash: 'SHA-256' },
      publicKey,
      signature,
      payloadBytes
    );
    if (!valid) throw new Error('This license key is not valid.');
    return payload;
  }

  async function getLicense() {
    try {
      const stored = await chrome.storage.local.get(STORAGE_KEY);
      if (!stored[STORAGE_KEY]) return null;
      return await verify(stored[STORAGE_KEY]);
    } catch (err) {
      return null;
    }
  }

  async function plan() {
    const license = await getLicense();
    return license && license.plan === 'pro' ? 'pro' : 'free';
  }

  async function isPro() {
    return (await plan()) === 'pro';
  }

  async function activate(key) {
    const payload = await verify(key);
    await chrome.storage.local.set({ [STORAGE_KEY]: String(key).trim() });
    return payload;
  }

  async function deactivate() {
    await chrome.storage.local.remove(STORAGE_KEY);
  }

  global.ClockroachLicense = { verify, getLicense, plan, isPro, activate, deactivate };
})(typeof self !== 'undefined' ? self : this);
