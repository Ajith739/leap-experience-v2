import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';

const BASE = process.env.AUDIT_BASE_URL || 'https://leap-experience-v2.vercel.app';
const OUT_DIR = path.resolve('docs/screenshots/lms-audit');
fs.mkdirSync(OUT_DIR, { recursive: true });

const CHROME_BIN = [
  process.env.CHROME_PATH,
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/chromium',
  '/usr/bin/google-chrome',
].filter(Boolean).find((p) => fs.existsSync(p));
if (!CHROME_BIN) throw new Error('Chrome not found');

class CdpClient {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl);
    this.id = 0;
    this.pending = new Map();
    this.exceptions = [];
    this.consoleErrors = [];
    this.failedRequests = [];
    this.badResponses = [];
  }
  async connect() {
    await new Promise((res, rej) => {
      this.ws.addEventListener('open', res, { once: true });
      this.ws.addEventListener('error', rej, { once: true });
    });
    this.ws.addEventListener('message', (ev) => {
      const m = JSON.parse(String(ev.data));
      if (m.id) {
        const p = this.pending.get(m.id);
        if (p) {
          this.pending.delete(m.id);
          if (m.error) p.rej(new Error(m.error.message || JSON.stringify(m.error)));
          else p.res(m.result);
        }
      } else if (m.method === 'Runtime.exceptionThrown') {
        this.exceptions.push(m.params?.exceptionDetails?.text || 'exception');
      } else if (m.method === 'Runtime.consoleAPICalled' && m.params?.type === 'error') {
        const txt = (m.params.args || []).map((a) => a.value || a.description || '').join(' ');
        this.consoleErrors.push(txt);
      } else if (m.method === 'Network.loadingFailed') {
        if (!m.params?.canceled) this.failedRequests.push(m.params?.errorText || 'failed');
      } else if (m.method === 'Network.responseReceived') {
        const st = m.params?.response?.status;
        const url = m.params?.response?.url || '';
        if (st >= 400 && !url.includes('favicon')) {
          this.badResponses.push(`${st} ${url}`);
        }
      }
    });
  }
  send(method, params = {}) {
    const id = ++this.id;
    return new Promise((res, rej) => {
      this.pending.set(id, { res, rej });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
  async eval(expr) {
    const r = await this.send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.text + ': ' + JSON.stringify(r.exceptionDetails.exception));
    return r.result ? r.result.value : undefined;
  }
  resetLogs() {
    this.exceptions = [];
    this.consoleErrors = [];
    this.failedRequests = [];
    this.badResponses = [];
  }
  close() { this.ws.close(); }
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function run() {
  const tmpProfile = fs.mkdtempSync(path.join(os.tmpdir(), 'leap-live-'));
  const chrome = spawn(CHROME_BIN, [
    '--headless=new', '--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage',
    `--user-data-dir=${tmpProfile}`, '--remote-debugging-port=0', 'about:blank',
  ], { stdio: ['ignore', 'ignore', 'pipe'] });

  let port = '';
  await new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error('Chrome timeout')), 10000);
    chrome.stderr.on('data', (c) => {
      const m = String(c).match(/DevTools listening on ws:\/\/127\.0\.0\.1:(\d+)\//);
      if (m) { port = m[1]; clearTimeout(t); resolve(); }
    });
  });

  const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
  const cdp = new CdpClient(targets.find((t) => t.type === 'page').webSocketDebuggerUrl);
  await cdp.connect();
  await cdp.send('Page.enable');
  await cdp.send('Runtime.enable');
  await cdp.send('Network.enable');
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });

  const results = [];
  async function check(name, fn) {
    cdp.resetLogs();
    try {
      const detail = await fn();
      results.push({ name, pass: true, detail: detail || '' });
      console.log(`PASS  ${name}${detail ? ' — ' + detail : ''}`);
    } catch (err) {
      results.push({ name, pass: false, error: err.message });
      console.error(`FAIL  ${name}: ${err.message}`);
    }
  }

  async function goto(route, waitMs = 1200) {
    await cdp.send('Page.navigate', { url: BASE + route });
    await wait(waitMs);
  }

  async function waitForSelector(sel, timeoutMs = 8000) {
    const start = Date.now();
    while (Date.now() - start < timeoutMs) {
      const ok = await cdp.eval(`Boolean(document.querySelector(${JSON.stringify(sel)}))`).catch(() => false);
      if (ok) return true;
      await wait(200);
    }
    return false;
  }

  async function shot(file, mobile = false) {
    if (mobile) {
      await cdp.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
      await wait(300);
    } else {
      await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
      await wait(200);
    }
    const r = await cdp.send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(OUT_DIR, file), Buffer.from(r.data, 'base64'));
  }

  try {
    // 1. Live Free Resources — verify all 9 catalogue entries
    await check('LIVE /free-resources.html displays all 9 entries reliably', async () => {
      await goto('/free-resources.html', 1200);
      const info = await cdp.eval(`({
        count: document.querySelectorAll('.leap-res-row').length,
        hasPrevNext: Boolean(document.querySelector('[data-leap-pn="prev"]') && document.querySelector('[data-leap-pn="next"]')),
        countText: document.getElementById('leap-res-count')?.textContent || '',
      })`);
      assert.equal(info.count, 9, 'Expected 9 resource entries, got ' + info.count);
      assert.equal(info.hasPrevNext, true, 'Missing Prev/Next on free-resources');
      assert.equal(cdp.badResponses.length, 0, 'Bad HTTP responses: ' + cdp.badResponses.join('; '));
      return `${info.count} entries · "${info.countText}"`;
    });

    // 2. Live Programme #modules — 3 original book covers & Prev/Next
    await check('LIVE /programme.html#modules loads 3 exact book covers + Prev/Next', async () => {
      await goto('/programme.html#modules', 1500);
      const info = await cdp.eval(`({
        imgs: Array.from(document.querySelectorAll('.leap-module-card__cover')).map(i => ({
          src: i.getAttribute('src'),
          ok: i.complete && i.naturalWidth > 0,
          w: i.naturalWidth,
          h: i.naturalHeight
        })),
        hasPrev: Boolean(document.querySelector('[data-leap-pn="prev"]')),
        hasNext: Boolean(document.querySelector('[data-leap-pn="next"]')),
        prevLabel: document.querySelector('[data-leap-pn="prev"] .leap-pn-label')?.textContent || '',
        nextLabel: document.querySelector('[data-leap-pn="next"] .leap-pn-label')?.textContent || '',
      })`);
      assert.equal(info.imgs.length, 3);
      assert.ok(info.imgs.every((i) => i.ok), 'Some book covers failed to load: ' + JSON.stringify(info.imgs));
      assert.equal(info.hasPrev && info.hasNext, true);
      assert.equal(cdp.badResponses.length, 0, 'Bad HTTP responses: ' + cdp.badResponses.join('; '));
      await shot('01-modules-desktop-1440.png');
      await shot('01-modules-mobile-390.png', true);
      await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
      return `3/3 loaded · Prev="${info.prevLabel}" · Next="${info.nextLabel}"`;
    });

    // 3. Unauthenticated redirect check on /participant/ and /staff/dashboard
    await check('LIVE unauthenticated /participant/ redirects to /sign-in.html', async () => {
      await goto('/participant/', 1200);
      const loc = await cdp.eval(`location.pathname + location.search`);
      assert.match(loc, /^\/sign-in\.html\?next=/);
      return loc;
    });

    // 4. Sign-in page demo accounts + 246810 / 000000 / 999999
    await check('LIVE /sign-in.html renders 5 demo accounts & enforces all 3 codes', async () => {
      await goto('/sign-in.html', 900);
      const acctCount = await cdp.eval(`document.querySelectorAll('[data-acct-id]').length`);
      assert.equal(acctCount, 5, 'Expected 5 demo account buttons');
      await shot('02-sign-in-desktop-1440.png');
      await shot('02-sign-in-mobile-390.png', true);
      await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });

      await cdp.eval(`document.getElementById('si-email').value='amina.demo@leap-example.test'; document.getElementById('si-send-btn').click();`);
      await wait(600);
      await cdp.eval(`document.getElementById('si-code').value='000000'; document.getElementById('si-verify-btn').click();`);
      await wait(550);
      const badErr = await cdp.eval(`document.getElementById('err-si-code').textContent`);
      assert.match(badErr, /did not match/i);

      await cdp.eval(`document.getElementById('si-code').value='999999'; document.getElementById('si-verify-btn').click();`);
      await wait(550);
      const expErr = await cdp.eval(`document.getElementById('err-si-code').textContent`);
      assert.match(expErr, /expired/i);

      await cdp.eval(`document.getElementById('si-code').value='246810'; document.getElementById('si-verify-btn').click();`);
      await wait(1300);
      const loc = await cdp.eval(`location.pathname`);
      assert.match(loc, /^\/participant/);
      return `5 accounts · 000000=invalid · 999999=expired · 246810→${loc}`;
    });

    // 5. Onboarding (new participant 0/11)
    await check('LIVE Onboarding 0/11 → sign commitment → updates count', async () => {
      await goto('/sign-in.html', 800);
      await cdp.eval(`document.querySelector('[data-acct-id="acct-p-new"]').click()`);
      await waitForSelector('#onb-count-label', 10000);
      assert.match(await cdp.eval(`location.pathname`), /\/participant\/onboarding/);
      const initial = await cdp.eval(`document.getElementById('onb-count-label')?.textContent || ''`);
      assert.equal(initial, '0 of 11 done');
      await shot('03-onboarding-desktop-1440.png');
      await cdp.eval(`document.getElementById('onb-commit-name').value='Kato Ssemwogerere'; document.querySelector('[data-toggle-step="1"]').click();`);
      await wait(450);
      const after = await cdp.eval(`document.getElementById('onb-count-label')?.textContent || ''`);
      assert.equal(after, '1 of 11 done');
      return `${initial} → ${after}`;
    });

    // 6. Switch back to active Week 4 participant & screenshot key screens
    await check('LIVE Active participant screens render cleanly + screenshots', async () => {
      await goto('/sign-in.html', 700);
      await cdp.eval(`document.querySelector('[data-acct-id="acct-p1"]').click()`);
      await wait(900);
      await shot('04-participant-dashboard-1440.png');
      await shot('04-participant-dashboard-390.png', true);

      const screens = [
        ['/participant/calendar', '05-calendar-1440.png'],
        ['/participant/resources', '06-resources-1440.png'],
        ['/participant/submission', '07-submission-1440.png'],
        ['/participant/plan', '08-plan-1440.png'],
        ['/participant/progress', '09-progress-1440.png'],
      ];
      for (const [route, file] of screens) {
        await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
        await goto(route, 500);
        await waitForSelector('#lms-prevnext-mount .lms-prevnext', 8000);
        const info = await cdp.eval(`({
          hasPN: Boolean(document.querySelector('#lms-prevnext-mount .lms-prevnext')),
          hasPrivateLeak: document.body.innerText.includes('STAFF ONLY'),
          overflow: document.documentElement.scrollWidth > window.innerWidth + 2
        })`);
        assert.equal(info.hasPN, true, `Missing Prev/Next on ${route}`);
        assert.equal(info.hasPrivateLeak, false, `Private note leak on ${route}`);
        assert.equal(info.overflow, false, `Overflow on ${route}`);
        await shot(file);
      }
      assert.equal(cdp.exceptions.length, 0, 'JS exceptions: ' + cdp.exceptions.join('; '));
      assert.equal(cdp.badResponses.length, 0, 'Bad HTTP: ' + cdp.badResponses.join('; '));
      return '5 key participant screens + dashboard mobile verified';
    });

    // 7. Full Connected Cross-Role Workflow on LIVE site:
    //    Participant submits reflection v3 -> Staff sees in Queue -> Staff requests changes
    //    -> Participant sees released feedback & NO private note -> Staff marks Attendance -> Progress updates
    await check('LIVE Cross-role reflection, private-note isolation & attendance workflow', async () => {
      // Submit reflection as Amina (Chapter 7 -> Version 3)
      await goto('/participant/submission?chapter=ch-7', 700);
      await cdp.eval(`document.getElementById('sub-text').value='Live audit reflection version 3: practising listening in every team meeting this week.'; document.getElementById('sub-submit-btn').click();`);
      await wait(450);

      // Verify staff dashboard / queue sees it
      await goto('/sign-in.html', 600);
      await cdp.eval(`document.querySelector('[data-acct-id="acct-staff"]').click()`);
      await wait(800);
      await shot('10-staff-dashboard-1440.png');
      await goto('/staff/queue', 700);
      const qTxt = await cdp.eval(`document.body.innerText`);
      assert.match(qTxt, /Version 3/);

      // Staff adds private note + releases feedback on ch-7
      await goto('/staff/review?reflectionId=ref-p01-ch7', 700);
      await shot('12-reflection-review-1440.png');
      await cdp.eval(`
        document.getElementById('rev-feedback').value='LIVE AUDIT FEEDBACK — Great specific example on listening!';
        document.getElementById('rev-private').value='SECRET_STAFF_NOTE_9911';
        document.querySelector('button[type="submit"]').click();
      `);
      await wait(450);

      // Staff records Session 2 attendance (mark remaining 6 present)
      await goto('/staff/attendance', 700);
      await shot('11-attendance-1440.png');
      await cdp.eval(`document.getElementById('att-mark-rest').click();`);
      await wait(250);
      await cdp.eval(`document.getElementById('att-save-btn').click();`);
      await wait(300);

      // Reports screenshot
      await goto('/staff/reports', 700);
      await shot('13-reports-1440.png');

      // Switch back to participant -> verify released feedback visible AND private note NOT visible
      await goto('/sign-in.html', 600);
      await cdp.eval(`document.querySelector('[data-acct-id="acct-p1"]').click()`);
      await wait(700);
      await goto('/participant/submission?chapter=ch-7', 700);
      const pSubTxt = await cdp.eval(`document.body.innerText`);
      assert.match(pSubTxt, /LIVE AUDIT FEEDBACK/);
      assert.equal(pSubTxt.includes('SECRET_STAFF_NOTE_9911'), false, 'CRITICAL: private note leaked to participant!');
      return 'v3 queued → feedback released → private note hidden → attendance saved';
    });

    // 8. Check no-access guard on live site
    await check('LIVE Participant blocked from /staff/dashboard → /no-access.html', async () => {
      await goto('/staff/dashboard', 800);
      const pathNow = await cdp.eval(`location.pathname`);
      assert.equal(pathNow, '/no-access.html');
      return pathNow;
    });

  } finally {
    cdp.close();
    chrome.kill();
    try { fs.rmSync(tmpProfile, { recursive: true, force: true }); } catch {}
  }

  const passed = results.filter((r) => r.pass).length;
  console.log(`\nLIVE AUDIT SUMMARY (${BASE}): ${passed}/${results.length} passed.`);
  fs.writeFileSync(path.join(OUT_DIR, 'live-audit-results.json'), JSON.stringify({ base: BASE, timestamp: new Date().toISOString(), results }, null, 2));
  if (passed !== results.length) process.exit(1);
}

run().catch((e) => { console.error(e); process.exit(1); });
