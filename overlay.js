/**
 * Clockroach floating timer pill.
 * Runs on web pages only after the user turns on "Floating timer".
 * Shadow DOM keeps page styles out; only a timer + two actions are rendered.
 */
(function () {
  'use strict';

  const HOST_ID = 'clockroach-overlay-host';
  let host = null;
  let root = null;
  let timerNode = null;
  let pauseBtn = null;
  let stopBtn = null;
  let tick = null;

  function fmt(totalSeconds) {
    const s = Math.max(0, Math.floor(Number(totalSeconds) || 0));
    const h = String(Math.floor(s / 3600)).padStart(2, '0');
    const m = String(Math.floor((s % 3600) / 60)).padStart(2, '0');
    const sec = String(s % 60).padStart(2, '0');
    return `${h}:${m}:${sec}`;
  }

  function activeSeconds(entry) {
    const start = entry && entry.start_time ? new Date(entry.started_at || entry.start_time).getTime() : 0;
    if (!start) return 0;
    const pausedAt = entry.paused_at ? new Date(entry.paused_at).getTime() : null;
    const end = pausedAt || Date.now();
    return Math.max(0, Math.floor((end - start) / 1000) - (Number(entry.paused_seconds) || 0));
  }

  function ensureHost() {
    if (host && host.isConnected) return;
    host = document.createElement('div');
    host.id = HOST_ID;
    host.style.all = 'initial';
    host.style.position = 'fixed';
    host.style.zIndex = '2147483647';
    host.style.right = '18px';
    host.style.bottom = '18px';
    root = host.attachShadow({ mode: 'open' });
    root.innerHTML = `
      <style>
        :host { all: initial; }
        .pill {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          padding: 7px 9px;
          border-radius: 12px;
          background: #0B1512;
          border: 1px solid rgba(244,242,236,.16);
          color: #F2F5F2;
          font-family: 'IBM Plex Mono', ui-monospace, monospace;
          box-shadow: 0 10px 28px rgba(0,0,0,.35);
          cursor: grab;
          user-select: none;
        }
        .pill:active { cursor: grabbing; }
        .dot { width: 7px; height: 7px; border-radius: 50%; background: #17B26A; }
        .pill.paused .dot { background: #9AA8A0; }
        .time { font-size: 13px; font-variant-numeric: tabular-nums; letter-spacing: -.01em; }
        .task { font-family: -apple-system, BlinkMacSystemFont, sans-serif; font-size: 10px; color: #9AA8A0; max-width: 130px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .btn {
          all: unset;
          cursor: pointer;
          width: 22px; height: 22px;
          border-radius: 6px;
          display: inline-flex; align-items: center; justify-content: center;
          color: #9AA8A0;
          font-size: 12px;
        }
        .btn:hover { background: rgba(255,255,255,.08); color: #F2F5F2; }
        .btn.stop:hover { color: #E5484D; }
      </style>
      <div class="pill" id="pill">
        <span class="dot"></span>
        <span class="time" id="time">00:00:00</span>
        <span class="task" id="task"></span>
        <button class="btn" id="pause" title="Pause" aria-label="Pause">❚❚</button>
        <button class="btn stop" id="stop" title="Stop" aria-label="Stop">■</button>
      </div>`;
    document.documentElement.appendChild(host);

    timerNode = root.getElementById('time');
    pauseBtn = root.getElementById('pause');
    stopBtn = root.getElementById('stop');

    pauseBtn.addEventListener('click', () => {
      chrome.runtime.sendMessage({ type: 'roach:pause' });
    });
    stopBtn.addEventListener('click', () => {
      chrome.runtime.sendMessage({ type: 'roach:stop' });
    });

    // Drag
    const pill = root.getElementById('pill');
    let dragging = false;
    let startX = 0;
    let startY = 0;
    let originLeft = 0;
    let originTop = 0;
    pill.addEventListener('pointerdown', e => {
      if (e.target.closest('button')) return;
      dragging = true;
      const rect = host.getBoundingClientRect();
      originLeft = rect.left;
      originTop = rect.top;
      startX = e.clientX;
      startY = e.clientY;
      host.style.right = 'auto';
      host.style.bottom = 'auto';
      host.style.left = `${rect.left}px`;
      host.style.top = `${rect.top}px`;
      pill.setPointerCapture(e.pointerId);
    });
    pill.addEventListener('pointermove', e => {
      if (!dragging) return;
      host.style.left = `${Math.max(4, originLeft + e.clientX - startX)}px`;
      host.style.top = `${Math.max(4, originTop + e.clientY - startY)}px`;
    });
    const stopDrag = () => { dragging = false; };
    pill.addEventListener('pointerup', stopDrag);
    pill.addEventListener('pointercancel', stopDrag);
  }

  function removeHost() {
    if (host) host.remove();
    host = null;
    root = null;
  }

  function render(entry) {
    if (!entry) { removeHost(); return; }
    ensureHost();
    const paused = !!entry.paused_at;
    const pill = root.getElementById('pill');
    pill.classList.toggle('paused', paused);
    timerNode.textContent = fmt(activeSeconds(entry));
    const task = root.getElementById('task');
    task.textContent = paused ? 'paused' : (entry.task_description || '');
    pauseBtn.textContent = paused ? '▶' : '❚❚';
    pauseBtn.title = paused ? 'Resume' : 'Pause';
  }

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local') return;
    if (changes.runningTimer || changes.overlay_enabled) sync();
  });

  function startTick() {
    if (tick) return;
    tick = setInterval(async () => {
      if (!host) return;
      const stored = await chrome.storage.local.get('runningTimer');
      if (stored.runningTimer) render(stored.runningTimer);
    }, 1000);
  }

  function stopTick() {
    if (tick) {
      clearInterval(tick);
      tick = null;
    }
  }

  async function sync() {
    const stored = await chrome.storage.local.get(['runningTimer', 'overlay_enabled']);
    if (!stored.overlay_enabled || !stored.runningTimer) {
      removeHost();
      stopTick();
      return;
    }
    render(stored.runningTimer);
    startTick();
  }

  sync();
})();
