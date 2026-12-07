/**
 * Clockroach daily worksheet.
 * Plan today -> start timers from tasks -> check in on yesterday.
 * Personal data: only the signed-in employee can read or write their own rows.
 */
(function (global) {
  'use strict';

  const TABLE = 'worksheet_tasks';

  function pad(n) { return String(n).padStart(2, '0'); }
  function dateStr(date) {
    const d = date || new Date();
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  }
  function todayStr() { return dateStr(new Date()); }
  function yesterdayStr() {
    const d = new Date();
    d.setDate(d.getDate() - 1);
    return dateStr(d);
  }

  async function context() {
    return chrome.storage.local.get([
      'backend_type', 'supabase_url', 'supabase_anon_key', 'supabase_token', 'current_employee'
    ]);
  }

  function ready(s) {
    return s.backend_type === 'supabase' && s.supabase_token && s.current_employee;
  }

  async function list(date) {
    const s = await context();
    if (!ready(s)) return [];
    return SupabaseAPI.listAll(
      s.supabase_url, s.supabase_anon_key, s.supabase_token, TABLE,
      `plan_date=eq.${date}&order=sort_order.asc`
    );
  }

  async function add(title, options) {
    const s = await context();
    if (!ready(s)) throw new Error('The daily plan needs a Supabase workspace.');
    const text = String(title || '').trim();
    if (!text) throw new Error('Write a task first.');
    const opts = options || {};
    const existing = await list(todayStr());
    const nextOrder = existing.reduce((max, t) => Math.max(max, Number(t.sort_order) || 0), 0) + 1;
    const row = {
      task_id: Math.random().toString(36).substring(2, 10),
      employee_email: s.current_employee.email,
      plan_date: todayStr(),
      title: text,
      project_id: opts.project_id || null,
      estimate_minutes: opts.estimate_minutes || null,
      status: 'planned',
      carried_from: opts.carried_from || null,
      sort_order: nextOrder
    };
    const res = await SupabaseAPI.insertRow(
      s.supabase_url, s.supabase_anon_key, s.supabase_token, TABLE, row
    );
    return (res && res[0]) || row;
  }

  async function setStatus(taskId, status) {
    const s = await context();
    if (!ready(s)) throw new Error('The daily plan needs a Supabase workspace.');
    const patch = { status };
    if (status === 'done') patch.completed_at = new Date().toISOString();
    await SupabaseAPI.updateRow(
      s.supabase_url, s.supabase_anon_key, s.supabase_token, TABLE,
      'task_id', taskId, patch
    );
    return true;
  }

  async function carry(task) {
    await add(task.title, { project_id: task.project_id, carried_from: task.plan_date });
    await setStatus(task.task_id, 'carried');
    return true;
  }

  async function checkinSummary() {
    const tasks = await list(yesterdayStr());
    return tasks.filter(t => t.status === 'planned');
  }

  global.ClockroachWorksheet = {
    todayStr,
    yesterdayStr,
    list,
    add,
    setStatus,
    carry,
    checkinSummary
  };
})(typeof self !== 'undefined' ? self : this);
