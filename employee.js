/* Clockroach — employee self-service dashboard.
   Reads only the signed-in employee's time entries. */
(function () {
  'use strict';

  const $ = id => document.getElementById(id);
  const DAY = 86400000;

  let state = {
    backend: null,
    url: '',
    key: '',
    token: '',
    sheet: '',
    email: '',
    employee: null,
    running: null,
    projects: []
  };
  let tick = null;
  let projectsLoaded = false;

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  function showError(message) {
    const box = $('empError');
    if (!box) return;
    box.textContent = message || '';
    box.style.display = message ? 'block' : 'none';
  }

  function taskLabel(entry) {
    const project = entry.project_name || 'No Project';
    const task = entry.task_description || 'Untitled task';
    return `${project}: ${task}`;
  }

  function hours(minutes) {
    return `${(Number(minutes || 0) / 60).toFixed(2)}h`;
  }

  function startOfWeek(now) {
    const d = new Date(now);
    const day = d.getDay();
    d.setDate(d.getDate() - (day === 0 ? 6 : day - 1));
    d.setHours(0, 0, 0, 0);
    return d;
  }

  function renderRunning() {
    const entry = state.running;
    const paused = entry && ClockroachTimer.isPaused(entry);
    $('empRunningActions').style.display = entry ? 'flex' : 'none';
    $('empIdleActions').style.display = entry ? 'none' : 'flex';
    $('empStatus').textContent = entry ? (paused ? 'Paused' : 'Tracking') : 'No timer running';
    $('empPause').textContent = paused ? 'Resume' : 'Pause';
    if (entry) {
      $('empTimer').textContent = ClockroachTimer.formatHMS(ClockroachTimer.activeSeconds(entry));
      $('empTask').textContent = paused ? `Paused — ${taskLabel(entry)}` : taskLabel(entry);
    } else {
      $('empTimer').textContent = '00:00:00';
      $('empTask').textContent = 'Start a task below, or resume your last one.';
    }
  }

  async function refreshRunning() {
    const stored = await chrome.storage.local.get('runningTimer');
    state.running = stored.runningTimer || null;
    renderRunning();
  }

  function tickTimer() {
    if (tick) clearInterval(tick);
    tick = setInterval(() => {
      if (state.running) {
        const paused = ClockroachTimer.isPaused(state.running);
        $('empTimer').textContent = ClockroachTimer.formatHMS(ClockroachTimer.activeSeconds(state.running));
        if (paused) $('empStatus').textContent = 'Paused';
      }
    }, 1000);
  }

  function openTracker() {
    try {
      if (chrome.action && chrome.action.openPopup) {
        chrome.action.openPopup();
        return;
      }
    } catch (err) { /* fall through */ }
    chrome.tabs.create({ url: chrome.runtime.getURL('popup.html') });
  }

  async function loadProjects() {
    if (projectsLoaded) return;
    const select = $('empProject');
    select.innerHTML = '<option value="none">— No Project —</option>';
    try {
      let rows = [];
      if (state.backend === 'sheets') {
        rows = await GoogleAPI.listAll(state.sheet, null, 'Projects');
      } else if (state.backend === 'supabase') {
        rows = await SupabaseAPI.listAll(state.url, state.key, state.token, 'projects');
      }
      state.projects = (rows || []).filter(p => p && (p.active === undefined || p.active === true || p.active === 'true'));
      state.projects.sort((a, b) => String(a.project_name || '').localeCompare(String(b.project_name || '')));
      for (const project of state.projects) {
        const opt = document.createElement('option');
        opt.value = project.project_id || 'none';
        opt.textContent = project.project_name || 'Untitled project';
        select.appendChild(opt);
      }
    } catch (err) {
      // A project list is optional; the timer can still start with "No Project".
    }
    projectsLoaded = true;
  }

  async function loadEntries() {
    const list = $('empEntries');
    if (!state.email) {
      list.innerHTML = '<div class="employee-empty">Open Clockroach and sign in first.</div>';
      return;
    }

    list.innerHTML = '<div class="employee-empty">Loading your entries…</div>';
    try {
      let rows = [];
      if (state.backend === 'sheets') {
        rows = await GoogleAPI.listAll(state.sheet, null, 'TimeEntries');
      } else if (state.backend === 'supabase') {
        const params = `employee_email=eq.${encodeURIComponent(state.email)}&order=start_time.desc&limit=200`;
        rows = await SupabaseAPI.listAll(state.url, state.key, state.token, 'time_entries', params);
      }

      const mine = (rows || [])
        .filter(e => e && String(e.employee_email || '').toLowerCase() === state.email.toLowerCase() && e.end_time)
        .sort((a, b) => new Date(b.start_time).getTime() - new Date(a.start_time).getTime());

      const now = new Date();
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const week = startOfWeek(now);
      const month = new Date(now.getFullYear(), now.getMonth(), 1);

      let todayMin = 0, weekMin = 0, monthMin = 0, todayCount = 0;
      for (const entry of mine) {
        const start = new Date(entry.start_time);
        if (isNaN(start.getTime())) continue;
        const mins = Number(entry.duration_minutes) || 0;
        if (start >= today) { todayMin += mins; todayCount += 1; }
        if (start >= week) weekMin += mins;
        if (start >= month) monthMin += mins;
      }

      $('empTodayHours').textContent = hours(todayMin);
      $('empTodayCount').textContent = `${todayCount} ${todayCount === 1 ? 'entry' : 'entries'}`;
      $('empWeekHours').textContent = hours(weekMin);
      $('empMonthHours').textContent = hours(monthMin);

      if (!mine.length) {
        list.innerHTML = '<div class="employee-empty">No completed time entries yet. Start a timer and your records will appear here.</div>';
        return;
      }

      list.innerHTML = mine.slice(0, 12).map(entry => {
        const start = new Date(entry.start_time);
        const end = new Date(entry.end_time);
        const mins = Number(entry.duration_minutes) || 0;
        const duration = mins >= 60 ? `${Math.floor(mins / 60)}h ${mins % 60}m` : `${mins}m`;
        const day = start.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });
        const from = start.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        const to = end.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        return `<div class="employee-entry">
          <div class="employee-entry-main">
            <strong>${escapeHtml(entry.task_description || '(No description)')}</strong>
            <span>${escapeHtml(entry.project_name || 'No Project')} · ${escapeHtml(day)} · ${escapeHtml(from)}–${escapeHtml(to)}</span>
          </div>
          <span class="employee-entry-duration">${duration}</span>
        </div>`;
      }).join('');
    } catch (err) {
      list.innerHTML = `<div class="employee-empty">Could not load your entries: ${escapeHtml(err.message)}</div>`;
    }
  }

  async function startNewTask() {
    const projectId = $('empProject').value;
    const task = $('empTaskInput').value.trim();
    if (!task) {
      showError('Enter a task description first.');
      $('empTaskInput').focus();
      return;
    }
    const project = state.projects.find(p => String(p.project_id || 'none') === String(projectId));
    $('empStartTask').disabled = true;
    showError('');
    try {
      const res = await ClockroachActions.startTask({
        project_id: projectId || 'none',
        project_name: project ? project.project_name : 'No Project',
        task_description: task
      });
      if (!res.ok) {
        if (res.reason === 'running') {
          await refreshRunning();
          showError('A timer is already running.');
        } else {
          showError('Open the tracker once to finish setting up this workspace.');
        }
        return;
      }
      state.running = res.entry;
      $('empNewTaskCard').style.display = 'none';
      $('empTaskInput').value = '';
      renderRunning();
      await loadEntries();
    } catch (err) {
      showError(`Could not start timer: ${err.message}`);
    } finally {
      $('empStartTask').disabled = false;
    }
  }

  async function resumeLast() {
    $('empResumeLast').disabled = true;
    showError('');
    try {
      const res = await ClockroachActions.startLast();
      if (!res.ok) {
        if (res.reason === 'missing') showError('No last task yet. Start a new task below.');
        else if (res.reason === 'running') await refreshRunning();
        return;
      }
      state.running = res.entry;
      renderRunning();
      await loadEntries();
    } catch (err) {
      showError(`Could not resume the last task: ${err.message}`);
    } finally {
      $('empResumeLast').disabled = false;
    }
  }

  async function bootstrap() {
    const stored = await chrome.storage.local.get([
      'backend_type', 'supabase_url', 'supabase_anon_key', 'supabase_token',
      'spreadsheet_id', 'current_employee', 'runningTimer', 'workspace_name'
    ]);

    state.backend = stored.backend_type || null;
    state.url = stored.supabase_url || '';
    state.key = stored.supabase_anon_key || '';
    state.token = stored.supabase_token || '';
    state.sheet = stored.spreadsheet_id || '';
    state.employee = stored.current_employee || null;
    state.email = (state.employee && state.employee.email) || '';
    state.running = stored.runningTimer || null;

    if (!state.backend || !state.employee || !state.email) {
      $('empWho').textContent = '';
      $('empWorkspace').textContent = 'My dashboard';
      $('empTask').textContent = 'Open Clockroach and sign in to see your dashboard.';
      $('empTimer').textContent = '00:00:00';
      $('empStatus').textContent = 'Not signed in';
      $('empIdleActions').style.display = 'none';
      $('empEntries').innerHTML = '<div class="employee-empty">Open the extension and sign in to your company workspace first.</div>';
      return;
    }

    $('empWho').textContent = state.employee.name || state.email;
    $('empWho').title = state.email;
    $('empWorkspace').textContent = stored.workspace_name || 'My dashboard';
    renderRunning();
    tickTimer();

    chrome.storage.onChanged.addListener((changes, area) => {
      if (area === 'local' && changes.runningTimer) {
        state.running = changes.runningTimer.newValue || null;
        renderRunning();
      }
    });

    $('empOpenTracker').addEventListener('click', openTracker);

    $('empPause').addEventListener('click', async () => {
      showError('');
      $('empPause').disabled = true;
      try {
        await ClockroachActions.pauseResume();
        await refreshRunning();
      } catch (err) {
        showError(`Could not update the timer: ${err.message}`);
      } finally {
        $('empPause').disabled = false;
      }
    });

    $('empStop').addEventListener('click', async () => {
      showError('');
      $('empStop').disabled = true;
      try {
        await ClockroachActions.stop();
        await refreshRunning();
        await loadEntries();
      } catch (err) {
        showError(`Could not stop the timer: ${err.message}`);
      } finally {
        $('empStop').disabled = false;
      }
    });

    $('empResumeLast').addEventListener('click', resumeLast);

    $('empNewTaskBtn').addEventListener('click', async () => {
      await loadProjects();
      $('empNewTaskCard').style.display = 'block';
      $('empTaskInput').focus();
    });
    $('empCancelTask').addEventListener('click', () => {
      $('empNewTaskCard').style.display = 'none';
      showError('');
    });
    $('empStartTask').addEventListener('click', startNewTask);
    $('empTaskInput').addEventListener('keydown', e => {
      if (e.key === 'Enter') startNewTask();
    });

    await loadEntries();
    if (location.hash === '#new') {
      await loadProjects();
      $('empNewTaskCard').style.display = 'block';
      $('empTaskInput').focus();
    }
  }

  bootstrap().catch(err => {
    console.error(err);
    $('empEntries').innerHTML = `<div class="employee-empty">Dashboard failed to load: ${escapeHtml(err.message)}</div>`;
  });
})();
