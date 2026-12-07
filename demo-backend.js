/**
 * Clockroach demo backend.
 * When demo_mode is on, SupabaseAPI is served from chrome.storage.local with
 * sample data. No network calls, no real database, no company data.
 */
(function (global) {
  'use strict';

  const DB_KEY = 'demo_db';
  const DEMO_EMAIL = 'owner@demo.clockroach';
  const DAY = 86400000;
  const iso = ms => new Date(ms).toISOString();
  const today = () => new Date().toISOString().slice(0, 10);
  const yesterday = () => new Date(Date.now() - DAY).toISOString().slice(0, 10);

  const real = {
    refreshToken: SupabaseAPI.refreshToken.bind(SupabaseAPI),
    verifyToken: SupabaseAPI.verifyToken.bind(SupabaseAPI),
    signIn: SupabaseAPI.signIn.bind(SupabaseAPI),
    signUp: SupabaseAPI.signUp.bind(SupabaseAPI),
    registerEmployee: SupabaseAPI.registerEmployee.bind(SupabaseAPI),
    listAll: SupabaseAPI.listAll.bind(SupabaseAPI),
    resetPassword: SupabaseAPI.resetPassword.bind(SupabaseAPI),
    insertRow: SupabaseAPI.insertRow.bind(SupabaseAPI),
    updateRow: SupabaseAPI.updateRow.bind(SupabaseAPI),
    deleteRow: SupabaseAPI.deleteRow.bind(SupabaseAPI)
  };

  function seed() {
    const now = Date.now();
    const owner = {
      employee_id: 'demo-owner', email: DEMO_EMAIL, name: 'Demo Owner',
      department: 'Development', role: 'admin', active: true
    };
    const mia = {
      employee_id: 'demo-mia', email: 'mia@demo.clockroach', name: 'Mia Chen',
      department: 'Development', role: 'employee', active: true
    };
    const sam = {
      employee_id: 'demo-sam', email: 'sam@demo.clockroach', name: 'Sam Ortiz',
      department: 'Marketing', role: 'employee', active: true
    };
    return {
      employees: [owner, mia, sam],
      departments: [
        { department_id: 'demo-d1', department_name: 'Development', parent_department: null },
        { department_id: 'demo-d2', department_name: 'Marketing', parent_department: null }
      ],
      projects: [
        { project_id: 'demo-p1', project_name: 'Apollo', department: 'Development', active: true },
        { project_id: 'demo-p2', project_name: 'Beacon', department: 'Development, Marketing', active: true }
      ],
      task_presets: [
        { task_id: 'demo-t1', task_name: 'Code review', department: 'Development', active: true },
        { task_id: 'demo-t2', task_name: 'Design pass', department: 'Development', active: true },
        { task_id: 'demo-t3', task_name: 'Client call', department: 'Marketing', active: true }
      ],
      company_settings: [
        { setting_key: 'company_name', setting_value: 'Acme Studio (Demo)' },
        { setting_key: 'notify_morning_enabled', setting_value: 'false' },
        { setting_key: 'notify_lunch_start_enabled', setting_value: 'false' },
        { setting_key: 'notify_lunch_end_enabled', setting_value: 'false' },
        { setting_key: 'notify_evening_enabled', setting_value: 'false' },
        { setting_key: 'reminder_start_enabled', setting_value: 'true' },
        { setting_key: 'reminder_stop_enabled', setting_value: 'true' },
        { setting_key: 'reminder_switch_enabled', setting_value: 'true' },
        { setting_key: 'reminder_summary_enabled', setting_value: 'true' }
      ],
      time_entries: [
        {
          entry_id: 'demo-te-1', employee_email: mia.email, project_id: 'demo-p1',
          project_name: 'Apollo', department: 'Development', task_description: 'API refactor',
          start_time: iso(now - 26 * 3600000), end_time: iso(now - 24 * 3600000),
          duration_minutes: 120, paused_seconds: 0
        },
        {
          entry_id: 'demo-te-2', employee_email: mia.email, project_id: 'demo-p1',
          project_name: 'Apollo', department: 'Development', task_description: 'Code review',
          start_time: iso(now - 5 * 3600000), end_time: iso(now - 4 * 3600000),
          duration_minutes: 60, paused_seconds: 0
        },
        {
          entry_id: 'demo-te-3', employee_email: sam.email, project_id: 'demo-p2',
          project_name: 'Beacon', department: 'Marketing', task_description: 'Landing page copy',
          start_time: iso(now - 3 * 3600000), end_time: iso(now - 2 * 3600000),
          duration_minutes: 60, paused_seconds: 0
        }
      ],
      worksheet_tasks: [
        {
          task_id: 'demo-ws-1', employee_email: DEMO_EMAIL, plan_date: today(),
          title: 'Review the new tracker', status: 'planned', sort_order: 1
        },
        {
          task_id: 'demo-ws-2', employee_email: DEMO_EMAIL, plan_date: today(),
          title: 'Check the admin reports', status: 'planned', sort_order: 2
        },
        {
          task_id: 'demo-ws-y', employee_email: DEMO_EMAIL, plan_date: yesterday(),
          title: 'Set up the workspace', status: 'planned', sort_order: 1
        }
      ]
    };
  }

  async function isDemo() {
    const stored = await chrome.storage.local.get('demo_mode');
    return !!stored.demo_mode;
  }

  async function loadDb() {
    const stored = await chrome.storage.local.get(DB_KEY);
    if (stored[DB_KEY]) return stored[DB_KEY];
    const db = seed();
    await chrome.storage.local.set({ [DB_KEY]: db });
    return db;
  }

  async function saveDb(db) {
    await chrome.storage.local.set({ [DB_KEY]: db });
  }

  function applyQuery(rows, queryParams) {
    if (!queryParams) return rows;
    const params = new URLSearchParams(queryParams);
    let out = rows.slice();
    params.forEach((value, key) => {
      if (key === 'select' || key === 'order') return;
      if (value === 'is.null') {
        out = out.filter(r => r[key] === null || r[key] === undefined || r[key] === '');
      } else if (value.startsWith('eq.')) {
        const want = value.slice(3);
        out = out.filter(r => String(r[key]) === want);
      }
    });
    if (params.get('order') === 'sort_order.asc') {
      out.sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0));
    }
    return out;
  }

  function demoEmployee(db) {
    return db.employees.find(e => e.email === DEMO_EMAIL) || db.employees[0];
  }

  SupabaseAPI.listAll = async function (url, key, token, table, queryParams) {
    if (!(await isDemo())) return real.listAll(url, key, token, table, queryParams);
    const db = await loadDb();
    return applyQuery(db[table] || [], queryParams || '');
  };

  SupabaseAPI.insertRow = async function (url, key, token, table, rowObj) {
    if (!(await isDemo())) return real.insertRow(url, key, token, table, rowObj);
    const db = await loadDb();
    const row = Object.assign({}, rowObj);
    db[table] = db[table] || [];
    db[table].push(row);
    await saveDb(db);
    return [row];
  };

  SupabaseAPI.updateRow = async function (url, key, token, table, queryCol, queryVal, rowObj) {
    if (!(await isDemo())) return real.updateRow(url, key, token, table, queryCol, queryVal, rowObj);
    const db = await loadDb();
    db[table] = db[table] || [];
    const index = db[table].findIndex(r => String(r[queryCol]) === String(queryVal));
    if (index >= 0) db[table][index] = Object.assign({}, db[table][index], rowObj);
    await saveDb(db);
    return index >= 0 ? [db[table][index]] : [];
  };

  SupabaseAPI.deleteRow = async function (url, key, token, table, queryCol, queryVal) {
    if (!(await isDemo())) return real.deleteRow(url, key, token, table, queryCol, queryVal);
    const db = await loadDb();
    db[table] = (db[table] || []).filter(r => String(r[queryCol]) !== String(queryVal));
    await saveDb(db);
    return true;
  };

  SupabaseAPI.verifyToken = async function (url, key, token) {
    if (await isDemo()) return token || 'demo-token';
    return real.verifyToken(url, key, token);
  };

  SupabaseAPI.signIn = async function (url, key, email, password) {
    if (!(await isDemo())) return real.signIn(url, key, email, password);
    return { access_token: 'demo-token', refresh_token: 'demo-refresh', expires_in: 3600 };
  };

  SupabaseAPI.signUp = async function (url, key, email, password, name) {
    if (!(await isDemo())) return real.signUp(url, key, email, password, name);
    const db = await loadDb();
    const employee = demoEmployee(db);
    return { token: 'demo-token', refresh_token: 'demo-refresh', expires_in: 3600, employee };
  };

  SupabaseAPI.registerEmployee = async function (url, key, token, email, name, department) {
    if (!(await isDemo())) return real.registerEmployee(url, key, token, email, name, department);
    const db = await loadDb();
    const existing = db.employees.find(e => e.email.toLowerCase() === String(email).toLowerCase());
    if (existing) return existing;
    const employee = {
      employee_id: `demo-${Date.now()}`,
      email,
      name: name || 'Demo User',
      department: department || 'Development',
      role: 'employee',
      active: true
    };
    db.employees.push(employee);
    await saveDb(db);
    return employee;
  };

  SupabaseAPI.resetPassword = async function (url, key, email) {
    if (await isDemo()) return { ok: true };
    return real.resetPassword(url, key, email);
  };

  global.ClockroachDemo = { isDemo, loadDb, saveDb, seed, DEMO_EMAIL };
})(typeof self !== 'undefined' ? self : this);
