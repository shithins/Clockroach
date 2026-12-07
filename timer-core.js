/**
 * Clockroach timer core — shared by popup, side panel, mini widget and admin.
 * Pure functions only; no storage/chrome API access.
 */
(function (global) {
  'use strict';

  function toMs(value) {
    if (!value) return null;
    const ms = new Date(value).getTime();
    return Number.isNaN(ms) ? null : ms;
  }

  function pausedSeconds(entry) {
    return Math.max(0, Number(entry && entry.paused_seconds) || 0);
  }

  /**
   * Active (non-paused) seconds elapsed for an entry.
   * - running: now - start - paused_seconds
   * - paused:  paused_at - start - paused_seconds
   */
  function activeSeconds(entry, nowMs) {
    if (!entry) return 0;
    let start = toMs(entry.start_time);
    if (start === null) start = Number(entry.started_at) || null;
    if (start === null) return 0;
    const pausedAt = toMs(entry.paused_at);
    const endMs = toMs(entry.end_time);
    const end = pausedAt !== null ? pausedAt : (endMs !== null ? endMs : (nowMs || Date.now()));
    return Math.max(0, Math.floor((end - start) / 1000) - pausedSeconds(entry));
  }

  function activeMinutes(entry, nowMs) {
    return Math.max(0, Math.round(activeSeconds(entry, nowMs) / 60));
  }

  function formatHMS(totalSeconds) {
    const s = Math.max(0, Math.floor(Number(totalSeconds) || 0));
    const h = String(Math.floor(s / 3600)).padStart(2, '0');
    const m = String(Math.floor((s % 3600) / 60)).padStart(2, '0');
    const sec = String(s % 60).padStart(2, '0');
    return `${h}:${m}:${sec}`;
  }

  function isPaused(entry) {
    return !!(entry && entry.paused_at);
  }

  /** Serialize just enough state for the background service worker / popup reopen. */
  function toCache(entry) {
    if (!entry) return null;
    return {
      entry_id: entry.entry_id,
      start_time: entry.start_time || new Date(toMs(entry.start_time) || Date.now()).toISOString(),
      started_at: toMs(entry.start_time) || Date.now(),
      paused_seconds: pausedSeconds(entry),
      paused_at: entry.paused_at || null,
      project_name: entry.project_name || '',
      task_description: entry.task_description || '',
      _rowNum: entry._rowNum
    };
  }

  /** Merge a locally cached pause state into a DB row that may not have the columns. */
  function withCache(entry, cache) {
    if (!entry || !cache || cache.entry_id !== entry.entry_id) return entry;
    const merged = Object.assign({}, entry);
    if (merged.paused_seconds === undefined || merged.paused_seconds === null) {
      merged.paused_seconds = cache.paused_seconds || 0;
    }
    if (!merged.paused_at && cache.paused_at) merged.paused_at = cache.paused_at;
    if (!merged.project_name && cache.project_name) merged.project_name = cache.project_name;
    if (!merged.task_description && cache.task_description) merged.task_description = cache.task_description;
    if (merged._rowNum === undefined && cache._rowNum !== undefined) merged._rowNum = cache._rowNum;
    return merged;
  }

  global.ClockroachTimer = {
    toMs,
    pausedSeconds,
    activeSeconds,
    activeMinutes,
    formatHMS,
    isPaused,
    toCache,
    withCache
  };
})(typeof self !== 'undefined' ? self : this);
