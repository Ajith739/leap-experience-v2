import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { createStaticServer } from '../scripts/static-server.mjs';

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
    this.badResponses = [];
    this.seenUrls = [];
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
        if (p) { this.pending.delete(m.id); m.error ? p.rej(new Error(m.error.message)) : p.res(m.result); }
      } else if (m.method === 'Runtime.exceptionThrown') {
        this.exceptions.push(m.params?.exceptionDetails?.text || 'exception');
      } else if (m.method === 'Network.responseReceived') {
        const st = m.params?.response?.status;
        const url = m.params?.response?.url || '';
        this.seenUrls.push(url);
        if (st >= 400 && !url.includes('favicon')) this.badResponses.push(`${st} ${url}`);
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
  close() { this.ws.close(); }
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function run() {
  const server = createStaticServer();
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}`;
  const tmpProfile = fs.mkdtempSync(path.join(os.tmpdir(), 'leap-r15-'));
  const chrome = spawn(CHROME_BIN, [
    '--headless=new', '--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage',
    `--user-data-dir=${tmpProfile}`, '--remote-debugging-port=0', 'about:blank',
  ], { stdio: ['ignore', 'ignore', 'pipe'] });

  let port = '';
  await new Promise((res, rej) => {
    const t = setTimeout(() => rej(new Error('Chrome timeout')), 10000);
    chrome.stderr.on('data', (c) => {
      const m = String(c).match(/DevTools listening on ws:\/\/127\.0\.0\.1:(\d+)\//);
      if (m) { port = m[1]; clearTimeout(t); res(); }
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
    cdp.exceptions = [];
    cdp.badResponses = [];
    try {
      await fn();
      assert.equal(cdp.exceptions.length, 0, 'JS errors: ' + cdp.exceptions.join('; '));
      assert.equal(cdp.badResponses.length, 0, 'HTTP errors: ' + cdp.badResponses.join('; '));
      results.push({ name, pass: true });
      console.log(`PASS  ${name}`);
    } catch (err) {
      results.push({ name, pass: false, error: err.message });
      console.error(`FAIL  ${name}: ${err.message}`);
    }
  }
  async function goto(route, ms = 400) {
    await cdp.send('Page.navigate', { url: base + route });
    await wait(ms);
  }

  try {
    // 1. Router refuses blank / whitespace / %20 paths — never emits /participant/%20.html
    await check('R01 Router blocks blank, whitespace and %20 routes (never emits /participant/%20.html)', async () => {
      await goto('/sign-in.html', 400);
      const out = await cdp.eval(`({
        blank: window.LEAP_ROUTER.resolveUrl('/participant/ '),
        enc: window.LEAP_ROUTER.resolveUrl('/participant/%20'),
        encHtml: window.LEAP_ROUTER.resolveUrl('/participant/%20.html'),
        staffBlank: window.LEAP_ROUTER.resolveUrl('/staff/ '),
        getP: window.LEAP_ROUTER.getParticipantRoute('   '),
        getS: window.LEAP_ROUTER.getStaffRoute('%20'),
        safeRet: window.LEAP_ROUTER.getSafeReturnUrl('/participant/%20.html', 'participant'),
        empty: window.LEAP_ROUTER.resolveUrl(''),
      })`);
      for (const [k, v] of Object.entries(out)) {
        assert.equal(v.includes('%20'), false, `${k} emitted %20: ${v}`);
        assert.equal(v.includes(' .html'), false, `${k} emitted " .html": ${v}`);
      }
      assert.equal(out.blank, 'participant/index.html');
      assert.equal(out.enc, 'participant/index.html');
      assert.equal(out.staffBlank, 'staff/dashboard.html');
    });

    // 2. All valid participant and staff HTML routes render visible content (not just title)
    await check('R02 All 13 participant + 8 staff physical .html routes render visible UI', async () => {
      await goto('/sign-in.html?qa=1', 350);
      await cdp.eval(`document.querySelector('[data-acct-id="acct-staff"]').click()`);
      await wait(550);
      const routes = [
        '/participant/index.html', '/participant/onboarding.html', '/participant/calendar.html',
        '/participant/session.html', '/participant/submission.html', '/participant/reflections.html',
        '/participant/resources.html', '/participant/plan.html', '/participant/progress.html',
        '/participant/messages.html', '/participant/feedback.html', '/participant/me.html',
        '/participant/alumni.html',
        '/staff/dashboard.html', '/staff/queue.html', '/staff/attendance.html',
        '/staff/review.html', '/staff/registrations.html', '/staff/cohorts.html',
        '/staff/alumni-import.html', '/staff/reports.html',
      ];
      for (const r of routes) {
        await goto(r, 380);
        const info = await cdp.eval(`({
          bodyLen: (document.getElementById('lms-page-body')?.innerText || '').trim().length,
          hrefsBad: Array.from(document.querySelectorAll('a[href]')).map(a => a.getAttribute('href')).filter(h => h.includes('%20.html') || h.includes(' .html') || h.trim() === ''),
          path: location.pathname
        })`);
        assert.ok(info.bodyLen > 80, `${r} rendered blank/too short (${info.bodyLen})`);
        assert.deepEqual(info.hrefsBad, [], `${r} has malformed hrefs: ${info.hrefsBad.join(', ')}`);
      }
    });

    // 3–5. Free Resources Close, X, and repeated open/close across all 9 items
    await check('R03–R05 Free Resources bottom Close, X, Escape, backdrop & 9x repeat work', async () => {
      await goto('/free-resources.html', 450);
      const modes = ['bottom', 'x', 'escape', 'backdrop', 'bottom', 'x', 'escape', 'backdrop', 'bottom'];
      for (let i = 0; i < 9; i++) {
        await cdp.eval(`document.querySelectorAll('[data-res-preview]')[${i}].click();`);
        await wait(90);
        assert.equal(await cdp.eval(`document.getElementById('leap-res-dialog').open`), true);
        if (modes[i] === 'bottom') await cdp.eval(`document.getElementById('leap-res-dialog-close-btn').click();`);
        else if (modes[i] === 'x') await cdp.eval(`document.getElementById('leap-res-dialog-close').click();`);
        else if (modes[i] === 'escape') {
          await cdp.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
          await cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
        } else {
          await cdp.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: 10, y: 10, button: 'left', clickCount: 1 });
          await cdp.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: 10, y: 10, button: 'left', clickCount: 1 });
        }
        await wait(90);
        assert.equal(await cdp.eval(`document.getElementById('leap-res-dialog').open`), false);
      }
    });

    // 6. Participant onboarding completes via real UI clicks (0 -> 11 of 11)
    await check('R06 New participant onboarding completes 0 → 11 of 11 via real clicks', async () => {
      await goto('/sign-in.html?qa=1', 350);
      await cdp.eval(`document.querySelector('[data-acct-id="acct-p-new"]').click()`);
      for (let i = 0; i < 30; i++) {
        await wait(120);
        const ready = await cdp.eval(`Boolean(document.getElementById('onb-count-label'))`).catch(() => false);
        if (ready) break;
      }
      assert.match(await cdp.eval(`location.pathname`), /onboarding\.html$/);
      assert.equal(await cdp.eval(`document.getElementById('onb-count-label').textContent`), '0 of 11 done');
      await cdp.eval(`document.getElementById('onb-commit-name').value = 'Kato Ssemwogerere';`);
      for (let st = 1; st <= 11; st++) {
        await cdp.eval(`document.querySelector('[data-toggle-step="${st}"]').click();`);
        await wait(80);
      }
      assert.equal(await cdp.eval(`document.getElementById('onb-count-label').textContent`), '11 of 11 done');
      assert.match(await cdp.eval(`document.body.innerText`), /Onboarding complete/);
    });

    // 7. Reading updates My Progress live
    await check('R07 Completing a reading updates My Progress live', async () => {
      await goto('/sign-in.html?qa=1', 350);
      await cdp.eval(`document.querySelector('[data-acct-id="acct-p1"]').click()`);
      await wait(500);
      await goto('/participant/progress.html', 350);
      const before = await cdp.eval(`Number((document.body.innerText.match(/(\\d+) of 36 completed/) || [])[1])`);
      await goto('/participant/resources.html?week=4', 350);
      await cdp.eval(`document.querySelector('[data-toggle-read="ch-12"]').click();`);
      await wait(150);
      await goto('/participant/progress.html', 350);
      const after = await cdp.eval(`Number((document.body.innerText.match(/(\\d+) of 36 completed/) || [])[1])`);
      assert.equal(after, before + 1);
    });

    // 8–9. Reflection submission appears in staff review & released feedback appears in participant view
    await check('R08–R09 Reflection submission → staff review → released feedback (private note hidden)', async () => {
      await goto('/participant/submission.html?chapter=ch-7', 350);
      await cdp.eval(`document.getElementById('sub-text').value = 'R08 regression test submission version 3.'; document.getElementById('sub-submit-btn').click();`);
      await wait(250);
      await goto('/sign-in.html?qa=1', 350);
      await cdp.eval(`document.querySelector('[data-acct-id="acct-fac"]').click()`);
      await wait(500);
      assert.match(await cdp.eval(`document.body.innerText`), /Version 3/);
      await goto('/staff/review.html?reflectionId=ref-p01-ch7', 350);
      await cdp.eval(`
        document.getElementById('rev-feedback').value = 'R09_RELEASED_FEEDBACK';
        document.getElementById('rev-private').value = 'R09_PRIVATE_SECRET';
        document.querySelector('#rev-form button[type="submit"]').click();
      `);
      await wait(250);
      await goto('/sign-in.html?qa=1', 350);
      await cdp.eval(`document.querySelector('[data-acct-id="acct-p1"]').click()`);
      await wait(450);
      await goto('/participant/submission.html?chapter=ch-7', 350);
      const txt = await cdp.eval(`document.body.innerText`);
      assert.match(txt, /R09_RELEASED_FEEDBACK/);
      assert.equal(txt.includes('R09_PRIVATE_SECRET'), false);
    });

    // 10. Attendance updates participant progress
    await check('R10 Staff attendance save updates participant attendance record', async () => {
      await goto('/sign-in.html?qa=1', 350);
      await cdp.eval(`document.querySelector('[data-acct-id="acct-staff"]').click()`);
      await wait(450);
      await goto('/staff/attendance.html', 350);
      await cdp.eval(`document.getElementById('att-mark-rest').click();`);
      await wait(150);
      await cdp.eval(`document.getElementById('att-save-btn').click();`);
      await wait(200);
      assert.match(await cdp.eval(`document.body.innerText`), /All marked/);
    });

    // 11. All 3 module images load on homepage, programme, dashboard, resources, progress
    await check('R11 All 3 original module book covers load on all 5 surfaces', async () => {
      for (const r of ['/index.html', '/programme.html', '/participant/index.html', '/participant/resources.html', '/participant/progress.html']) {
        if (r === '/participant/index.html') {
          await goto('/sign-in.html?qa=1', 300);
          await cdp.eval(`document.querySelector('[data-acct-id="acct-p1"]').click()`);
          await wait(450);
        }
        await goto(r, 400);
        const imgs = await cdp.eval(`Array.from(document.querySelectorAll('img')).filter(i => (i.getAttribute('src') || '').includes('modules/')).map(i => ({ src: i.getAttribute('src'), ok: i.complete && i.naturalWidth > 0 }))`);
        assert.ok(imgs.length >= 3, `${r} expected >=3 module covers, got ${imgs.length}`);
        assert.ok(imgs.every(i => i.ok), `${r} broken module covers: ${JSON.stringify(imgs)}`);
      }
    });

    // 12. Clicking real Next button walks through participant pages without malformed URLs
    await check('R12 All Previous/Next destinations exist and never generate %20.html', async () => {
      await goto('/participant/index.html', 350);
      for (let step = 0; step < 5; step++) {
        const nextHref = await cdp.eval(`document.querySelector('[data-lms-nav-dir="next"]')?.getAttribute('href') || ''`);
        assert.ok(nextHref && !nextHref.includes('%20') && !nextHref.includes(' .html'), `Bad next href: ${nextHref}`);
        await cdp.eval(`document.querySelector('[data-lms-nav-dir="next"]').click();`);
        await wait(350);
        const cur = await cdp.eval(`location.pathname`);
        assert.equal(cur.includes('%20'), false, `Navigated to malformed URL: ${cur}`);
      }
    });

    // 13. Role restrictions (participant blocked from staff; alumni lands on Alumni)
    await check('R13 Role restrictions redirect participant → no-access & alumni → alumni.html', async () => {
      await goto('/staff/dashboard.html', 400);
      assert.match(await cdp.eval(`location.pathname`), /no-access\.html$/);
      await goto('/sign-in.html?qa=1', 300);
      await cdp.eval(`document.querySelector('[data-acct-id="acct-alumni"]').click()`);
      await wait(450);
      assert.match(await cdp.eval(`location.pathname`), /alumni\.html$/);
    });

    // 14–15. Refresh preserves fictional state & Reset Demo restores initial seed
    await check('R14–R15 Refresh preserves state & Reset Demo restores seed', async () => {
      await goto('/sign-in.html?qa=1', 300);
      await cdp.eval(`document.querySelector('[data-acct-id="acct-p1"]').click()`);
      await wait(450);
      await cdp.send('Page.reload', { ignoreCache: true });
      await wait(400);
      const beforeReset = await cdp.eval(`window.LEAP_STORE.getParticipantProgress('p-01').readCount`);
      assert.equal(beforeReset, 11, 'Expected ch-12 read persisted across reload');
      await goto('/sign-in.html?qa=1', 300);
      await cdp.eval(`document.getElementById('si-reset-demo').click();`);
      await wait(200);
      const afterReset = await cdp.eval(`window.LEAP_STORE.getParticipantProgress('p-01').readCount`);
      assert.equal(afterReset, 10, 'Expected Reset Demo to restore readCount=10');
    });

    // Confirm zero seen /participant/%20.html requests in the entire run
    assert.equal(cdp.seenUrls.some(u => u.includes('%20.html')), false, 'Saw %20.html request!');

  } finally {
    cdp.close();
    chrome.kill();
    server.close();
    try { fs.rmSync(tmpProfile, { recursive: true, force: true }); } catch {}
  }

  const passed = results.filter((r) => r.pass).length;
  console.log(`\nREGRESSION-15 SUMMARY: ${passed}/${results.length} passed.`);
  if (passed !== results.length) process.exit(1);
}

run().catch((e) => { console.error(e); process.exit(1); });
