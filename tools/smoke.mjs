import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { extname, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { isAllowedPreviewFile } from './preview.mjs';

const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.wasm': 'application/wasm',
  '.data': 'application/octet-stream'
};

async function checkRemoteUrl(baseUrl) {
  const expected = readFileSync(new URL('../version.js', import.meta.url), 'utf8').match(/RELEASE\s*=\s*'([^']+)'/)?.[1] || '';
  const target = baseUrl.endsWith('/') ? baseUrl : baseUrl + '/';
  const [home, ver, offline] = await Promise.all([
    fetch(target),
    fetch(target + 'version.js'),
    fetch(target + 'offline.html')
  ]);
  const issues = [];
  if (!home.ok) issues.push(`index HTTP ${home.status}`);
  if (!ver.ok) issues.push(`version.js HTTP ${ver.status}`);
  if (!offline.ok) issues.push(`offline.html HTTP ${offline.status}`);
  const verText = ver.ok ? await ver.text() : '';
  if (expected && !verText.includes(expected)) issues.push(`version mismatch: expected ${expected}`);
  if (issues.length) {
    console.error('FAIL pages-smoke:', issues.join('; '));
    process.exit(1);
  }
  console.log(`PASS pages-smoke: ${target} (${expected || 'ok'}, index/version/offline 200)`);
}

async function runBrowserSmoke() {
  let playwright;
  try {
    playwright = await import('playwright');
  } catch {
    console.error('FAIL smoke: playwright not installed. Run inside GitHub Actions or install playwright.');
    process.exit(1);
  }

  const server = createServer(async (req, res) => {
    const path = new URL(req.url, 'http://localhost').pathname;
    const file = path === '/' ? 'index.html' : path.slice(1);
    if (isAllowedPreviewFile(file)) {
      try {
        const data = await readFile(new URL('../' + file, import.meta.url));
        res.writeHead(200, { 'Content-Type': types[extname(file)] || 'text/plain; charset=utf-8' });
        res.end(data);
        return;
      } catch { /* fallthrough 404 */ }
    }
    res.writeHead(404).end();
  });

  await new Promise(resolveListen => server.listen(0, '127.0.0.1', resolveListen));
  const { port } = server.address();
  const url = `http://127.0.0.1:${port}/`;
  const browser = await playwright.chromium.launch();
  const failures = [];
  const check = (cond, msg) => { if (!cond) failures.push(msg); };

  try {
    // 1. Desktop 1280x800 layout, share button, shortcuts & full gameplay flow
    const dPage = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    dPage.on('console', msg => { if (msg.type() === 'error') failures.push(`[desktop] console.error: ${msg.text()}`); });
    dPage.on('pageerror', err => failures.push(`[desktop] pageerror: ${err.message}`));
    dPage.on('response', res => { if (res.status() >= 400) failures.push(`[desktop] HTTP ${res.status()}: ${res.url()}`); });
    await dPage.goto(url, { waitUntil: 'networkidle' });

    const dLayout = await dPage.evaluate(() => {
      const start = document.getElementById('btnStartGame').getBoundingClientRect();
      const share = document.getElementById('btnShareApp').getBoundingClientRect();
      return {
        overflow: document.documentElement.scrollWidth > window.innerWidth + 1,
        startVisible: start.top >= 0 && start.bottom <= window.innerHeight + 2,
        shareVisible: share.top >= 0 && share.bottom <= window.innerHeight + 2,
        errorHidden: document.getElementById('errorBoundary').hidden
      };
    });
    check(!dLayout.overflow, '[desktop] horizontal overflow detected');
    check(dLayout.startVisible, '[desktop] btnStartGame not visible in initial fold');
    check(dLayout.shareVisible, '[desktop] btnShareApp not visible in initial fold');
    check(dLayout.errorHidden, '[desktop] errorBoundary should stay hidden');

    // Keyboard '?' opens Help and Escape closes it
    await dPage.keyboard.press('?');
    check(await dPage.evaluate(() => document.getElementById('helpDialog').open), '[desktop] ? shortcut did not open Help');
    await dPage.keyboard.press('Escape');
    check(await dPage.evaluate(() => !document.getElementById('helpDialog').open), '[desktop] Escape did not close Help');

    // Persistence check with schemaVersion: 1
    await dPage.click('#btnPPlus');
    await dPage.reload({ waitUntil: 'networkidle' });
    const persisted = await dPage.evaluate(() => ({
      players: document.getElementById('valPlayers').textContent,
      schema: JSON.parse(localStorage.getItem('undercover-pass:setup') || '{}').schemaVersion
    }));
    check(persisted.players === '5' && persisted.schema === 1, '[desktop] setup persistence or schemaVersion failed');

    // Share button fallback copy shows non-shifting toast (~1.8s)
    await dPage.evaluate(() => {
      Object.defineProperty(navigator, 'share', { value: undefined, configurable: true });
    });
    const shareTopBefore = await dPage.evaluate(() => Math.round(document.getElementById('btnStartGame').getBoundingClientRect().top));
    await dPage.click('#btnShareApp');
    await dPage.waitForTimeout(250);
    const toastCheck = await dPage.evaluate(() => ({
      shown: document.getElementById('toast').classList.contains('show'),
      startTop: Math.round(document.getElementById('btnStartGame').getBoundingClientRect().top)
    }));
    check(toastCheck.shown && toastCheck.startTop === shareTopBefore, '[desktop] share button toast missing or shifted layout');

    // Core gameplay loop -> hold-to-peek (250ms anti-brush threshold) -> vote -> reveal -> result poster
    await dPage.click('#btnPMinus'); // back to 4 players
    const packCount = await dPage.evaluate(() => document.getElementById('packGrid').children.length);
    check(packCount === 8, `[desktop] expected 8 pack grid cells (2x4 with custom), got ${packCount}`);
    await dPage.click('#btnStartGame');
    // Quick 40ms tap should not unlock next player
    await dPage.dispatchEvent('#secretCard', 'pointerdown', { pointerType: 'touch', button: 0 });
    await dPage.waitForTimeout(40);
    await dPage.dispatchEvent('#secretCard', 'pointerup');
    check(await dPage.evaluate(() => document.getElementById('btnNextPlayer').disabled), '[desktop] brief brush should not unlock btnNextPlayer');
    for (let i = 0; i < 4; i++) {
      await dPage.dispatchEvent('#secretCard', 'pointerdown', { pointerType: 'touch', button: 0 });
      const peeking = await dPage.evaluate(() => document.getElementById('secretCard').classList.contains('peeking'));
      check(peeking, `[desktop] card did not reveal for player ${i + 1}`);
      await dPage.waitForTimeout(280);
      await dPage.dispatchEvent('#secretCard', 'pointerup');
      await dPage.click('#btnNextPlayer');
    }
    check(await dPage.evaluate(() => !document.getElementById('screen-discuss').hidden), '[desktop] discuss screen not shown');
    for (let r = 0; r < 4; r++) {
      const done = await dPage.evaluate(() => !document.getElementById('screen-result').hidden);
      if (done) break;
      await dPage.click('.vote-card:not(:disabled)');
      await dPage.click('#btnExecute');
      await dPage.click('#btnModalContinue');
    }
    const resultOk = await dPage.evaluate(() => {
      const visible = !document.getElementById('screen-result').hidden;
      const canvas = document.getElementById('posterCanvas');
      return visible && canvas.width === 720 && canvas.height === 1280;
    });
    check(resultOk, '[desktop] result screen or 720x1280 poster missing');
    await dPage.close();

    // 2. Mobile 390x844 layout & touch target check across key locales
    const mPage = await browser.newPage({ viewport: { width: 390, height: 844 } });
    mPage.on('console', msg => { if (msg.type() === 'error') failures.push(`[mobile] console.error: ${msg.text()}`); });
    mPage.on('pageerror', err => failures.push(`[mobile] pageerror: ${err.message}`));
    mPage.on('response', res => { if (res.status() >= 400) failures.push(`[mobile] HTTP ${res.status()}: ${res.url()}`); });
    for (const loc of ['zh-TW', 'en', 'ar']) {
      await mPage.goto(`${url}?lang=${loc}`, { waitUntil: 'networkidle' });
      const mCheck = await mPage.evaluate(() => {
        const overflow = document.documentElement.scrollWidth > window.innerWidth + 1;
        const start = document.getElementById('btnStartGame').getBoundingClientRect();
        return { overflow, startH: start.height };
      });
      check(!mCheck.overflow, `[mobile ${loc}] horizontal overflow detected`);
      check(mCheck.startH >= 44, `[mobile ${loc}] btnStartGame height < 44px`);
    }
    await mPage.close();

    // 3. Offline single-file check via file://
    const offlinePath = pathToFileURL(resolve(process.cwd(), 'offline.html')).href;
    const oPage = await browser.newPage({ viewport: { width: 390, height: 844 } });
    oPage.on('pageerror', err => failures.push(`[offline] pageerror: ${err.message}`));
    await oPage.goto(offlinePath, { waitUntil: 'load' });
    const oOk = await oPage.evaluate(() =>
      !document.getElementById('screen-setup').hidden &&
      document.documentElement.scrollWidth <= window.innerWidth + 1
    );
    check(oOk, '[offline] offline.html failed to render cleanly');
    await oPage.close();
  } finally {
    await browser.close();
    server.close();
  }

  if (failures.length) {
    console.error(`FAIL smoke (${failures.length} issues):\n` + failures.join('\n'));
    process.exit(1);
  }
  console.log('PASS smoke: desktop(1280x800) + mobile(390x844 zh-TW/en/ar) + offline(file://), 0 errors, 0 overflow');
}

const urlFlag = process.argv.indexOf('--url');
if (urlFlag !== -1 && process.argv[urlFlag + 1]) {
  await checkRemoteUrl(process.argv[urlFlag + 1]);
} else {
  await runBrowserSmoke();
}
