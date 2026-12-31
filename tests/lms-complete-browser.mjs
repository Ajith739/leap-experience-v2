import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { createStaticServer } from '../scripts/static-server.mjs';

const CHROME_CANDIDATES = [
  process.env.CHROME_PATH,
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/chromium',
  '/usr/bin/google-chrome',
].filter(Boolean);

const CHROME_BIN = CHROME_CANDIDATES.find((p) => fs.existsSync(p));
if (!CHROME_BIN) {
  throw new Error('No Chrome executable found.');
}

const SCREENSHOT_DIR = path.resolve('docs/screenshots/lms-v2');
fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });

class CdpClient {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl);
    this.id = 0;
    this.pending = new Map();
    this.events = [];
  }
  async connect() {
    await new Promise((resolve, reject) => {
      this.ws.addEventListener('open', resolve, { once: true });
      this.ws.addEventListener('error', reject, { once: true });
    });
    this.ws.addEventListener('message', (ev) => {
      const msg = JSON.parse(String(ev.data));
      if (msg.id) {
        const entry = this.pending.get(msg.id);
        if (entry) {
          this.pending.delete(msg.id);
          if (msg.error) entry.reject(new Error(msg.error.message || JSON.stringify(msg.error)));
          else entry.resolve(msg.result);
        }
      } else {
        this.events.push(msg);
      }
    });
  }
  send(method, params = {}) {
    const id = ++this.id;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
  async eval(expr) {
    const r = await this.send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) {
      throw new Error(r.exceptionDetails.text + ': ' + JSON.stringify(r.exceptionDetails.exception));
    }
    return r.result ? r.result.value : undefined;
  }
  close() {
    this.ws.close();
  }
}

async function wait(ms) { return new Promise((r) => setTimeout(r, ms)); }

async function run() {
  process.env.LEAP_TEST_STORE = 'memory';
  process.env.ENABLE_DEMO_MODE = 'true';
  const server = createStaticServer();
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}`;

  const tmpProfile = fs.mkdtempSync(path.join(os.tmpdir(), 'leap-chrome-'));
  const chrome = spawn(CHROME_BIN, [
    '--headless=new',
    '--disable-gpu',
    '--no-sandbox',
    '--disable-dev-shm-usage',
    `--user-data-dir=${tmpProfile}`,
    '--remote-debugging-port=0',
    'about:blank',
  ], { stdio: ['ignore', 'ignore', 'pipe'] });

  let debugPort = '';
  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Chrome debug port timeout')), 10000);
    chrome.stderr.on('data', (chunk) => {
      const m = String(chunk).match(/DevTools listening on ws:\/\/127\.0\.0\.1:(\d+)\//);
      if (m) {
        debugPort = m[1];
        clearTimeout(timer);
        resolve();
      }
    });
  });

  const targets = await (await fetch(`http://127.0.0.1:${debugPort}/json/list`)).json();
  const pageTarget = targets.find((t) => t.type === 'page');
  const cdp = new CdpClient(pageTarget.webSocketDebuggerUrl);
  await cdp.connect();
  await cdp.send('Page.enable');
  await cdp.send('Runtime.enable');
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });

  const results = [];
  async function check(name, fn) {
    try {
      await fn();
      results.push({ name, pass: true });
      console.log(`PASS  ${name}`);
    } catch (err) {
      results.push({ name, pass: false, error: err.message });
      console.error(`FAIL  ${name}: ${err.message}`);
    }
  }

  async function goto(url, waitMs = 450) {
    cdp.events = [];
    await cdp.send('Page.navigate', { url });
    await wait(waitMs);
  }

  async function saveShot(name) {
    const res = await cdp.send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(SCREENSHOT_DIR, name), Buffer.from(res.data, 'base64'));
  }

  function pageErrors() {
    return cdp.events
      .filter((e) => e.method === 'Runtime.exceptionThrown')
      .map((e) => e.params?.exceptionDetails?.text || 'exception');
  }

  try {
    // 1. Visitor pages — modules + book covers + Prev/Next
    await check('Public homepage shows 3 loaded book covers and Next button', async () => {
      await goto(`${base}/index.html`, 700);
      assert.equal(pageErrors().length, 0, 'JS errors: ' + pageErrors().join('; '));
      const info = await cdp.eval(`(() => {
        const imgs = Array.from(document.querySelectorAll('.leap-module-card__cover'));
        const pn = document.querySelector('#leap-public-prevnext [data-leap-pn="next"]');
        return {
          count: imgs.length,
          allLoaded: imgs.every(i => i.complete && i.naturalWidth > 0),
          nextHref: pn ? pn.getAttribute('href') : ''
        };
      })()`);
      assert.equal(info.count, 3);
      assert.equal(info.allLoaded, true);
      assert.equal(info.nextHref, 'about-us.html');
    });

    await check('Programme page #modules displays all 3 original book covers & Prev/Next', async () => {
      await goto(`${base}/programme.html#modules`, 600);
      assert.equal(pageErrors().length, 0, 'JS errors: ' + pageErrors().join('; '));
      const info = await cdp.eval(`(() => {
        const imgs = Array.from(document.querySelectorAll('.leap-module-card__cover'));
        return {
          count: imgs.length,
          loaded: imgs.every(i => i.complete && i.naturalWidth > 0),
          titles: Array.from(document.querySelectorAll('.leap-module-card__title')).map(el => el.textContent.trim()),
          hasPrev: Boolean(document.querySelector('[data-leap-pn="prev"]')),
          hasNext: Boolean(document.querySelector('[data-leap-pn="next"]')),
        };
      })()`);
      assert.equal(info.count, 3);
      assert.equal(info.loaded, true);
      assert.deepEqual(info.titles, [
        'Leading from the Heart',
        'Leading with Your Head',
        'Leading with Your Hands',
      ]);
      assert.equal(info.hasPrev, true);
      assert.equal(info.hasNext, true);
      await saveShot('programme-modules-1440.png');
    });

    // 2. Sign-in 6-box code states + clean client UI checks
    await check('Sign-in hides demo cards/codes, rejects unknown email, validates 6-box OTP', async () => {
      await goto(`${base}/sign-in.html`, 450);
      await saveShot('sign-in-1440.png');
      const leakCheck = await cdp.eval(`({
        cards: document.querySelectorAll('[data-acct-id]').length,
        hasCodeInText: document.body.innerText.includes('246810'),
      })`);
      assert.equal(leakCheck.cards, 0, 'Demo account cards must be hidden on normal sign-in');
      assert.equal(leakCheck.hasCodeInText, false, 'Demo code 246810 must not be visible on normal sign-in');
      // Unknown email rejected
      await cdp.eval(`document.getElementById('si-email').value='stranger@unknown.test'; document.getElementById('si-send-btn').click();`);
      await wait(250);
      assert.match(await cdp.eval(`document.getElementById('err-si-email').textContent`), /No demonstration account/i);
      // Known demo email proceeds to 6-box OTP
      await cdp.eval(`document.getElementById('si-email').value='amina.demo@leap-example.test'; document.getElementById('si-send-btn').click();`);
      await wait(500);
      const fillOtp = (code) => `(() => {
        const boxes = Array.from(document.querySelectorAll('#si-otp-boxes .si-otp-box'));
        ${JSON.stringify('')};
        '${code}'.split('').forEach((d, i) => { boxes[i].value = d; boxes[i].dispatchEvent(new Event('input', { bubbles: true })); });
        document.getElementById('si-verify-btn').click();
      })()`;
      // Invalid
      await cdp.eval(fillOtp('000000'));
      await wait(500);
      const err1 = await cdp.eval(`document.getElementById('err-si-code').textContent`);
      assert.match(err1, /did not match/i);
      // Expired
      await cdp.eval(fillOtp('999999'));
      await wait(500);
      const err2 = await cdp.eval(`document.getElementById('err-si-code').textContent`);
      assert.match(err2, /expired/i);
      // Valid
      await cdp.eval(fillOtp('246810'));
      await wait(1100);
      const loc = await cdp.eval(`window.location.pathname`);
      assert.match(loc, /^\/participant/);
    });

    // 3. All 12 Participant screens + Onboarding
    const participantRoutes = [
      ['/participant/', 'This Week', 'participant-this-week-1440.png'],
      ['/participant/onboarding', 'Onboarding', null],
      ['/participant/calendar', 'Calendar', null],
      ['/participant/session', 'Session Details', null],
      ['/participant/resources', 'Learning Resources', 'participant-resources-1440.png'],
      ['/participant/reflections', 'Cohort Reflections', null],
      ['/participant/submission', 'My Reflection', null],
      ['/participant/plan', 'My Plan', 'participant-plan-1440.png'],
      ['/participant/progress', 'My Progress', 'participant-progress-1440.png'],
      ['/participant/messages', 'Messages', null],
      ['/participant/feedback', 'Midpoint Feedback', null],
      ['/participant/me', 'My Account', null],
      ['/participant/alumni', 'Alumni', null],
    ];

    for (const [route, expectedTitle, shot] of participantRoutes) {
      await check(`Participant route loads cleanly: ${route}`, async () => {
        await goto(`${base}${route}`, 500);
        assert.equal(pageErrors().length, 0, 'JS errors: ' + pageErrors().join('; '));
        const info = await cdp.eval(`({
          title: document.querySelector('.lms-page-title')?.textContent || '',
          bodyLen: (document.getElementById('lms-page-body')?.innerText || '').length,
          hasPrivateLeak: document.body.innerText.includes('STAFF ONLY'),
          overflow: document.documentElement.scrollWidth > window.innerWidth + 2,
          brokenImgs: Array.from(document.querySelectorAll('img')).filter(i => !i.complete || i.naturalWidth === 0).map(i => i.src)
        })`);
        assert.ok(info.title.includes(expectedTitle), `Expected title containing "${expectedTitle}", got "${info.title}"`);
        assert.ok(info.bodyLen > 100, `Body content too short (${info.bodyLen})`);
        assert.equal(info.hasPrivateLeak, false, 'Private staff note leaked to participant!');
        assert.equal(info.overflow, false, 'Horizontal overflow at 1440px');
        assert.deepEqual(info.brokenImgs, [], 'Broken images: ' + info.brokenImgs.join(', '));
        if (shot) await saveShot(shot);
      });
    }

    // 4. Role restriction: participant opening /staff/dashboard
    await check('Participant cannot access /staff/dashboard (redirected to no-access)', async () => {
      await goto(`${base}/staff/dashboard`, 500);
      const info = await cdp.eval(`({ path: location.pathname, text: document.body.innerText })`);
      assert.equal(info.path, '/no-access.html');
      assert.match(info.text, /This page is for staff/i);
    });

    // 5. Cross-page workflow: Participant marks chapter read -> My Progress increments
    await check('Marking Chapter 11 as read increments My Progress count live', async () => {
      await goto(`${base}/participant/progress`, 400);
      const before = await cdp.eval(`Number((document.body.innerText.match(/(\\d+) of 36 completed/) || [])[1])`);
      await goto(`${base}/participant/resources?week=4`, 400);
      await cdp.eval(`document.querySelector('[data-toggle-read="ch-11"]').click()`);
      await wait(250);
      await goto(`${base}/participant/progress`, 400);
      const after = await cdp.eval(`Number((document.body.innerText.match(/(\\d+) of 36 completed/) || [])[1])`);
      assert.equal(after, before + 1);
    });

    // 6. Switch to Staff account (via ?qa=1) & test all 8 staff screens
    await check('Staff sign-in & all 8 staff screens load cleanly', async () => {
      await goto(`${base}/sign-in.html?qa=1`, 400);
      await cdp.eval(`document.querySelector('[data-acct-id="acct-staff"]').click()`);
      await wait(600);
      assert.match(await cdp.eval(`location.pathname`), /\/staff\/dashboard/);

      const staffRoutes = [
        ['/staff/dashboard', 'Cohort Dashboard', 'staff-dashboard-1440.png'],
        ['/staff/queue', 'Work Queue', null],
        ['/staff/attendance', 'Attendance Register', null],
        ['/staff/review', 'Reflection Review', null],
        ['/staff/registrations', 'Registrations', null],
        ['/staff/cohorts', 'Cohorts', null],
        ['/staff/alumni-import', 'Alumni Import', null],
        ['/staff/reports', 'Reports & Exports', null],
      ];
      for (const [r, t, shot] of staffRoutes) {
        await goto(`${base}${r}`, 450);
        assert.equal(pageErrors().length, 0, `${r} errors: ${pageErrors().join('; ')}`);
        const title = await cdp.eval(`document.querySelector('.lms-page-title')?.textContent || ''`);
        assert.ok(title.includes(t), `${r} expected "${t}", got "${title}"`);
        const ov = await cdp.eval(`document.documentElement.scrollWidth > window.innerWidth + 2`);
        assert.equal(ov, false, `${r} overflow at 1440px`);
        if (shot) await saveShot(shot);
      }
    });

    // 7. Staff workflow: Mark remaining 6 present & save -> Verify on Dashboard
    await check('Staff Attendance "Mark the other 6 present" + Save updates cohort', async () => {
      await goto(`${base}/staff/attendance`, 400);
      await cdp.eval(`document.getElementById('att-mark-rest').click()`);
      await wait(200);
      await cdp.eval(`document.getElementById('att-save-btn').click()`);
      await wait(250);
      const text = await cdp.eval(`document.body.innerText`);
      assert.match(text, /All marked/);
    });

    // 8. Responsive overflow sweep on key participant dashboard at 375, 390, 768, 1024, 1440, 1920
    await check('Responsive overflow check (375, 390, 768, 1024, 1440, 1920)', async () => {
      await goto(`${base}/participant/`, 400);
      for (const w of [375, 390, 768, 1024, 1440, 1920]) {
        await cdp.send('Emulation.setDeviceMetricsOverride', { width: w, height: 844, deviceScaleFactor: 1, mobile: w < 768 });
        await wait(200);
        const ov = await cdp.eval(`document.documentElement.scrollWidth > window.innerWidth + 2`);
        assert.equal(ov, false, `Horizontal overflow detected at ${w}px on /participant/`);
        if (w === 390) await saveShot('participant-this-week-390.png');
      }
    });

    // 9. Exception pages
    for (const p of ['/session-ended.html', '/loading.html', '/offline.html', '/no-access.html']) {
      await check(`Exception page loads cleanly: ${p}`, async () => {
        await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
        await goto(`${base}${p}`, 300);
        assert.equal(pageErrors().length, 0);
      });
    }

  } finally {
    cdp.close();
    chrome.kill();
    server.close();
    try { fs.rmSync(tmpProfile, { recursive: true, force: true }); } catch {}
  }

  const passed = results.filter((r) => r.pass).length;
  console.log(`\nLMS Browser Suite Summary: ${passed}/${results.length} passed.`);
  if (passed !== results.length) process.exit(1);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
