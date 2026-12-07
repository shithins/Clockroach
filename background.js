importScripts('config.js', 'license.js', 'demo-backend.js', 'timer-core.js', 'timer-actions.js', 'offline.js');

/* ============================================================
   Clockroach background service worker
   - reminder engine (forgot start / stop / switch, plan, wrap-up,
     daily summary)
   - notification actions (Start / Stop / Snooze)
   - runs independently of the popup, side panel or widget
   ============================================================ */

const ICON = 'icons/icon-128.png';
const SNOOZE_MINUTES = 15;

const DEFAULTS = {
  work_start: '09:00',
  work_end: '18:00',
  start_enabled: true,
  start_after_minutes: 30,
  stop_enabled: true,
  stop_after_minutes: 120,
  switch_enabled: true,
  switch_every_minutes: 120,
  plan_enabled: false,
  plan_time: '09:00',
  wrapup_enabled: false,
  wrapup_time: '17:30',
  summary_enabled: true,
  summary_time: '18:00',
  quiet_start: '',
  quiet_end: ''
};

// ---------- settings ----------

function num(value, fallback) {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function bool(value, fallback) {
  if (value === true || value === 'true' || value === 1 || value === '1') return true;
  if (value === false || value === 'false' || value === 0 || value === '0') return false;
  return fallback;
}

async function getSettings() {
  const stored = await chrome.storage.local.get(['company_settings', 'reminder_settings']);
  const company = {};
  (stored.company_settings || []).forEach(s => {
    company[s.setting_key] = s.setting_value;
  });
  const user = stored.reminder_settings || {};
  const settings = Object.assign({}, DEFAULTS);
  Object.keys(DEFAULTS).forEach(key => {
    const raw = user[key] !== undefined ? user[key] : company['reminder_' + key];
    if (raw !== undefined && raw !== null && raw !== '') {
      settings[key] = typeof DEFAULTS[key] === 'boolean' ? bool(raw, DEFAULTS[key]) : raw;
    }
  });
  // Legacy company reminder settings still apply.
  settings.notify_morning_enabled = bool(company.notify_morning_enabled, false);
  settings.notify_morning_time = company.notify_morning_time || '09:00';
  settings.notify_lunch_start_enabled = bool(company.notify_lunch_start_enabled, false);
  settings.notify_lunch_start_time = company.notify_lunch_start_time || '13:00';
  settings.notify_lunch_end_enabled = bool(company.notify_lunch_end_enabled, false);
  settings.notify_lunch_end_time = company.notify_lunch_end_time || '14:00';
  settings.notify_evening_enabled = bool(company.notify_evening_enabled, false);
  settings.notify_evening_time = company.notify_evening_time || '18:00';
  return settings;
}

// ---------- time helpers ----------

function pad(n) { return String(n).padStart(2, '0'); }
function hhmm(date) { return `${pad(date.getHours())}:${pad(date.getMinutes())}`; }
function todayKey(date) { return (date || new Date()).toDateString(); }

function addMinutes(hhmmStr, minutes) {
  const parts = String(hhmmStr).split(':').map(Number);
  const h = parts[0];
  const m = parts[1];
  if (!Number.isFinite(h) || !Number.isFinite(m)) return '23:59';
  const total = (h * 60 + m + minutes) % (24 * 60);
  return `${pad(Math.floor(total / 60))}:${pad(total % 60)}`;
}

function withinQuietHours(settings, date) {
  if (!settings.quiet_start || !settings.quiet_end) return false;
  const t = hhmm(date);
  if (settings.quiet_start <= settings.quiet_end) {
    return t >= settings.quiet_start && t < settings.quiet_end;
  }
  return t >= settings.quiet_start || t < settings.quiet_end;
}

// ---------- state ----------

async function readState() {
  const stored = await chrome.storage.local.get([
    'runningTimer', 'lastShownNotification', 'snoozedReminders', 'lastSwitchAt'
  ]);
  return {
    running: stored.runningTimer || null,
    shown: stored.lastShownNotification || {},
    snoozed: stored.snoozedReminders || {},
    lastSwitchAt: num(stored.lastSwitchAt, 0)
  };
}

function writeState(patch) {
  return chrome.storage.local.set(patch);
}

function isSnoozed(state, type) {
  return num(state.snoozed[type], 0) > Date.now();
}

// ---------- notifications ----------

function notify(type, title, message, buttons) {
  const id = `roach:${type}:${Date.now()}`;
  chrome.notifications.create(id, {
    type: 'basic',
    iconUrl: ICON,
    title,
    message,
    priority: 2,
    buttons: (buttons || []).slice(0, 2).map(label => ({ title: label }))
  });
  return id;
}

async function openTracker() {
  try {
    if (chrome.action && chrome.action.openPopup) {
      await chrome.action.openPopup();
      return;
    }
  } catch (err) {
    // openPopup can require a direct gesture; fall back below
  }
  chrome.tabs.create({ url: chrome.runtime.getURL('sidepanel.html') });
}

async function snooze(type) {
  const stored = await chrome.storage.local.get('snoozedReminders');
  const snoozed = stored.snoozedReminders || {};
  snoozed[type] = Date.now() + SNOOZE_MINUTES * 60 * 1000;
  await writeState({ snoozedReminders: snoozed });
}

async function runAction(action) {
  try {
    if (action === 'start') {
      const res = await ClockroachActions.startLast();
      if (!res.ok) await openTracker();
    } else if (action === 'stop') {
      await ClockroachActions.stop();
    } else if (action === 'pause') {
      await ClockroachActions.pauseResume();
    } else {
      await openTracker();
    }
  } catch (err) {
    console.error('Clockroach reminder action failed:', err);
    await openTracker();
  }
}

const BUTTON_ACTIONS = {
  start: ['start', 'snooze'],
  stop: ['stop', 'snooze'],
  switch: ['open', 'snooze'],
  plan: ['open', 'snooze'],
  wrapup: ['open', 'snooze'],
  summary: ['open', 'snooze']
};

chrome.notifications.onButtonClicked.addListener(async (notificationId, buttonIndex) => {
  const type = String(notificationId).split(':')[1] || '';
  const action = (BUTTON_ACTIONS[type] || ['open', 'snooze'])[buttonIndex] || 'open';
  chrome.notifications.clear(notificationId);
  if (action === 'snooze') {
    await snooze(type);
    return;
  }
  await runAction(action);
});

chrome.notifications.onClicked.addListener(notificationId => {
  chrome.notifications.clear(notificationId);
  openTracker();
});

// ---------- reminder engine ----------

async function timerTick() {
  const settings = await getSettings();
  const now = new Date();
  if (withinQuietHours(settings, now)) return;

  const state = await readState();
  const shown = state.shown;
  const day = todayKey(now);
  const t = hhmm(now);
  const updates = {};
  let shownChanged = false;

  // Forgot to start: once per day, after the grace period, while not running.
  if (settings.start_enabled && !state.running &&
      t >= addMinutes(settings.work_start, num(settings.start_after_minutes, 30)) &&
      t <= settings.work_end && !shown.start && !isSnoozed(state, 'start')) {
    notify('start', 'Started working?',
      'No timer is running. Start tracking your first task.',
      ['Start last task', `Snooze ${SNOOZE_MINUTES}m`]);
    shown.start = day;
    shownChanged = true;
  }

  if (state.running) {
    const paused = ClockroachTimer.isPaused(state.running);

    if (!paused) {
      const activeMinutes = ClockroachTimer.activeSeconds(state.running) / 60;

      // Forgot to stop: once per entry.
      const stopKey = 'stop:' + state.running.entry_id;
      if (settings.stop_enabled && activeMinutes >= num(settings.stop_after_minutes, 120) &&
          !shown[stopKey] && !isSnoozed(state, 'stop')) {
        notify('stop', 'Timer still running',
          `You've been tracking for ${Math.floor(activeMinutes / 60)}h ${Math.floor(activeMinutes % 60)}m. Still working?`,
          ['Stop timer', `Snooze ${SNOOZE_MINUTES}m`]);
        shown[stopKey] = day;
        shownChanged = true;
      }

      // Forgot to switch: every N minutes while running.
      const everyMs = num(settings.switch_every_minutes, 120) * 60000;
      if (settings.switch_enabled && everyMs > 0 &&
          now.getTime() - state.lastSwitchAt >= everyMs && !isSnoozed(state, 'switch')) {
        notify('switch', 'Still on this task?',
          `${state.running.project_name || 'No project'}: ${state.running.task_description || 'Untitled task'}. Switch if you've moved on.`,
          ['Open tracker', 'Still working']);
        updates.lastSwitchAt = now.getTime();
      }
    } else {
      // Paused for more than a day — nudge to finish the entry.
      const pausedMinutes = (Date.now() - new Date(state.running.paused_at).getTime()) / 60000;
      const pauseKey = 'paused:' + state.running.entry_id;
      if (pausedMinutes >= 12 * 60 && !shown[pauseKey] && !isSnoozed(state, 'stop')) {
        notify('stop', 'Timer paused for a long time',
          'Finish the entry so the day is complete.', ['Stop timer', `Snooze ${SNOOZE_MINUTES}m`]);
        shown[pauseKey] = day;
        shownChanged = true;
      }
    }
  } else {
    if (state.lastSwitchAt) updates.lastSwitchAt = 0;
  }

  if (shownChanged) updates.lastShownNotification = shown;
  if (Object.keys(updates).length) await writeState(updates);

  // Retry anything queued while the database was unreachable.
  if (typeof ClockroachOffline !== 'undefined') {
    ClockroachOffline.flush().then(result => {
      if (result.left) console.warn('Clockroach: queued writes still pending:', result.left);
    }).catch(err => console.warn('Clockroach: queue flush failed', err));
  }
}

async function reminderTick() {
  await updateBadge();
  let team = false;
  try {
    const demo = await chrome.storage.local.get('demo_mode');
    team = !!demo.demo_mode || await ClockroachLicense.isPro();
  } catch (err) {
    team = false;
  }
  if (!team) return; // Smart reminders are part of the Team licence.
  const settings = await getSettings();
  const now = new Date();
  if (withinQuietHours(settings, now)) return;

  const state = await readState();
  const shown = state.shown;
  const day = todayKey(now);
  const t = hhmm(now);
  let changed = false;

  const fire = (type, enabled, time, title, message, buttons) => {
    if (enabled && time === t && !shown[type] && !isSnoozed(state, type)) {
      notify(type, title, message, buttons);
      shown[type] = day;
      changed = true;
    }
  };

  fire('plan', settings.plan_enabled, settings.plan_time,
    'Plan your day', 'Write down what you want to finish today.',
    ['Open plan', `Snooze ${SNOOZE_MINUTES}m`]);
  fire('wrapup', settings.wrapup_enabled, settings.wrapup_time,
    'Wrap up your day', "Check off today's tasks and carry what's left.",
    ['Review day', `Snooze ${SNOOZE_MINUTES}m`]);
  fire('summary', settings.summary_enabled, settings.summary_time,
    'Daily summary', 'Review the hours you logged today.',
    ['Open dashboard', `Snooze ${SNOOZE_MINUTES}m`]);

  // Legacy company reminders.
  if (settings.notify_morning_enabled && settings.notify_morning_time === t &&
      !state.running && !shown.morning) {
    notify('plan', 'Morning clock-in', 'Good morning! Start your timer when you begin.',
      ['Open tracker', `Snooze ${SNOOZE_MINUTES}m`]);
    shown.morning = day;
    changed = true;
  }
  if (settings.notify_lunch_start_enabled && settings.notify_lunch_start_time === t &&
      state.running && !shown.lunch_start) {
    notify('stop', 'Lunch break', "Pause your timer for lunch. Don't lose the break.",
      ['Open tracker', `Snooze ${SNOOZE_MINUTES}m`]);
    shown.lunch_start = day;
    changed = true;
  }
  if (settings.notify_lunch_end_enabled && settings.notify_lunch_end_time === t &&
      !state.running && !shown.lunch_end) {
    notify('start', 'Back from lunch?', 'Resume tracking when you start again.',
      ['Start last task', `Snooze ${SNOOZE_MINUTES}m`]);
    shown.lunch_end = day;
    changed = true;
  }
  if (settings.notify_evening_enabled && settings.notify_evening_time === t &&
      state.running && !shown.evening) {
    notify('stop', 'Evening clock-out', 'Remember to stop your timer before you leave.',
      ['Stop timer', `Snooze ${SNOOZE_MINUTES}m`]);
    shown.evening = day;
    changed = true;
  }

  if (changed) await writeState({ lastShownNotification: shown });
}

// ---------- alarms ----------

function ensureAlarms() {
  chrome.alarms.create('reminderTick', { periodInMinutes: 1 });
  chrome.alarms.create('timerTick', { periodInMinutes: 5 });
  chrome.alarms.create('dailyReset', { periodInMinutes: 60 });
}

chrome.runtime.onInstalled.addListener(ensureAlarms);
chrome.runtime.onStartup.addListener(ensureAlarms);

chrome.alarms.onAlarm.addListener(async alarm => {
  try {
    if (alarm.name === 'reminderTick') {
      await reminderTick();
    } else if (alarm.name === 'timerTick' || alarm.name === 'staleTimerCheck') {
      await timerTick();
    } else if (alarm.name === 'dailyReset') {
      const now = new Date();
      if (now.getHours() === 0) {
        await writeState({ lastShownNotification: {}, lastSwitchAt: 0 });
      }
    }
  } catch (err) {
    console.error('Clockroach alarm failed:', err);
  }
});

// ---------- messages from the in-page overlay ----------
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  const type = message && message.type;
  if (type === 'roach:pause') {
    ClockroachActions.pauseResume()
      .then(() => sendResponse({ ok: true }))
      .catch(err => sendResponse({ ok: false, error: err.message }));
    return true;
  }
  if (type === 'roach:stop') {
    ClockroachActions.stop()
      .then(() => sendResponse({ ok: true }))
      .catch(err => sendResponse({ ok: false, error: err.message }));
    return true;
  }
  if (type === 'roach:open') {
    openTracker();
    sendResponse({ ok: true });
  }
  return false;
});

// ---------- action badge + keyboard shortcut ----------
async function updateBadge() {
  try {
    const { runningTimer } = await chrome.storage.local.get('runningTimer');
    if (!runningTimer) {
      await chrome.action.setBadgeText({ text: '' });
      return;
    }
    const seconds = ClockroachTimer.activeSeconds(runningTimer);
    const minutes = Math.floor(seconds / 60);
    const text = minutes < 1 ? '<1' : (minutes > 99 ? '99+' : String(minutes));
    await chrome.action.setBadgeText({ text });
    await chrome.action.setBadgeBackgroundColor({
      color: ClockroachTimer.isPaused(runningTimer) ? '#6C7A72' : '#17B26A'
    });
    if (chrome.action.setBadgeTextColor) {
      await chrome.action.setBadgeTextColor({ color: '#0B1512' });
    }
  } catch (err) {
    console.warn('Clockroach badge update failed:', err);
  }
}

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local' && changes.runningTimer) updateBadge();
});

chrome.commands.onCommand.addListener(async command => {
  if (command !== 'toggle-timer') return;
  try {
    const { runningTimer } = await chrome.storage.local.get('runningTimer');
    if (runningTimer) {
      await ClockroachActions.stop();
    } else {
      const res = await ClockroachActions.startLast();
      if (!res.ok) await openTracker();
    }
    await updateBadge();
  } catch (err) {
    console.error('Clockroach shortcut failed:', err);
  }
});

updateBadge();

// ---------- external join handoff from clockroach.work ----------
chrome.runtime.onMessageExternal.addListener((message, sender, sendResponse) => {
  const origin = sender && sender.origin ? sender.origin : '';
  const allowed = origin === 'https://clockroach.work' || origin === 'https://www.clockroach.work';
  if (!allowed) {
    sendResponse({ ok: false, error: 'Origin not allowed' });
    return false;
  }
  if (!message || message.type !== 'clockroach:workspace' || typeof message.code !== 'string') {
    sendResponse({ ok: false, error: 'Invalid join request' });
    return false;
  }
  const code = message.code.trim();
  if (!code || code.length > 8000) {
    sendResponse({ ok: false, error: 'Invalid workspace code' });
    return false;
  }
  chrome.storage.local.set({ pending_join_code: code, pending_join_at: Date.now() })
    .then(() => sendResponse({ ok: true }))
    .catch(err => sendResponse({ ok: false, error: err.message }));
  return true;
});
