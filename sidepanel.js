/* Clockroach side panel + mini widget */
(function () {
  'use strict';

  const $ = id => document.getElementById(id);
  let pipWindow = null;
  let pipInterval = null;

  function showError(message) {
    const box = $('spError');
    if (!box) return;
    box.textContent = message;
    box.style.display = message ? 'block' : 'none';
  }

  function labelFor(entry) {
    const project = entry.project_name || 'No Project';
    const task = entry.task_description || 'Untitled task';
    return `${project}: ${task}`;
  }

  function runningMarkup(entry) {
    const paused = ClockroachTimer.isPaused(entry);
    $('spTimer').textContent = ClockroachTimer.formatHMS(ClockroachTimer.activeSeconds(entry));
    $('spTask').textContent = paused ? `Paused — ${labelFor(entry)}` : labelFor(entry);
    $('spPause').textContent = paused ? 'Resume' : 'Pause';
    $('spPause').classList.toggle('is-paused', paused);
  }

  async function refresh() {
    const stored = await chrome.storage.local.get(['runningTimer']);
    const entry = stored.runningTimer;
    if (entry) {
      $('runningView').style.display = 'block';
      $('idleView').style.display = 'none';
      runningMarkup(entry);
    } else {
      $('runningView').style.display = 'none';
      $('idleView').style.display = 'block';
      const last = await chrome.storage.local.get('last_task');
      $('spStartLast').disabled = !(last && last.last_task);
    }
  }

  // Tick only while visible
  setInterval(() => {
    chrome.storage.local.get('runningTimer').then(({ runningTimer }) => {
      if (runningTimer && $('runningView').style.display !== 'none') {
        runningMarkup(runningTimer);
      }
    });
  }, 1000);

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'local' && changes.runningTimer) refresh();
  });

  $('spPause').addEventListener('click', async () => {
    showError('');
    try {
      await ClockroachActions.pauseResume();
      await refresh();
    } catch (err) {
      showError(`Could not update the timer: ${err.message}`);
    }
  });

  $('spStop').addEventListener('click', async () => {
    showError('');
    $('spStop').disabled = true;
    try {
      await ClockroachActions.stop();
      await refresh();
    } catch (err) {
      showError(`Could not stop the timer: ${err.message}`);
    } finally {
      $('spStop').disabled = false;
    }
  });

  $('spStartLast').addEventListener('click', async () => {
    showError('');
    $('spStartLast').disabled = true;
    try {
      const res = await ClockroachActions.startLast();
      if (!res.ok) {
        if (res.reason === 'missing') showError('Open the tracker once to configure a task.');
        else if (res.reason === 'running') await refresh();
      }
      await refresh();
    } catch (err) {
      showError(`Could not start the timer: ${err.message}`);
    } finally {
      $('spStartLast').disabled = false;
    }
  });

  async function openTracker() {
    try {
      if (chrome.action && chrome.action.openPopup) {
        await chrome.action.openPopup();
        return;
      }
    } catch (err) {
      console.warn('openPopup failed, opening a tab instead:', err);
    }
    chrome.tabs.create({ url: chrome.runtime.getURL('popup.html') });
  }

  $('openPopupBtn').addEventListener('click', openTracker);
  $('spOpenTracker').addEventListener('click', openTracker);

  function openDashboard(hash) {
    chrome.tabs.create({ url: chrome.runtime.getURL('employee.html' + (hash || '')) });
  }
  $('spStartNew').addEventListener('click', () => openDashboard('#new'));
  $('spDashboard').addEventListener('click', () => openDashboard(''));
  $('spDashboardRunning').addEventListener('click', () => openDashboard(''));

  // ---------- Document Picture-in-Picture mini widget ----------
  function pipMarkup(doc) {
    doc.body.innerHTML = `
      <div class="pip-inner">
        <div class="pip-timer" id="pipTimer">00:00:00</div>
        <div class="pip-task" id="pipTask"></div>
        <div class="pip-actions">
          <button id="pipPause" class="btn-secondary" type="button">Pause</button>
          <button id="pipStop" class="btn-primary" type="button">Stop</button>
        </div>
      </div>`;
    doc.getElementById('pipPause').addEventListener('click', async () => {
      try { await ClockroachActions.pauseResume(); renderPip(); refresh(); } catch (e) { console.error(e); }
    });
    doc.getElementById('pipStop').addEventListener('click', async () => {
      try { await ClockroachActions.stop(); renderPip(); refresh(); } catch (e) { console.error(e); }
    });
  }

  async function renderPip() {
    if (!pipWindow || pipWindow.closed) return;
    const doc = pipWindow.document;
    const { runningTimer } = await chrome.storage.local.get('runningTimer');
    const timer = doc.getElementById('pipTimer');
    const task = doc.getElementById('pipTask');
    const pause = doc.getElementById('pipPause');
    if (!timer || !task || !pause) return;
    if (!runningTimer) {
      timer.textContent = 'No timer';
      task.textContent = 'Open Clockroach to start';
      pause.disabled = true;
      doc.getElementById('pipStop').disabled = true;
      return;
    }
    pause.disabled = false;
    doc.getElementById('pipStop').disabled = false;
    const paused = ClockroachTimer.isPaused(runningTimer);
    timer.textContent = ClockroachTimer.formatHMS(ClockroachTimer.activeSeconds(runningTimer));
    task.textContent = paused ? `Paused — ${labelFor(runningTimer)}` : labelFor(runningTimer);
    pause.textContent = paused ? 'Resume' : 'Pause';
  }

  $('spPopout').addEventListener('click', async () => {
    if (!('documentPictureInPicture' in window)) {
      showError('Your Chrome version does not support the always-on-top widget (needs Chrome 116+).');
      return;
    }
    if (pipWindow && !pipWindow.closed) {
      pipWindow.focus();
      return;
    }
    try {
      pipWindow = await documentPictureInPicture.requestWindow({ width: 300, height: 138 });
      const doc = pipWindow.document;
      const link = doc.createElement('link');
      link.rel = 'stylesheet';
      link.href = chrome.runtime.getURL('styles.css');
      doc.head.appendChild(link);
      doc.body.className = 'pip-body';
      pipMarkup(doc);
      await renderPip();
      pipInterval = setInterval(renderPip, 1000);
      pipWindow.addEventListener('pagehide', () => {
        clearInterval(pipInterval);
        pipWindow = null;
      });
    } catch (err) {
      showError(`Could not open the mini widget: ${err.message}`);
    }
  });


  // ---------- Daily worksheet ----------
  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  async function planAvailable() {
    const s = await chrome.storage.local.get(['backend_type', 'supabase_token', 'current_employee']);
    return s.backend_type === 'supabase' && !!s.supabase_token && !!s.current_employee;
  }

  function renderCheckin(tasks) {
    const section = $('checkinSection');
    const listEl = $('checkinList');
    listEl.innerHTML = '';
    if (!tasks.length) {
      section.style.display = 'none';
      return;
    }
    section.style.display = 'block';
    tasks.forEach(task => {
      const row = el('div', 'worksheet-item');
      const title = el('span', 'worksheet-title', task.title);
      const actions = el('div', 'worksheet-actions');
      const done = el('button', 'btn-mini primary', 'Done');
      const carry = el('button', 'btn-mini', 'Carry');
      const skip = el('button', 'btn-mini', 'Skip');
      done.addEventListener('click', async () => {
        try { await ClockroachWorksheet.setStatus(task.task_id, 'done'); await loadCheckin(); }
        catch (err) { showError(err.message); }
      });
      carry.addEventListener('click', async () => {
        try { await ClockroachWorksheet.carry(task); await loadCheckin(); await loadPlan(); }
        catch (err) { showError(err.message); }
      });
      skip.addEventListener('click', async () => {
        try { await ClockroachWorksheet.setStatus(task.task_id, 'skipped'); await loadCheckin(); }
        catch (err) { showError(err.message); }
      });
      actions.append(done, carry, skip);
      row.append(title, actions);
      listEl.appendChild(row);
    });
  }

  async function loadCheckin() {
    try {
      if (!(await planAvailable())) {
        $('checkinSection').style.display = 'none';
        return;
      }
      renderCheckin(await ClockroachWorksheet.checkinSummary());
    } catch (err) {
      console.warn('Clockroach: check-in failed', err);
      $('checkinSection').style.display = 'none';
    }
  }

  async function renderToday(tasks) {
    const listEl = $('worksheetList');
    listEl.innerHTML = '';
    const done = tasks.filter(t => t.status === 'done').length;
    $('todayCount').textContent = tasks.length ? `${done}/${tasks.length} done` : '';

    if (!tasks.length) {
      listEl.appendChild(el('div', 'status', 'Plan 1–3 things for today.'));
      return;
    }

    tasks.forEach(task => {
      const row = el('div', 'worksheet-item' + (task.status === 'done' ? ' done' : ''));
      const check = el('button', 'worksheet-check', '✓');
      check.title = task.status === 'done' ? 'Mark as not done' : 'Mark as done';
      check.setAttribute('aria-label', check.title);
      check.addEventListener('click', async () => {
        try {
          await ClockroachWorksheet.setStatus(task.task_id, task.status === 'done' ? 'planned' : 'done');
          await loadPlan();
        } catch (err) { showError(err.message); }
      });

      const title = el('span', 'worksheet-title', task.title);

      const start = el('button', 'worksheet-start', 'Start');
      start.addEventListener('click', async () => {
        showError('');
        try {
          const stored = await chrome.storage.local.get('runningTimer');
          if (stored.runningTimer) {
            showError('Stop the current timer before starting another task.');
            return;
          }
          const res = await ClockroachActions.startTask({
            project_id: task.project_id || 'none',
            project_name: 'No Project',
            task_description: task.title
          });
          if (!res.ok) showError('Could not start the timer.');
          await refresh();
        } catch (err) { showError(`Could not start the timer: ${err.message}`); }
      });

      row.append(check, title, start);
      listEl.appendChild(row);
    });
  }

  async function loadPlan() {
    try {
      if (!(await planAvailable())) {
        $('planNote').style.display = 'block';
        $('planNote').textContent = 'The daily plan needs a Supabase workspace.';
        $('planInput').disabled = true;
        $('planAdd').disabled = true;
        $('worksheetList').innerHTML = '<div class="status">Not available for Google Sheets workspaces.</div>';
        return;
      }
      $('planNote').style.display = 'none';
      $('planInput').disabled = false;
      $('planAdd').disabled = false;
      renderToday(await ClockroachWorksheet.list(ClockroachWorksheet.todayStr()));
    } catch (err) {
      console.warn('Clockroach: plan failed', err);
      $('planNote').style.display = 'block';
      $('planNote').textContent = 'Could not load the daily plan. Check your connection.';
    }
  }

  async function addPlanTask() {
    const input = $('planInput');
    const title = input.value.trim();
    if (!title) return;
    $('planAdd').disabled = true;
    showError('');
    try {
      await ClockroachWorksheet.add(title);
      input.value = '';
      await loadPlan();
    } catch (err) {
      showError(err.message);
    } finally {
      $('planAdd').disabled = false;
    }
  }

  $('planAdd').addEventListener('click', addPlanTask);
  $('planInput').addEventListener('keydown', e => {
    if (e.key === 'Enter') addPlanTask();
  });

  async function applyWorksheetGate() {
    let team = false;
    try {
      const demo = await chrome.storage.local.get('demo_mode');
      team = !!demo.demo_mode || await ClockroachLicense.isPro();
    } catch (err) {
      team = false;
    }
    $('worksheetSection').style.display = team ? '' : 'none';
    $('worksheetUpsell').style.display = team ? 'none' : 'block';
    const upgrade = $('worksheetUpgrade');
    if (upgrade) upgrade.href = PRICING_URL;
    if (team) {
      loadPlan();
      loadCheckin();
    } else {
      $('checkinSection').style.display = 'none';
    }
  }

  refresh();
  applyWorksheetGate();
  if (typeof ClockroachOffline !== 'undefined') {
    ClockroachOffline.flush().then(result => {
      if (result.left) showError(`${result.left} change${result.left === 1 ? '' : 's'} waiting to sync.`);
    }).catch(() => {});
  }
})();
