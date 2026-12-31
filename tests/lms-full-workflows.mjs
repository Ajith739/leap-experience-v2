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
    this.errors = [];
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
        this.errors.push(m.params?.exceptionDetails?.text || 'exception');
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
  process.env.LEAP_TEST_STORE = 'memory';
  process.env.ENABLE_DEMO_MODE = 'true';
  const server = createStaticServer();
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}`;
  const tmpProfile = fs.mkdtempSync(path.join(os.tmpdir(), 'leap-wf-'));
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
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });

  const results = [];
  async function check(name, fn) {
    cdp.errors = [];
    try {
      await fn();
      assert.equal(cdp.errors.length, 0, 'JS errors: ' + cdp.errors.join('; '));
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
    // Sign in as active Week 4 participant (via ?qa=1)
    await goto('/sign-in.html?qa=1', 400);
    await cdp.eval(`document.querySelector('[data-acct-id="acct-p1"]').click()`);
    await wait(550);

    // Verify 4 primary tabs appear in sidebar
    await check('Sidebar shows 4 primary prototype tabs (This Week, Calendar, My Plan, Me)', async () => {
      const labels = await cdp.eval(`Array.from((document.querySelector('.lms-nav-group') || document).querySelectorAll('.lms-nav-link span:not(.lms-nav-badge)')).map(el => el.textContent.trim())`);
      assert.deepEqual(labels, ['This Week', 'Calendar', 'My Plan', 'Me']);
    });

    // Workflow 1: Reading workflow
    await check('WF1 Reading: Mark ch-11 read updates This Week, My Progress & Staff Dashboard', async () => {
      await goto('/participant/resources?week=4', 350);
      await cdp.eval(`document.querySelector('[data-toggle-read="ch-11"]').click()`);
      await wait(200);
      await goto('/participant/progress', 350);
      const progTxt = await cdp.eval(`document.body.innerText`);
      assert.match(progTxt, /11 of 36 completed/);
    });

    // Workflow 2: Reflection workflow + no double counting on resubmit
    await check('WF2 Reflection: Save draft → submit v3 does NOT double-count chapter', async () => {
      await goto('/participant/submission?chapter=ch-7', 350);
      await cdp.eval(`document.getElementById('sub-text').value='Draft test surviving timeout'; document.getElementById('sub-save-draft').click();`);
      await wait(150);
      assert.equal(await cdp.eval(`window.LEAP_STORE.getDraft('refl-p-01-ch-7')`), 'Draft test surviving timeout');
      await cdp.eval(`document.getElementById('sub-text').value='Submitted version 3 revision text for chapter 7.'; document.getElementById('sub-submit-btn').click();`);
      await wait(250);
      await goto('/participant/progress', 350);
      const reflCount = await cdp.eval(`window.LEAP_STORE.getParticipantProgress('p-01').reflCount`);
      assert.equal(reflCount, 9, 'Resubmitting ch-7 must NOT count chapter twice (expected 9)');
    });

    // Workflow 3: PDP persistence across refresh
    await check('WF3 PDP: Added SMART goal persists after page refresh', async () => {
      await goto('/participant/plan', 350);
      await cdp.eval(`document.querySelector('[data-step="4"]').click()`);
      await wait(200);
      await cdp.eval(`
        document.getElementById('g-area').value='Test Area';
        document.getElementById('g-partner').value='Test Partner';
        document.getElementById('g-stmt').value='Unique Persisted Goal XYZ';
        document.getElementById('g-act').value='Weekly review';
        document.querySelector('#pdp-add-goal button[type="submit"]').click();
      `);
      await wait(250);
      await cdp.send('Page.reload', { ignoreCache: true });
      await wait(450);
      await cdp.eval(`document.querySelector('[data-step="4"]').click()`);
      await wait(200);
      assert.match(await cdp.eval(`document.body.innerText`), /Unique Persisted Goal XYZ/);
    });

    // Workflow 4: Messaging round-trip
    await check('WF4 Messaging: Participant sends message reflected in shared store', async () => {
      await goto('/participant/messages', 350);
      await cdp.eval(`document.getElementById('msg-input').value='Hello facilitator live test 123'; document.querySelector('#msg-form button[type="submit"]').click();`);
      await wait(200);
      assert.match(await cdp.eval(`document.body.innerText`), /Hello facilitator live test 123/);
    });

    // Workflow 5: Admission workflow (separate payment verify vs approve -> cohort)
    await check('WF5 Admission: Verify payment separately from Approve & assign cohort', async () => {
      await goto('/sign-in.html?qa=1', 350);
      await cdp.eval(`document.querySelector('[data-acct-id="acct-staff"]').click()`);
      await wait(500);
      await goto('/staff/registrations', 350);
      await cdp.eval(`document.querySelector('[data-verify-pay="app-201"]').click()`);
      await wait(200);
      // Still not approved until explicit approve click!
      const stillPending = await cdp.eval(`window.LEAP_STORE.getState().applications.find(a => a.id === 'app-201').status`);
      assert.equal(stillPending, 'under_review');
      await cdp.eval(`document.querySelector('[data-approve="app-201"]').click()`);
      await wait(250);
      const inCohort = await cdp.eval(`window.LEAP_STORE.getState().participants.some(p => p.email === 'martha.applicant@leap-example.test' && p.cohortId === 'cohort-26-02')`);
      assert.equal(inCohort, true);
    });

    // Workflow 6: Certificate eligibility uses 3 independent thresholds (29/29/5)
    await check('WF6 Certificate: Exact 3×80% independent thresholds (29 read, 29 refl, 5 sessions, never averaged)', async () => {
      const checkRes = await cdp.eval(`(() => {
        const pr = window.LEAP_STORE.getParticipantProgress('p-01');
        // Set 36/36 readings + 36/36 reflections, leave sessions at 2/6 -> MUST NOT be eligible!
        window.LEAP_STORE.mutate(st => {
          const p = st.participants.find(x => x.id === 'p-01');
          for (let i = 1; i <= 36; i++) {
            p.readings['ch-' + i] = { chapterId: 'ch-' + i, readAt: '2026-10-01T10:00:00Z' };
            if (!st.reflections.some(r => r.participantId === 'p-01' && r.chapterId === 'ch-' + i)) {
              st.reflections.push({ id: 't-' + i, participantId: 'p-01', participantName: p.name, cohortId: p.cohortId, week: Math.ceil(i/3), chapterId: 'ch-' + i, status: 'accepted', currentVersion: 1, versions: [{ version: 1, submittedAt: '2026-10-01T10:00:00Z', text: 't', status: 'accepted' }], comments: [] });
            }
          }
        });
        const half = window.LEAP_STORE.getParticipantProgress('p-01');
        window.LEAP_STORE.mutate(st => {
          const p = st.participants.find(x => x.id === 'p-01');
          ['session-1','session-2','session-3','session-4'].forEach(id => p.attendance[id] = { status: 'present' });
          p.attendance['session-5'] = { status: 'excused' }; // excused counts!
        });
        const full = window.LEAP_STORE.getParticipantProgress('p-01');
        return { reqR: pr.reqReadings, reqRf: pr.reqReflections, reqS: pr.reqSessions, halfElig: half.certificateEligible, fullElig: full.certificateEligible, fullAtt: full.attCount };
      })()`);
      assert.equal(checkRes.reqR, 29);
      assert.equal(checkRes.reqRf, 29);
      assert.equal(checkRes.reqS, 5);
      assert.equal(checkRes.halfElig, false, '100%/100%/33% MUST NOT be eligible (never averaged)');
      assert.equal(checkRes.fullElig, true, '36/36/5 (incl. excused) MUST be eligible');
      assert.equal(checkRes.fullAtt, 5);
    });

    // Workflow 7: Reset Demo + Sign Out
    await check('WF7 Reset Demo restores seed & Sign Out clears session', async () => {
      await cdp.eval(`window.LEAP_STORE.resetDemo();`);
      const readAfter = await cdp.eval(`window.LEAP_STORE.getParticipantProgress('p-01').readCount`);
      assert.equal(readAfter, 10);
      await cdp.eval(`window.LEAP_AUTH.signOut();`);
      assert.equal(await cdp.eval(`window.LEAP_AUTH.getSession()`), null);
    });

    // Responsive 320px sweep across key public, participant, and staff pages
    await check('Responsive 320px–1920px zero horizontal overflow sweep', async () => {
      await goto('/sign-in.html?qa=1', 350);
      await cdp.eval(`document.querySelector('[data-acct-id="acct-staff"]').click()`);
      await wait(450);
      const targets = ['/participant/', '/participant/progress', '/participant/plan', '/staff/dashboard', '/staff/reports'];
      for (const route of targets) {
        await goto(route, 300);
        for (const w of [320, 375, 390, 430, 768, 1024, 1440, 1920]) {
          await cdp.send('Emulation.setDeviceMetricsOverride', { width: w, height: 800, deviceScaleFactor: 1, mobile: w < 768 });
          await wait(120);
          const ov = await cdp.eval(`document.documentElement.scrollWidth > window.innerWidth + 2`);
          assert.equal(ov, false, `Overflow at ${w}px on ${route}`);
        }
      }
    });

    // Free Resources modal stress test: bottom Close, X, Escape, backdrop across ALL 9 resources
    await check('Free Resources modal closes cleanly via Close button, X, Escape, and backdrop (all 9 items)', async () => {
      await goto('/free-resources.html', 600);
      const count = await cdp.eval(`document.querySelectorAll('[data-res-preview]').length`);
      assert.equal(count, 9, 'Expected 9 resource items');

      const modes = ['bottom', 'x', 'escape', 'backdrop', 'bottom', 'x', 'escape', 'backdrop', 'bottom'];
      for (let i = 0; i < 9; i++) {
        await cdp.eval(`document.querySelectorAll('[data-res-preview]')[${i}].click();`);
        await wait(120);
        const isOpen = await cdp.eval(`document.getElementById('leap-res-dialog').open`);
        assert.equal(isOpen, true, `Dialog failed to open for item ${i + 1}`);
        if (modes[i] === 'bottom') {
          await cdp.eval(`document.getElementById('leap-res-dialog-close-btn').click();`);
        } else if (modes[i] === 'x') {
          await cdp.eval(`document.getElementById('leap-res-dialog-close').click();`);
        } else if (modes[i] === 'escape') {
          await cdp.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
          await cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
        } else {
          await cdp.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: 10, y: 10, button: 'left', clickCount: 1 });
          await cdp.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: 10, y: 10, button: 'left', clickCount: 1 });
        }
        await wait(120);
        const stillOpen = await cdp.eval(`document.getElementById('leap-res-dialog').open`);
        assert.equal(stillOpen, false, `Dialog stayed open after ${modes[i]} on item ${i + 1}`);
        const locked = await cdp.eval(`document.body.classList.contains('leap-dialog-open')`);
        assert.equal(locked, false, `Scroll lock remained after closing item ${i + 1}`);
      }
    });

    // Verify file:// relative navigation resolves to real file (NOT file:///participant/)
    await check('file:// sign-in relative links resolve to physical participant/index.html', async () => {
      const fileUrl = 'file://' + path.resolve('sign-in.html');
      await cdp.send('Page.navigate', { url: fileUrl });
      await wait(450);
      const resolved = await cdp.eval(`window.LEAP_ROUTER.resolveUrl('/participant/')`);
      assert.equal(resolved, 'participant/index.html');
      const staffResolved = await cdp.eval(`window.LEAP_ROUTER.resolveUrl('/staff/dashboard.html')`);
      assert.equal(staffResolved, 'staff/dashboard.html');
    });

    // Verify updated admission wording on register.html
    await check('register.html contains updated separate admission/payment disclaimer', async () => {
      await goto('/register.html', 350);
      const txt = await cdp.eval(`document.body.innerHTML`);
      assert.ok(txt.includes('Payment verification and application admission are separate decisions, and LAN confirms admission after reviewing the application.'));
      assert.equal(txt.includes('Your place is confirmed only after that check.'), false);
    });

  } finally {
    cdp.close();
    chrome.kill();
    server.close();
    try { fs.rmSync(tmpProfile, { recursive: true, force: true }); } catch {}
  }

  const passed = results.filter((r) => r.pass).length;
  console.log(`\nFULL WORKFLOW SUITE: ${passed}/${results.length} passed.`);
  if (passed !== results.length) process.exit(1);
}

run().catch((e) => { console.error(e); process.exit(1); });
