// Mock Supabase + chrome APIs for static admin previews only.
(function () {
  const now = Date.now();
  const day = 24 * 60 * 60 * 1000;
  const iso = ms => new Date(ms).toISOString();
  const data = {
    employees: [
      { employee_id: 'e1', email: 'admin@acme.test', name: 'Admin Owner', department: 'Development', role: 'admin', active: true },
      { employee_id: 'e2', email: 'mia@acme.test', name: 'Mia Chen', department: 'Development', role: 'employee', active: true },
      { employee_id: 'e3', email: 'sam@acme.test', name: 'Sam Ortiz', department: 'Marketing', role: 'employee', active: true }
    ],
    projects: [
      { project_id: 'p1', project_name: 'Apollo', department: 'Development', active: true },
      { project_id: 'p2', project_name: 'Beacon', department: 'Development, Marketing', active: true }
    ],
    task_presets: [
      { task_id: 't1', task_name: 'Code review', department: 'Development', active: true },
      { task_id: 't2', task_name: 'Design pass', department: 'Development', active: true }
    ],
    departments: [
      { department_id: 'd1', department_name: 'Development', parent_department: null },
      { department_id: 'd2', department_name: 'Marketing', parent_department: null }
    ],
    company_settings: [
      { setting_key: 'company_name', setting_value: 'Acme Studio' }
    ],
    time_entries: []
  };
  ['Mia Chen', 'Sam Ortiz'].forEach((name, i) => {
    for (let d = 0; d < 5; d++) {
      const start = now - (d * day) - (ie = 3 + i) * 3600000;
      data.time_entries.push({
        entry_id: `te-${i}-${d}`,
        employee_email: i === 0 ? 'mia@acme.test' : 'sam@acme.test',
        project_id: d % 2 ? 'p2' : 'p1',
        project_name: d % 2 ? 'Beacon' : 'Apollo',
        department: i === 0 ? 'Development' : 'Marketing',
        task_description: d % 2 ? 'Landing page copy' : 'API refactor',
        start_time: iso(start),
        end_time: iso(start + (2 + (d % 4)) * 3600000),
        duration_minutes: (2 + (d % 4)) * 60,
        paused_seconds: 0
      });
    }
  });
  var ie;

  window.fetch = async url => {
    const match = String(url).match(/\/rest\/v1\/([a-z_]+)/);
    const body = match ? (data[match[1]] || []) : [];
    return { ok: true, status: 200, json: async () => body, text: async () => JSON.stringify(body) };
  };

  const store = {
    backend_type: 'supabase',
    supabase_url: 'https://demo.supabase.co',
    supabase_anon_key: 'anon',
    supabase_token: 'token',
    supabase_user_email: 'admin@acme.test',
    current_employee: data.employees[0],
    company_settings: data.company_settings
  };
  const listeners = [];
  window.__MOCK_STORE__ = store;
  window.chrome = {
    storage: {
      local: {
        get: async keys => {
          if (Array.isArray(keys)) return Object.fromEntries(keys.map(k => [k, store[k]]).filter(([, v]) => v !== undefined));
          if (typeof keys === 'string') return store[keys] !== undefined ? { [keys]: store[keys] } : {};
          return Object.assign({}, store);
        },
        set: async obj => Object.assign(store, obj),
        remove: async () => {},
        clear: async () => {}
      },
      onChanged: { addListener: fn => listeners.push(fn) }
    },
    alarms: { create() {}, clear() {}, clearAll() {}, onAlarm: { addListener() {} } },
    runtime: { id: 'preview', getURL: p => p, onMessage: { addListener() {} }, lastError: null },
    tabs: { create() {} },
    windows: { getCurrent: async () => ({ id: 1 }) },
    action: { openPopup: async () => {} },
    sidePanel: { open: async () => {} },
    notifications: { create() {}, clear() {}, onButtonClicked: { addListener() {} }, onClicked: { addListener() {} } }
  };
})();
