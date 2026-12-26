#!/usr/bin/env node
/**
 * verify-reactplayground helper. Run from the repo root:
 *   node .cursor/skills/verify-reactplayground/scripts/verify.mjs launch
 *   node .cursor/skills/verify-reactplayground/scripts/verify.mjs doctor
 *   node .cursor/skills/verify-reactplayground/scripts/verify.mjs drive <login|food-lookup|theme-set|logout>
 *   node .cursor/skills/verify-reactplayground/scripts/verify.mjs cleanup
 *
 * Env: VERIFY_PORT (default 4350), VERIFY_EVIDENCE (default /tmp/verify-reactPlayGround-evidence),
 *      PLAYWRIGHT (path to playwright index.mjs if it does not resolve from this repo).
 * State: /tmp/verify-reactPlayGround-run/{run.json,server.log}
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const SKILL_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ROOT = path.resolve(SKILL_DIR, '../../..');
const STATE_DIR = '/tmp/verify-reactPlayGround-run';
const STATE_FILE = path.join(STATE_DIR, 'run.json');
const LOG_FILE = path.join(STATE_DIR, 'server.log');
const EVIDENCE = process.env.VERIFY_EVIDENCE || '/tmp/verify-reactPlayGround-evidence';
const PORT = Number(process.env.VERIFY_PORT || 4350);
const BASE = `http://127.0.0.1:${PORT}/reactPlayGround`;

const readState = () => (fs.existsSync(STATE_FILE) ? JSON.parse(fs.readFileSync(STATE_FILE, 'utf8')) : null);
function alive(pid) { try { process.kill(pid, 0); return true; } catch { return false; } }
function portOpen(port) {
  return new Promise((resolve) => {
    const s = net.connect({ host: '127.0.0.1', port }, () => { s.end(); resolve(true); });
    s.on('error', () => resolve(false));
  });
}
async function status(url) { try { return (await fetch(url)).status; } catch { return 0; } }

async function launch() {
  const st = readState();
  if (st && alive(st.pid)) throw new Error(`verification server already running (pid ${st.pid}); run cleanup first`);
  if (await portOpen(PORT)) throw new Error(`port ${PORT} is taken by a process this run did not start; set VERIFY_PORT`);
  fs.mkdirSync(STATE_DIR, { recursive: true });
  const log = fs.openSync(LOG_FILE, 'a');
  if (!fs.existsSync(path.join(ROOT, 'node_modules', 'vite'))) {
    const ci = spawn('npm', ['ci', '--no-audit', '--no-fund'], { cwd: ROOT, stdio: ['ignore', log, log] });
    if ((await new Promise((r) => ci.on('close', r))) !== 0) throw new Error(`npm ci failed; see ${LOG_FILE}`);
  }
  const build = spawn('npm', ['run', 'build'], { cwd: ROOT, stdio: ['ignore', log, log] });
  if ((await new Promise((r) => build.on('close', r))) !== 0) throw new Error(`npm run build failed; see ${LOG_FILE}`);
  // Serve dist/ under /reactPlayGround/ (production base) with an SPA fallback to index.html.
  const site = path.join(STATE_DIR, 'site');
  fs.rmSync(site, { recursive: true, force: true });
  fs.mkdirSync(site, { recursive: true });
  fs.cpSync(path.join(ROOT, 'dist'), path.join(site, 'reactPlayGround'), { recursive: true });
  const child = spawn('node', [path.join(SKILL_DIR, 'scripts', 'static-server.mjs'), site, String(PORT)], { cwd: ROOT, detached: true, stdio: ['ignore', log, log] });
  child.unref();
  fs.closeSync(log);
  fs.writeFileSync(STATE_FILE, JSON.stringify({ pid: child.pid, port: PORT, startedAt: new Date().toISOString() }, null, 2));
  const t0 = Date.now();
  while (Date.now() - t0 < 20000) {
    if ((await status(`${BASE}/`)) === 200) { console.log(JSON.stringify({ ok: true, url: `${BASE}/`, pid: child.pid, port: PORT })); return; }
    await new Promise((r) => setTimeout(r, 250));
  }
  try { process.kill(-child.pid, 'SIGTERM'); } catch {}
  throw new Error(`static server did not answer on ${BASE}/; see ${LOG_FILE}`);
}

async function doctor() {
  const st = readState();
  const problems = [];
  if (!st) problems.push('no run.json: this verification run did not launch a server');
  else {
    if (!alive(st.pid)) problems.push(`pid ${st.pid} is not running`);
    if (st.port !== PORT) problems.push(`state port ${st.port} != VERIFY_PORT ${PORT}`);
  }
  const code = await status(`${BASE}/`);
  if (code !== 200) problems.push(`GET ${BASE}/ -> ${code}`);
  if (!fs.existsSync(path.join(ROOT, 'dist', '404.html'))) problems.push('dist/404.html missing: GitHub Pages SPA fallback not produced by the build');
  console.log(JSON.stringify({ ok: problems.length === 0, url: `${BASE}/`, pid: st?.pid ?? null, problems }, null, 2));
  if (problems.length) process.exit(1);
}

async function loadChromium() {
  const req = createRequire(path.join(ROOT, 'package.json'));
  for (const t of [process.env.PLAYWRIGHT, 'playwright', 'playwright-core'].filter(Boolean)) {
    try {
      const m = t.startsWith('/') ? await import(pathToFileURL(t).href) : await import(pathToFileURL(req.resolve(t)).href);
      const c = m.chromium || m.default?.chromium;
      if (c) return c;
    } catch {}
  }
  throw new Error('Playwright not found. Run `npm i --no-save playwright` or set PLAYWRIGHT=/abs/path/to/playwright/index.mjs');
}

const FOODS = [
  { description: 'Apple', kcal: 52, protein_g: 0.3, fat_g: 0.2, carbs_g: 14 },
  { description: 'Applesauce', kcal: 68, protein_g: 0.2, fat_g: 0.2, carbs_g: 18 },
  { description: 'Banana', kcal: 89, protein_g: 1.1, fat_g: 0.3, carbs_g: 23 },
];

async function openBrowser() {
  const st = readState();
  if (!st || !alive(st.pid)) throw new Error('doctor would fail: run launch first');
  const chromium = await loadChromium();
  let browser;
  try { browser = await chromium.launch({ channel: 'chrome', headless: true }); }
  catch { browser = await chromium.launch({ headless: true }); }
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  // Stand-in for the food API (dev proxy /api -> localhost:3001, absent in the static build).
  await context.route(/\/api\/food\?q=/, (route) => {
    const q = new URL(route.request().url()).searchParams.get('q') || '';
    const body = q ? FOODS.filter((f) => f.description.toLowerCase().includes(q.toLowerCase())) : [];
    route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
  });
  const page = await context.newPage();
  page.setDefaultTimeout(15000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message.slice(0, 200)));
  return { browser, page, errors };
}

async function proof(name, page, region, extra = {}) {
  const dir = path.join(EVIDENCE, name);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'aria.txt'), await region.ariaSnapshot());
  await page.screenshot({ path: path.join(dir, 'page.png'), fullPage: true });
  fs.writeFileSync(path.join(dir, 'meta.json'), JSON.stringify({ feature: name, url: page.url(), at: new Date().toISOString(), ...extra }, null, 2));
  console.log(JSON.stringify({ ok: true, feature: name, url: page.url(), evidence: dir }));
}
const assert = (c, m) => { if (!c) throw new Error(`assertion failed: ${m}`); };

async function login(page) {
  await page.goto(`${BASE}/`, { waitUntil: 'networkidle' });
  await page.waitForURL(/\/login/);
  await page.getByRole('textbox', { name: 'Email' }).fill('demo@example.com');
  await page.getByPlaceholder('Password').fill('demo-password');
  await page.getByRole('button', { name: 'Login' }).click();
  await page.waitForURL(/\/dashboard/);
}

async function drive(feature) {
  const { browser, page, errors } = await openBrowser();
  try {
    if (feature === 'login') {
      await page.goto(`${BASE}/`, { waitUntil: 'networkidle' });
      await page.waitForURL(/\/login/);
      await page.getByRole('heading', { level: 1, name: 'Log into your Dashboard account' }).waitFor();
      // Empty submit shows validation errors.
      await page.getByRole('button', { name: 'Login' }).click();
      await page.getByText('Please input your email!').waitFor();
      await proof('login-validation', page, page.locator('main'), { action: 'submitted empty login form' });
      await page.getByRole('textbox', { name: 'Email' }).fill('demo@example.com');
      await page.getByPlaceholder('Password').fill('demo-password');
      await page.getByRole('button', { name: 'Login' }).click();
      await page.waitForURL(/\/dashboard/);
      await page.getByRole('link', { name: 'FoodLoopUp' }).waitFor();
      const cookies = (await page.context().cookies()).map((c) => c.name).sort();
      assert(cookies.includes('user'), `login should set the user cookie, got ${cookies}`);
      await page.reload({ waitUntil: 'networkidle' });
      assert(/\/dashboard/.test(page.url()), `session should survive reload, url ${page.url()}`);
      await proof('login', page, page.locator('body'), { action: 'filled Email/Password, clicked Login, reloaded', cookies, pageErrors: errors });
      return;
    }
    if (feature === 'food-lookup') {
      await login(page);
      await page.getByRole('link', { name: 'FoodLoopUp' }).click();
      await page.waitForURL(/\/foodLoopUp/);
      const search = page.getByPlaceholder('Search foods...');
      await search.fill('apple');
      await page.waitForTimeout(800);
      const results = page.locator('table').nth(1).locator('tbody tr');
      const names = await results.allInnerTexts();
      assert(names.some((n) => /Apple/.test(n)), `search apple returned ${JSON.stringify(names)}`);
      await results.filter({ hasText: 'Apple' }).first().click();
      await page.waitForTimeout(500);
      const selected = await page.locator('table').first().innerText();
      assert(/Apple/.test(selected), `selected table does not contain Apple: ${selected}`);
      await proof('food-lookup', page, page.locator('.ant-layout-content').first(), { action: 'searched "apple" (stubbed food API) and clicked the Apple row', results: names, selected: selected.slice(0, 300), note: 'food API stubbed; real /api/food backend not exercised', pageErrors: errors });
      return;
    }
    if (feature === 'theme-set') {
      await login(page);
      await page.getByRole('link', { name: 'ThemeSet' }).click();
      await page.waitForURL(/\/themeSet/);
      const sw = page.getByRole('switch', { name: 'Dark Mode Light Mode' });
      await sw.waitFor();
      const before = await sw.getAttribute('aria-checked');
      await sw.click();
      await page.waitForTimeout(500);
      const after = await sw.getAttribute('aria-checked');
      assert(before !== after, `dark mode switch did not change (${before})`);
      await page.getByRole('button', { name: 'Theme 3' }).click();
      await page.waitForTimeout(500);
      await proof('theme-set', page, page.locator('.ant-layout-content').first(), { action: `toggled dark mode (${before} -> ${after}) and picked Theme 3`, pageErrors: errors });
      return;
    }
    if (feature === 'logout') {
      await login(page);
      await page.getByRole('menuitem', { name: /Logout/ }).click();
      await page.waitForURL(/\/login/);
      const cookies = (await page.context().cookies()).map((c) => c.name);
      assert(!cookies.includes('user'), `user cookie still present after logout: ${cookies}`);
      await page.goto(`${BASE}/dashboard`, { waitUntil: 'networkidle' });
      await page.waitForTimeout(500);
      assert(/\/login/.test(page.url()), `dashboard after logout should redirect to login, url ${page.url()}`);
      await proof('logout', page, page.locator('body'), { action: 'clicked Logout, then opened /dashboard directly', cookies, pageErrors: errors });
      return;
    }
    throw new Error(`unknown feature ${feature}; use login | food-lookup | theme-set | logout`);
  } finally {
    await browser.close();
  }
}

async function cleanup() {
  const st = readState();
  if (st && alive(st.pid)) {
    try { process.kill(-st.pid, 'SIGTERM'); } catch { try { process.kill(st.pid, 'SIGTERM'); } catch {} }
    await new Promise((r) => setTimeout(r, 800));
  }
  fs.rmSync(STATE_DIR, { recursive: true, force: true });
  console.log(JSON.stringify({ ok: true, evidenceKept: fs.existsSync(EVIDENCE) ? fs.readdirSync(EVIDENCE) : [], evidence: EVIDENCE }));
}

const [cmd, arg] = process.argv.slice(2);
try {
  if (cmd === 'launch') await launch();
  else if (cmd === 'doctor') await doctor();
  else if (cmd === 'drive') await drive(arg);
  else if (cmd === 'cleanup') await cleanup();
  else { console.error('usage: verify.mjs launch | doctor | drive <feature> | cleanup'); process.exit(2); }
} catch (e) {
  console.error(JSON.stringify({ ok: false, error: e.message }));
  process.exit(1);
}
