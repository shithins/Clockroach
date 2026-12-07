/**
 * Clockroach shared timer actions.
 * Used by the side panel and mini widget so every surface writes the same way.
 * Requires config.js (GoogleAPI / SupabaseAPI) and timer-core.js.
 */
(function (global) {
  'use strict';

  const KEYS = [
    'backend_type', 'supabase_url', 'supabase_anon_key', 'supabase_token',
    'spreadsheet_id', 'runningTimer', 'current_employee', 'last_task', 'previous_task'
  ];

  async function context() {
    return chrome.storage.local.get(KEYS);
  }

  async function findSheetsRow(s, entryId) {
    const rows = await GoogleAPI.listAll(s.spreadsheet_id, null, 'TimeEntries');
    const match = rows.find(r => r.entry_id === entryId);
    return match ? match._rowNum : null;
  }

  async function patchEntry(s, entry, patch) {
    try {
      if (s.backend_type === 'supabase') {
        await SupabaseAPI.updateRow(
          s.supabase_url, s.supabase_anon_key, s.supabase_token,
          'time_entries', 'entry_id', entry.entry_id, patch
        );
        return;
      }
      const rowNum = entry._rowNum || await findSheetsRow(s, entry.entry_id);
      if (!rowNum) throw new Error('Entry row not found in the sheet.');
      await GoogleAPI.updateRow(
        s.spreadsheet_id, null, 'TimeEntries', null, rowNum,
        Object.assign({}, entry, patch)
      );
    } catch (err) {
      if (typeof ClockroachOffline !== 'undefined' && ClockroachOffline.isOfflineError(err)) {
        await ClockroachOffline.enqueue({ type: 'update', table: 'TimeEntries', entry, patch });
        return;
      }
      throw err;
    }
  }

  function sameTask(a, b) {
    return !!a && !!b &&
      String(a.project_id || 'none') === String(b.project_id || 'none') &&
      String(a.task_description || '').trim().toLowerCase() === String(b.task_description || '').trim().toLowerCase();
  }

  function taskSnapshot(entry, stoppedAt) {
    const snap = {
      entry_id: entry.entry_id,
      start_time: entry.start_time,
      paused_seconds: ClockroachTimer.pausedSeconds(entry),
      project_id: entry.project_id || 'none',
      project_name: entry.project_name || 'No Project',
      department: entry.department || '',
      task_description: entry.task_description || '',
      employee_email: entry.employee_email || ''
    };
    if (entry._rowNum !== undefined) snap._rowNum = entry._rowNum;
    if (stoppedAt) snap.stopped_at = stoppedAt;
    return snap;
  }

  async function resumeEntry(previous) {
    const s = await context();
    if (s.runningTimer) return { ok: false, reason: 'running' };
    if (!previous || !previous.entry_id || !previous.start_time) return { ok: false, reason: 'missing' };

    const now = Date.now();
    const stoppedMs = previous.stopped_at ? Date.parse(previous.stopped_at) : now;
    const gap = Number.isFinite(stoppedMs) ? Math.max(0, Math.floor((now - stoppedMs) / 1000)) : 0;
    const pausedSeconds = (Number(previous.paused_seconds) || 0) + gap;

    const running = {
      entry_id: previous.entry_id,
      start_time: previous.start_time,
      project_id: previous.project_id || 'none',
      project_name: previous.project_name || 'No Project',
      department: previous.department || '',
      task_description: previous.task_description || '',
      employee_email: previous.employee_email || '',
      end_time: null,
      duration_minutes: null,
      paused_seconds: pausedSeconds,
      paused_at: null
    };
    if (previous._rowNum !== undefined) running._rowNum = previous._rowNum;

    const patch = {
      end_time: null,
      duration_minutes: null,
      paused_seconds: pausedSeconds,
      paused_at: null
    };
    await patchEntry(s, running, patch);

    const lastTask = taskSnapshot(running);
    const previousTask = s.last_task && !sameTask(s.last_task, lastTask)
      ? s.last_task
      : (s.previous_task && !sameTask(s.previous_task, lastTask) ? s.previous_task : null);
    const cache = {
      runningTimer: ClockroachTimer.toCache(running),
      last_task: lastTask
    };
    if (previousTask) cache.previous_task = previousTask;
    await chrome.storage.local.set(cache);
    if (!previousTask) await chrome.storage.local.remove('previous_task');
    chrome.alarms.create('staleTimerCheck', { periodInMinutes: 30 });
    return { ok: true, entry: running };
  }

  async function startTask(task) {
    const s = await context();
    if (s.runningTimer) return { ok: false, reason: 'running' };
    const emp = s.current_employee;
    if (!task || !emp || !s.backend_type) return { ok: false, reason: 'missing' };

    const entryId = Math.random().toString(36).substring(2, 10);
    const row = {
      entry_id: entryId,
      employee_email: emp.email,
      project_id: task.project_id || 'none',
      project_name: task.project_name || 'No Project',
      department: emp.department,
      task_description: task.task_description,
      start_time: new Date().toISOString(),
      end_time: null,
      duration_minutes: null,
      paused_seconds: 0,
      paused_at: null
    };

    let running = row;
    try {
      if (s.backend_type === 'supabase') {
        const res = await SupabaseAPI.insertRow(
          s.supabase_url, s.supabase_anon_key, s.supabase_token, 'time_entries', row
        );
        running = (res && res[0]) || row;
      } else {
        await GoogleAPI.appendRow(s.spreadsheet_id, null, 'TimeEntries', null, row);
        const rows = await GoogleAPI.listAll(s.spreadsheet_id, null, 'TimeEntries');
        running = rows.find(r => r.entry_id === entryId) || row;
      }
    } catch (err) {
      if (typeof ClockroachOffline !== 'undefined' && ClockroachOffline.isOfflineError(err)) {
        await ClockroachOffline.enqueue({ type: 'insert', table: 'TimeEntries', row });
      } else {
        throw err;
      }
    }

    const lastTask = {
      project_id: row.project_id,
      project_name: row.project_name,
      department: row.department,
      task_description: row.task_description,
      employee_email: row.employee_email
    };
    let previousTask = null;
    if (s.last_task && !sameTask(s.last_task, lastTask)) previousTask = s.last_task;
    else if (s.previous_task && !sameTask(s.previous_task, lastTask)) previousTask = s.previous_task;

    const cache = {
      runningTimer: ClockroachTimer.toCache(running),
      last_task: lastTask
    };
    if (previousTask) cache.previous_task = previousTask;
    await chrome.storage.local.set(cache);
    if (!previousTask) await chrome.storage.local.remove('previous_task');
    chrome.alarms.create('staleTimerCheck', { periodInMinutes: 30 });
    return { ok: true, entry: running };
  }

  async function startLast() {
    const s = await context();
    if (s.runningTimer) return { ok: false, reason: 'running' };
    if (!s.last_task) return { ok: false, reason: 'missing' };
    if (s.last_task.entry_id && s.last_task.start_time) return resumeEntry(s.last_task);
    return startTask(s.last_task);
  }

  async function pauseResume() {
    const s = await context();
    const entry = s.runningTimer;
    if (!entry) return { ok: false, reason: 'idle' };

    if (ClockroachTimer.isPaused(entry)) {
      const pausedMs = Math.max(0, Date.now() - new Date(entry.paused_at).getTime());
      const total = ClockroachTimer.pausedSeconds(entry) + Math.round(pausedMs / 1000);
      entry.paused_seconds = total;
      entry.paused_at = null;
      await patchEntry(s, entry, { paused_seconds: total, paused_at: null });
    } else {
      const nowIso = new Date().toISOString();
      entry.paused_at = nowIso;
      await patchEntry(s, entry, { paused_at: nowIso });
    }

    await chrome.storage.local.set({ runningTimer: ClockroachTimer.toCache(entry) });
    return { ok: true, paused: ClockroachTimer.isPaused(entry) };
  }

  async function stop() {
    const s = await context();
    const entry = s.runningTimer;
    if (!entry) return { ok: false, reason: 'idle' };

    const end = ClockroachTimer.isPaused(entry) ? new Date(entry.paused_at) : new Date();
    const minutes = ClockroachTimer.activeMinutes(entry, end.getTime());
    const paused = ClockroachTimer.pausedSeconds(entry);

    await patchEntry(s, entry, {
      end_time: end.toISOString(),
      duration_minutes: minutes,
      paused_seconds: paused,
      paused_at: null
    });
    await chrome.storage.local.set({ last_task: taskSnapshot(entry, end.toISOString()) });

    await chrome.storage.local.remove('runningTimer');
    chrome.alarms.clear('staleTimerCheck');
    return { ok: true, duration_minutes: minutes };
  }

  global.ClockroachActions = { context, startTask, startLast, resumeEntry, pauseResume, stop };
})(typeof self !== 'undefined' ? self : this);
