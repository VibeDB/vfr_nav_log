#!/usr/bin/env node
/**
 * Drive the VFR nav log the way a user does.
 *
 *   node .cursor/skills/verify-vfr-nav-log/verify.mjs launch
 *   node .cursor/skills/verify-vfr-nav-log/verify.mjs doctor
 *   node .cursor/skills/verify-vfr-nav-log/verify.mjs drive import-export
 *   node .cursor/skills/verify-vfr-nav-log/verify.mjs cleanup
 *
 * VERIFY_PORT (default 5199) and VERIFY_STATE (default artifacts/verify/instance.json)
 * select the instance. Evidence is written under artifacts/verify/ and is not removed
 * by cleanup.
 */
import { execFileSync, spawn } from 'node:child_process';
import { openSync } from 'node:fs';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { createServer } from 'vite';
import { chromium } from 'playwright';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../../..',
);
const port = Number(process.env.VERIFY_PORT || 5199);
const statePath = path.resolve(
  root,
  process.env.VERIFY_STATE || 'artifacts/verify/instance.json',
);
const evidenceRoot = path.join(root, 'artifacts/verify');

function url() {
  return `http://127.0.0.1:${port}/`;
}

async function readState() {
  try {
    return JSON.parse(await readFile(statePath, 'utf8'));
  } catch {
    return null;
  }
}

function listenerPid(listenPort) {
  try {
    const out = execFileSync('netstat', ['-ltnp'], { encoding: 'utf8' });
    for (const line of out.split('\n')) {
      if (!line.includes('LISTEN') || !line.includes(`:${listenPort} `))
        continue;
      const match = line.match(/(\d+)\/node/);
      if (match) return Number(match[1]);
    }
  } catch {
    return null;
  }
  return null;
}

function alive(pid) {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

async function waitForReady(timeoutMs = 30000) {
  const deadline = Date.now() + timeoutMs;
  let last = 'no response';
  while (Date.now() < deadline) {
    try {
      const res = await fetch(url());
      const body = await res.text();
      if (res.ok && body.includes('id="root"')) return;
      last = `HTTP ${res.status}`;
    } catch (err) {
      last = err instanceof Error ? err.message : String(err);
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`dev server not usable at ${url()} (${last})`);
}

async function exampleFixture() {
  const server = await createServer({
    configFile: path.join(root, 'vite.config.ts'),
    server: { middlewareMode: true },
    appType: 'custom',
    logLevel: 'error',
  });
  try {
    const example = await server.ssrLoadModule('/src/lib/example.ts');
    const storage = await server.ssrLoadModule('/src/lib/storage.ts');
    return storage.toFileContent(example.exampleFlight());
  } finally {
    await server.close();
  }
}

async function launch() {
  const existing = await readState();
  if (existing && alive(existing.pid)) {
    throw new Error(
      `instance already running pid ${existing.pid} at ${existing.url}. Run cleanup first, or set VERIFY_PORT and VERIFY_STATE for a second instance.`,
    );
  }
  await mkdir(path.dirname(statePath), { recursive: true });
  const logPath = path.join(evidenceRoot, 'dev.log');
  await mkdir(evidenceRoot, { recursive: true });
  const logFd = openSync(logPath, 'a');
  const child = spawn(
    'npm',
    [
      'run',
      'dev',
      '--',
      '--host',
      '127.0.0.1',
      '--port',
      String(port),
      '--strictPort',
    ],
    { cwd: root, detached: true, stdio: ['ignore', logFd, logFd] },
  );
  child.unref();
  try {
    await waitForReady();
  } catch (err) {
    if (alive(child.pid)) {
      try {
        process.kill(-child.pid, 'SIGTERM');
      } catch {
        process.kill(child.pid, 'SIGTERM');
      }
    }
    throw err;
  }
  const serverPid = listenerPid(port) ?? child.pid;
  const state = {
    pid: serverPid,
    wrapperPid: child.pid,
    port,
    url: url(),
    startedAt: new Date().toISOString(),
  };
  await writeFile(statePath, JSON.stringify(state, null, 2));
  console.log(`ready ${url()} pid ${serverPid}`);
}

async function doctor() {
  const state = await readState();
  if (!state) throw new Error(`no instance file at ${statePath}`);
  if (!alive(state.pid)) {
    throw new Error(`pid ${state.pid} is not running`);
  }
  if (state.port !== port) {
    throw new Error(
      `VERIFY_PORT is ${port} but the recorded instance uses ${state.port}. Unset VERIFY_PORT or point VERIFY_STATE at that run.`,
    );
  }
  const res = await fetch(url());
  const body = await res.text();
  if (!res.ok || !body.includes('id="root"')) {
    throw new Error(`GET ${url()} is not the nav log (HTTP ${res.status})`);
  }
  console.log(
    `ok url=${url()} pid=${state.pid} port=${state.port} title-shell=root`,
  );
}

async function browser() {
  try {
    return await chromium.launch({ channel: 'chrome', headless: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    throw new Error(
      `Playwright could not launch Google Chrome (channel "chrome"). Install Chrome or set up Playwright's Chromium. ${message}`,
      { cause: err },
    );
  }
}

async function driveImportExport() {
  await doctor();
  const fixture = await exampleFixture();
  const dir = path.join(evidenceRoot, 'import-export');
  await mkdir(dir, { recursive: true });
  const fixturePath = path.join(dir, 'example-flight.json');
  await writeFile(fixturePath, fixture);

  const browserHandle = await browser();
  const context = await browserHandle.newContext({ acceptDownloads: true });
  const page = await context.newPage();
  page.on('dialog', (dialog) => {
    throw new Error(
      `unexpected dialog "${dialog.message()}". A fresh context on a new flight does not confirm import. A dialog means this profile was not empty.`,
    );
  });
  try {
    await page.goto(url(), { waitUntil: 'networkidle' });
    const before = await page.locator('h1').innerText();
    if (before !== 'Log de nav VFR') {
      throw new Error(`expected French title, got ${before}`);
    }
    if (await page.getByText('LFPN').count()) {
      throw new Error(
        'LFPN is already on the sheet. The context was not empty.',
      );
    }

    await page.locator('input[type="file"]').setInputFiles(fixturePath);
    await page.getByRole('status').filter({ hasText: 'Importé :' }).waitFor();
    await page.getByText('Etangs HOL').first().waitFor();
    await page.getByText('47 Nm').first().waitFor();

    await page.screenshot({
      path: path.join(dir, 'screen.png'),
      fullPage: true,
    });

    const stored = await page.evaluate(() =>
      localStorage.getItem('vfr_nav_log:flight:v1'),
    );
    await writeFile(path.join(dir, 'localStorage-before-reload.json'), stored);

    await page.reload({ waitUntil: 'networkidle' });
    await page.getByText('LFPT').first().waitFor();
    const storedAfter = await page.evaluate(() =>
      localStorage.getItem('vfr_nav_log:flight:v1'),
    );
    await writeFile(
      path.join(dir, 'localStorage-after-reload.json'),
      storedAfter,
    );
    if (!storedAfter.includes('LFPN')) {
      throw new Error('reload lost LFPN from localStorage');
    }
    await page.screenshot({
      path: path.join(dir, 'after-reload.png'),
      fullPage: true,
    });

    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'Exporter', exact: true }).click(),
    ]);
    const exportPath = path.join(dir, 'exported.json');
    await download.saveAs(exportPath);
    const exported = JSON.parse(await readFile(exportPath, 'utf8'));
    if (!exported.flight?.start?.report?.includes('LFPN')) {
      throw new Error('exported JSON does not contain the imported departure');
    }
    if (exported.flight.legs[0].dist !== '11') {
      throw new Error(
        `exported first leg dist is ${exported.flight.legs[0].dist}, expected 11`,
      );
    }
    await page
      .getByRole('status')
      .filter({ hasText: 'Vol exporté.' })
      .waitFor();

    await page.emulateMedia({ media: 'print' });
    await page.screenshot({
      path: path.join(dir, 'print.png'),
      fullPage: true,
    });
    const halves = await page.locator('.print-pages .sheet').count();
    if (halves < 2) {
      throw new Error(`print view has ${halves} sheets, expected two-up`);
    }

    await writeFile(
      path.join(dir, 'result.json'),
      JSON.stringify(
        {
          feature: 'import-export',
          entryPoint: 'Importer file input',
          url: url(),
          status: 'passed',
          halves,
        },
        null,
        2,
      ),
    );
    console.log(`passed import-export evidence ${dir}`);
  } finally {
    await context.close();
    await browserHandle.close();
  }
}

async function drive(feature) {
  if (feature === 'import-export') return driveImportExport();
  throw new Error(
    `no scripted drive for "${feature}". Follow its feature file with the same fresh context, selectors, and evidence rules. Scripted drive is implemented for: import-export.`,
  );
}

async function cleanup() {
  const state = await readState();
  if (!state) {
    console.log('no instance to stop');
    return;
  }
  for (const pid of [state.pid, state.wrapperPid]) {
    if (!pid || !alive(pid)) continue;
    try {
      process.kill(-pid, 'SIGTERM');
    } catch {
      try {
        process.kill(pid, 'SIGTERM');
      } catch {
        /* already gone */
      }
    }
  }
  const deadline = Date.now() + 5000;
  while (
    (alive(state.pid) || alive(state.wrapperPid)) &&
    Date.now() < deadline
  ) {
    await new Promise((r) => setTimeout(r, 100));
  }
  for (const pid of [state.pid, state.wrapperPid]) {
    if (pid && alive(pid)) {
      try {
        process.kill(pid, 'SIGKILL');
      } catch {
        /* already gone */
      }
    }
  }
  await rm(statePath, { force: true });
  console.log(`stopped pid ${state.pid}. Evidence left in ${evidenceRoot}`);
}

const [cmd, arg] = process.argv.slice(2);
try {
  if (cmd === 'launch') await launch();
  else if (cmd === 'doctor') await doctor();
  else if (cmd === 'drive') {
    if (!arg) throw new Error('usage: drive <feature-id>');
    await drive(arg);
  } else if (cmd === 'cleanup') await cleanup();
  else {
    throw new Error(
      'usage: verify.mjs launch | doctor | drive <feature-id> | cleanup',
    );
  }
} catch (err) {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
}
