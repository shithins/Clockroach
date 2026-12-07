// Minimal chrome API mock for static design previews only.
(function () {
  const store = window.__MOCK_STORE__ || {};
  const listeners = [];
  window.chrome = {
    storage: {
      local: {
        get: async keys => {
          if (Array.isArray(keys)) {
            const out = {};
            keys.forEach(k => { if (store[k] !== undefined) out[k] = store[k]; });
            return out;
          }
          if (typeof keys === 'string') return store[keys] !== undefined ? { [keys]: store[keys] } : {};
          return Object.assign({}, store);
        },
        set: async obj => { Object.assign(store, obj); },
        remove: async () => {},
        clear: async () => {}
      },
      onChanged: { addListener: fn => listeners.push(fn) }
    },
    alarms: {
      create: () => {},
      clear: () => {},
      clearAll: () => {},
      onAlarm: { addListener: () => {} }
    },
    runtime: {
      id: 'preview',
      getURL: p => p,
      onMessage: { addListener: () => {} },
      onMessageExternal: { addListener: () => {} },
      lastError: null
    },
    tabs: { create: () => {} },
    windows: { getCurrent: async () => ({ id: 1 }) },
    action: { openPopup: async () => {} },
    sidePanel: { open: async () => {} },
    notifications: {
      create: () => {},
      clear: () => {},
      onButtonClicked: { addListener: () => {} },
      onClicked: { addListener: () => {} }
    }
  };
})();
