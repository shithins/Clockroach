#!/usr/bin/env node
/* Clockroach E2E smoke test.
 *
 * Runs the real unpacked extension in Chromium (Playwright) against a mocked
 * Supabase REST/Auth API. Covers: login, start/pause/resume/stop, side panel,
 * daily worksheet + check-in, floating overlay, admin reports/timesheets/license,
 * and the join-link onboarding flow.
 *
 * Setup (outside the repo):
 *   mkdir /tmp/pw && cd /tmp/pw
 *   npm i playwright
 *   npx playwright install chromium
 *
 * Run:
 *   NODE_PATH=/tmp/pw/node_modules PLAYWRIGHT_BROWSERS_PATH=/tmp/pw-browsers \
 *     node tests/e2e/run.js
 */
const assert = require('assert');
const fs = require('fs');
const { execFileSync } = require('child_process');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '../..');
const EXE = process.env.CHROME_FOR_TESTING ||
  '/tmp/pw-browsers/chromium-1255/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing';
const ARTIFACTS = path.join(__dirname, 'artifacts');
fs.mkdirSync(ARTIFACTS, { recursive: true });

const DAY = 86400000;
const iso = ms => new Date(ms).toISOString();
const today = () => new Date().toISOString().slice(0, 10);
const yesterday = () => new Date(Date.now() - DAY).toISOString().slice(0, 10);

const mia = { employee_id: 'e2', email: 'mia@acme.test', name: 'Mia Chen', department: 'Development', role: 'employee', active: true };
const admin = { employee_id: 'e1', email: 'admin@acme.test', name: 'Admin Owner', department: 'Development', role: 'admin', active: true };
const sam = { employee_id: 'e3', email: 'sam@acme.test', name: 'Sam Ortiz', department: 'Marketing', role: 'employee', active: true };

function baseDb() {
  const now = Date.now();
  return {
    employees: [admin, mia, sam],
    projects: [
      { project_id: 'p1', project_name: 'Apollo', department: 'Development', active: true },
      { project_id: 'p2', project_name: 'Beacon', department: 'Development, Marketing', active: true }
    ],
    task_presets: [
      { task_id: 't1', task_name: 'Code review', department: 'Development', active: true }
    ],
    departments: [
      { department_id: 'd1', department_name: 'Development', parent_department: null },
      { department_id: 'd2', department_name: 'Marketing', parent_department: null }
    ],
    company_settings: [{ setting_key: 'company_name', setting_value: 'Acme Studio' }],
    time_entries: [
      {
        entry_id: 'te-mia-1', employee_email: mia.email, project_id: 'p1', project_name: 'Apollo',
        department: 'Development', task_description: 'API refactor',
        start_time: iso(now - 2 * 3600000), end_time: iso(now - 1 * 3600000),
        duration_minutes: 60, paused_seconds: 0
      },
      {
        entry_id: 'te-sam-1', employee_email: sam.email, project_id: 'p2', project_name: 'Beacon',
        department: 'Marketing', task_description: 'Landing copy',
        start_time: iso(now - 5 * 3600000), end_time: iso(now - 4 * 3600000),
        duration_minutes: 60, paused_seconds: 0
      }
    ],
    worksheet_tasks: [
      {
        task_id: 'ws-yesterday', employee_email: mia.email, plan_date: yesterday(),
        title: 'Ship API docs', status: 'planned', sort_order: 0
      }
    ]
  };
}

const state = {
  db: baseDb(),
  calls: [],
  extId: null,
  context: null,
  sw: null
};

function json(route, body, status = 200) {
  return route.fulfill({
    status,
    contentType: 'application/json',
    body: JSON.stringify(body)
  });
}

async function handleApi(route) {
  const req = route.request();
  const url = new URL(req.url());
  const method = req.method();
  const table = url.pathname.split('/').pop();
  state.calls.push(`${method} ${url.pathname}`);

  if (url.pathname.includes('/auth/v1/token')) {
    return json(route, {
      access_token: 'e2e-token',
      refresh_token: 'e2e-refresh',
      expires_in: 3600,
      user: { email: mia.email }
    });
  }
  if (url.pathname.includes('/auth/v1/recover')) return json(route, {});

  if (method === 'GET') {
    let rows = state.db[table] || [];
    const endFilter = url.searchParams.get('end_time');
    if (endFilter === 'is.null') rows = rows.filter(r => !r.end_time);
    const dateFilter = url.searchParams.get('plan_date');
    if (dateFilter && dateFilter.startsWith('eq.')) {
      const want = dateFilter.slice(3);
      rows = rows.filter(r => r.plan_date === want);
    }
    const emailFilter = url.searchParams.get('employee_email');
    if (emailFilter && emailFilter.startsWith('eq.')) {
      const want = emailFilter.slice(3);
      rows = rows.filter(r => r.employee_email === want);
    }
    return json(route, rows);
  }

  const body = req.postData() ? JSON.parse(req.postData()) : {};

  if (method === 'POST') {
    if (table === 'register_employee') return json(route, mia);
    const row = Object.assign({}, body);
    if (table === 'time_entries') row.entry_id = row.entry_id || `te-${Date.now()}`;
    if (table === 'worksheet_tasks') row.task_id = row.task_id || `ws-${Date.now()}`;
    state.db[table] = state.db[table] || [];
    state.db[table].push(row);
    return json(route, [row], 201);
  }

  if (method === 'PATCH' || method === 'DELETE') {
    const key = table === 'worksheet_tasks' ? 'task_id' : 'entry_id';
    const filter = url.searchParams.get(key);
    const id = filter && filter.startsWith('eq.') ? filter.slice(3) : null;
    state.db[table] = state.db[table] || [];
    const index = state.db[table].findIndex(r => String(r[key]) === id);
    if (method === 'DELETE') {
      if (index >= 0) state.db[table].splice(index, 1);
      return json(route, []);
    }
    if (index >= 0) state.db[table][index] = Object.assign({}, state.db[table][index], body);
    return json(route, index >= 0 ? [state.db[table][index]] : []);
  }

  return json(route, {});
}

async function setStore(data) {
  await state.sw.evaluate(payload => chrome.storage.local.set(payload), data);
}
async function clearStore() {
  await state.sw.evaluate(() => chrome.storage.local.clear());
}
async function getStore(keys) {
  return state.sw.evaluate(list => chrome.storage.local.get(list), keys);
}

function step(name) {
  console.log(`• ${name}`);
}
function ok(name) {
  console.log(`  ✓ ${name}`);
}

(async () => {
  const profile = `/tmp/pw/e2e-profile-${Date.now()}`;
  state.context = await chromium.launchPersistentContext(profile, {
    executablePath: EXE,
    headless: true,
    args: [
      `--disable-extensions-except=${ROOT}`,
      `--load-extension=${ROOT}`,
      '--no-first-run',
      '--no-default-browser-check'
    ]
  });
  state.context.on('page', p => p.on('pageerror', err => console.log('  [pageerror]', err.message)));
  state.sw = state.context.serviceWorkers()[0] || await state.context.waitForEvent('serviceworker', { timeout: 15000 });
  state.extId = new URL(state.sw.url()).host;
  console.log('extension:', state.extId);
  await state.context.route('https://demo.supabase.co/**', handleApi);

  await setStore({
    backend_type: 'supabase',
    supabase_url: 'https://demo.supabase.co',
    supabase_anon_key: 'anon',
    supabase_token: 'e2e-token',
    supabase_user_email: mia.email,
    current_employee: mia,
    company_settings: state.db.company_settings
  });

  // ---------- 1. Popup: timer, pause, resume, stop ----------
  step('popup login + timer');
  const popup = await state.context.newPage();
  await popup.goto(`chrome-extension://${state.extId}/popup.html`);
  await popup.waitForSelector('#mainView', { state: 'visible', timeout: 10000 });
  assert(await popup.locator('#greeting').textContent().then(t => t.includes('Mia')));
  ok('logged in with saved session');

  await popup.selectOption('#projectSelect', 'p1');
  await popup.fill('#taskInput', 'API refactor');
  await popup.click('#startBtn');
  await popup.waitForSelector('#timerContainer', { state: 'visible' });
  assert(state.calls.some(c => c === 'POST /rest/v1/time_entries'));
  ok('start timer inserts an entry');

  await popup.waitForTimeout(1100);
  await popup.click('#pauseBtn');
  await popup.waitForFunction(() => document.getElementById('pauseLabel').textContent === 'Resume');
  const paused = await getStore('runningTimer');
  assert(paused.runningTimer && paused.runningTimer.paused_at);
  ok('pause persists paused_at');

  await popup.click('#pauseBtn');
  await popup.waitForFunction(() => document.getElementById('pauseLabel').textContent === 'Pause');
  const resumed = await getStore('runningTimer');
  assert(resumed.runningTimer && !resumed.runningTimer.paused_at);
  ok('resume clears paused_at');

  await popup.click('#stopBtn');
  await popup.waitForSelector('#startForm', { state: 'visible' });
  const stopped = await getStore('runningTimer');
  assert(!stopped.runningTimer);
  assert(state.calls.some(c => c === 'PATCH /rest/v1/time_entries'));
  ok('stop finalizes the entry');
  await popup.screenshot({ path: path.join(ARTIFACTS, 'popup.png') });

  // ---------- 2. Side panel + worksheet ----------
  step('side panel + daily worksheet');
  const panel = await state.context.newPage();
  await panel.goto(`chrome-extension://${state.extId}/sidepanel.html`);
  await panel.waitForSelector('#idleView', { state: 'visible' });
  await panel.click('#spStartLast');
  await panel.waitForSelector('#runningView', { state: 'visible' });
  ok('side panel starts the last task');

  await panel.fill('#planInput', 'Review PR #42');
  await panel.click('#planAdd');
  await panel.waitForSelector('#worksheetList .worksheet-item');
  assert((await panel.locator('#worksheetList .worksheet-item').first().textContent()).includes('Review PR #42'));
  ok('worksheet adds a task');

  await panel.locator('#worksheetList .worksheet-item .worksheet-check').first().click();
  await panel.waitForSelector('#worksheetList .worksheet-item.done');
  ok('worksheet marks a task done');

  const checkin = panel.locator('#checkinSection');
  assert(await checkin.isVisible());
  await checkin.locator('.btn-mini.primary').first().click();
  await panel.waitForTimeout(400);
  ok('next-day check-in shows yesterday’s task');
  await panel.screenshot({ path: path.join(ARTIFACTS, 'sidepanel.png') });

  // ---------- 3. Floating overlay ----------
  step('floating timer overlay');
  await setStore({
    overlay_enabled: true,
    runningTimer: {
      entry_id: 'overlay-demo',
      start_time: iso(Date.now() - 65000),
      paused_seconds: 0,
      paused_at: null,
      project_name: 'Apollo',
      task_description: 'API refactor'
    }
  });
  state.context.route('https://example.test/**', route => route.fulfill({
    status: 200,
    contentType: 'text/html',
    body: '<!doctype html><title>E2E page</title><h1>Work page</h1>'
  }));
  const page = await state.context.newPage();
  await page.goto('https://example.test/');
  await page.waitForSelector('#clockroach-overlay-host', { timeout: 8000 });
  const overlayText = await page.evaluate(() =>
    document.getElementById('clockroach-overlay-host').shadowRoot.textContent
  );
  assert(overlayText.includes('API refactor'));
  ok('overlay pill renders with the task');
  await page.evaluate(() => {
    const root = document.getElementById('clockroach-overlay-host').shadowRoot;
    root.getElementById('pause').click();
  });
  await page.waitForTimeout(600);
  const overlayPaused = await getStore('runningTimer');
  assert(overlayPaused.runningTimer && overlayPaused.runningTimer.paused_at);
  ok('overlay pause reaches the timer state');
  await page.screenshot({ path: path.join(ARTIFACTS, 'overlay.png') });

  // ---------- 4. Admin: reports, timesheets, license ----------
  step('admin reports + timesheets + license');
  const licenseKey = (() => {
    if (process.env.CLOCKROACH_LICENSE) return process.env.CLOCKROACH_LICENSE.trim();
    const cached = '/tmp/clockroach_license.txt';
    if (fs.existsSync(cached)) return fs.readFileSync(cached, 'utf8').trim();
    return execFileSync(process.execPath, [path.join(ROOT, 'tools/license/issue.js'), '--plan', 'pro'], { encoding: 'utf8' }).trim();
  })();
  await setStore({
    current_employee: admin,
    supabase_user_email: admin.email,
    license: licenseKey
  });
  const adminPage = await state.context.newPage();
  await adminPage.goto(`chrome-extension://${state.extId}/admin.html`);
  await adminPage.waitForSelector('#tab-reports', { timeout: 10000 });
  assert(await adminPage.locator('#tab-reports').isVisible());
  ok('admin dashboard loads');

  await adminPage.click('#runReportBtn');
  await adminPage.waitForSelector('#chartCard', { state: 'visible' });
  assert(await adminPage.locator('#hoursChart .chart-bar').count() > 0);
  ok('reports chart renders');

  await adminPage.click('.tab[data-tab="timesheets"]');
  await adminPage.selectOption('#tsEmployee', mia.email);
  await adminPage.click('#tsLoadBtn');
  await adminPage.waitForSelector('#tsTable', { state: 'visible' });
  assert((await adminPage.locator('#tsSummary').textContent()).includes('entries'));
  ok('timesheets load a week');

  await adminPage.click('.tab[data-tab="nest"]');
  await adminPage.waitForTimeout(300);
  assert((await adminPage.locator('#licenseStatus').textContent()).includes('Pro license active'));
  ok('offline license verifies as Pro');
  await adminPage.screenshot({ path: path.join(ARTIFACTS, 'admin.png') });

  // ---------- 5. Join link → sign up/sign in ----------
  step('join link onboarding');
  await clearStore();
  const code = Buffer.from(JSON.stringify({
    v: 2, t: 'supabase', u: 'https://demo.supabase.co', k: 'anon', n: 'Acme Studio'
  })).toString('base64url');
  const joinPage = await state.context.newPage();
  await joinPage.goto(`chrome-extension://${state.extId}/popup.html#join=${code}`);
  await joinPage.waitForSelector('#joinConfirmModal', { state: 'visible' });
  assert((await joinPage.locator('#joinConfirmName').textContent()).includes('Acme Studio'));
  ok('join link shows workspace confirmation');
  await joinPage.click('#joinAcceptBtn');
  await joinPage.waitForSelector('#unifiedAuthView', { state: 'visible', timeout: 10000 });
  assert(await joinPage.locator('#unifiedInviteCodeWrapper').isHidden());
  ok('sign-in screen no longer asks for the invite code');
  await joinPage.fill('#unifiedEmail', mia.email);
  await joinPage.fill('#unifiedPassword', 'password123');
  await joinPage.click('#unifiedSubmitBtn');
  await joinPage.waitForSelector('#mainView', { state: 'visible', timeout: 10000 });
  ok('joined workspace can sign in');

  // ---------- 6. Built-in demo mode (no database) ----------
  step('built-in demo workspace');
  await clearStore();
  const demoPage = await state.context.newPage();
  await demoPage.goto(`chrome-extension://${state.extId}/popup.html`);
  await demoPage.waitForSelector('#joinView', { state: 'visible' });
  await demoPage.click('#demoBtn');
  await demoPage.waitForSelector('#mainView', { state: 'visible', timeout: 10000 });
  const demoGreeting = await demoPage.locator('#greeting').textContent();
  assert(demoGreeting.includes('Demo Owner') && demoGreeting.includes('Acme Studio (Demo)'));
  const projectOptions = await demoPage.locator('#projectSelect option').count();
  assert(projectOptions > 1);
  await demoPage.selectOption('#projectSelect', { index: 1 });
  await demoPage.fill('#taskInput', 'Demo task');
  await demoPage.click('#startBtn');
  await demoPage.waitForSelector('#timerContainer', { state: 'visible' });
  await demoPage.waitForTimeout(1100);
  await demoPage.click('#pauseBtn');
  await demoPage.waitForFunction(() => document.getElementById('pauseLabel').textContent === 'Resume');
  await demoPage.click('#stopBtn');
  await demoPage.waitForSelector('#startForm', { state: 'visible' });
  ok('demo workspace runs the full timer flow without a database');
  await demoPage.screenshot({ path: path.join(ARTIFACTS, 'demo.png') });

  console.log('\nE2E passed. Screenshots in', ARTIFACTS);
  await state.context.close();
})().catch(async err => {
  console.error('\nE2E FAILED:', err.message);
  if (state.context) {
    try {
      const pages = state.context.pages();
      if (pages[0]) await pages[0].screenshot({ path: path.join(ARTIFACTS, 'failure.png') });
    } catch (e) {}
    await state.context.close();
  }
  process.exit(1);
});
