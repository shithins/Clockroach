/**
 * Clockroach offline queue.
 * Timer writes that fail because the network is down are stored locally and
 * replayed in order when the database is reachable again.
 */
(function (global) {
  'use strict';

  const KEY = 'pending_ops';

  function isOfflineError(err) {
    const message = String((err && err.message) || err || '').toLowerCase();
    return message === 'failed to fetch'
      || message.includes('networkerror')
      || message.includes('network error')
      || message.includes('load failed')
      || message.includes('err_internet')
      || message.includes('internet disconnected');
  }

  async function readOps() {
    const stored = await chrome.storage.local.get(KEY);
    return stored[KEY] || [];
  }

  async function writeOps(ops) {
    await chrome.storage.local.set({ [KEY]: ops });
  }

  async function enqueue(op) {
    const ops = await readOps();
    ops.push({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      createdAt: Date.now(),
      ...op
    });
    await writeOps(ops);
    return true;
  }

  async function findSheetsRow(s, entry) {
    if (entry && entry._rowNum) return entry._rowNum;
    const rows = await GoogleAPI.listAll(s.spreadsheet_id, null, 'TimeEntries');
    const match = rows.find(r => r.entry_id === (entry && entry.entry_id));
    return match ? match._rowNum : null;
  }

  async function applyOp(s, op) {
    if (!s.backend_type) throw new Error('Workspace not configured');
    if (op.type === 'insert') {
      if (s.backend_type === 'supabase') {
        await SupabaseAPI.insertRow(s.supabase_url, s.supabase_anon_key, s.supabase_token, 'time_entries', op.row);
      } else {
        await GoogleAPI.appendRow(s.spreadsheet_id, null, 'TimeEntries', null, op.row);
      }
      return;
    }
    if (op.type === 'update') {
      if (s.backend_type === 'supabase') {
        await SupabaseAPI.updateRow(s.supabase_url, s.supabase_anon_key, s.supabase_token, 'time_entries', 'entry_id', op.entry.entry_id, op.patch);
      } else {
        const rowNum = await findSheetsRow(s, op.entry);
        if (!rowNum) throw new Error('Queued entry not found in the sheet');
        await GoogleAPI.updateRow(s.spreadsheet_id, null, 'TimeEntries', null, rowNum, Object.assign({}, op.entry, op.patch));
      }
    }
  }

  async function flush() {
    const ops = await readOps();
    if (!ops.length) return { flushed: 0, left: 0 };
    const s = await chrome.storage.local.get([
      'backend_type', 'supabase_url', 'supabase_anon_key', 'supabase_token', 'spreadsheet_id'
    ]);
    if (!s.backend_type) return { flushed: 0, left: ops.length };

    let flushed = 0;
    const remaining = ops.slice();
    for (const op of ops) {
      try {
        await applyOp(s, op);
        remaining.shift();
        flushed++;
      } catch (err) {
        if (!isOfflineError(err)) {
          console.warn('Clockroach: queued operation rejected', err);
          remaining.shift(); // don't block the queue on a permanent error
        }
        break;
      }
    }
    await writeOps(remaining);
    return { flushed, left: remaining.length };
  }

  async function pendingCount() {
    return (await readOps()).length;
  }

  global.ClockroachOffline = { enqueue, flush, pendingCount, isOfflineError };
})(typeof self !== 'undefined' ? self : this);
