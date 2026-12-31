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
    this.apiRequests = [];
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
      } else if (m.method === 'Network.requestWillBeSent') {
        const url = m.params?.request?.url || '';
        this.seenUrls.push(url);
        if (url.includes('/api/')) this.apiRequests.push(url);
      } else if (m.method === 'Network.responseReceived') {
        const st = m.params?.response?.status;
        const url = m.params?.response?.url || '';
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
  const tmpProfile = fs.mkdtempSync(path.join(os.tmpdir(), 'leap-o17-'));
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
    cdp.apiRequests = [];
    try {
      const detail = await fn();
      assert.equal(cdp.exceptions.length, 0, 'JS errors: ' + cdp.exceptions.join('; '));
      assert.equal(cdp.badResponses.length, 0, 'HTTP errors: ' + cdp.badResponses.join('; '));
      assert.equal(cdp.apiRequests.length, 0, 'Unexpected /api/ requests: ' + cdp.apiRequests.join('; '));
      results.push({ name, pass: true, detail: detail || '' });
      console.log(`PASS  ${name}${detail ? ' — ' + detail : ''}`);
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
    // Item 1: Free Resources Preview error state hidden from visitors, shown only in ?qa=1 reviewer area
    await check('Item 01: Free Resources "Preview error state" strictly isolated to ?qa=1 reviewer area', async () => {
      await goto('/free-resources.html', 400);
      const hiddenNormal = await cdp.eval(`document.getElementById('leap-res-qa-actions').hidden`);
      assert.equal(hiddenNormal, true);
      await goto('/free-resources.html?qa=1', 400);
      const shownQa = await cdp.eval(`!document.getElementById('leap-res-qa-actions').hidden && document.getElementById('leap-res-qa-actions').textContent.includes('Reviewer testing area')`);
      assert.equal(shownQa, true);
      await cdp.eval(`document.getElementById('leap-res-demo-error-btn').click();`);
      await wait(150);
      assert.match(await cdp.eval(`document.getElementById('leap-res-empty').textContent`), /Simulated recoverable error/);
      return 'hidden normally; visible & working under ?qa=1';
    });

    // Item 2 & 3: Sign-in hides demo cards normally, exposes 5 QA accounts under ?qa=1 + Prev/Next works
    await check('Item 02–03: Normal sign-in clean, QA ?qa=1 exposes 5 accounts & public Prev/Next works', async () => {
      await goto('/sign-in.html', 400);
      assert.equal(await cdp.eval(`document.querySelectorAll('[data-acct-id]').length`), 0);
      assert.equal(await cdp.eval(`document.body.innerText.includes('246810')`), false);
      await goto('/sign-in.html?qa=1', 400);
      const accts = await cdp.eval(`Array.from(document.querySelectorAll('[data-acct-id]')).map(b => b.getAttribute('data-acct-id'))`);
      assert.deepEqual(accts, ['acct-p1', 'acct-p-new', 'acct-fac', 'acct-staff', 'acct-alumni']);
      await goto('/index.html', 450);
      const nextHref = await cdp.eval(`document.querySelector('[data-leap-pn="next"]')?.getAttribute('href')`);
      assert.equal(nextHref, 'about-us.html');
      return 'clean normal sign-in; 5 QA accounts; homepage Next→about-us.html';
    });

    // Item 4, 5, 6: Participant Calendar counters, Reflections "Not posted", Resources due dates, clean UI check
    await check('Item 04–06: Calendar counters, Reflections "Not posted", Resources due dates & crisp dropdown icons', async () => {
      await goto('/sign-in.html?qa=1', 300);
      await cdp.eval(`document.querySelector('[data-acct-id="acct-p1"]').click()`);
      await wait(450);

      // Verify NO dark DEMO MODE bar and ALL account-dropdown SVGs <= 24px
      await goto('/participant/index.html', 350);
      assert.equal(await cdp.eval(`Boolean(document.querySelector('.lms-demo-strip'))`), false, 'DEMO MODE strip must be hidden in normal view');
      await cdp.eval(`document.getElementById('lms-prof-btn').click();`);
      await wait(150);
      const maxSvg = await cdp.eval(`Math.max(...Array.from(document.querySelectorAll('#lms-prof-pop svg')).map(s => Math.max(s.getBoundingClientRect().width, s.getBoundingClientRect().height)))`);
      assert.ok(maxSvg <= 24, `Account dropdown SVG too large: ${maxSvg}px`);
      assert.equal(await cdp.eval(`document.getElementById('lms-prof-pop').innerText.includes('Test session ended')`), false);
      await cdp.eval(`document.body.click();`);

      await goto('/participant/calendar.html', 350);
      const calTxt = await cdp.eval(`document.body.innerText`);
      assert.match(calTxt, /Attendance:\s*2 of 6/);

      await goto('/participant/reflections.html', 350);
      const reflTxt = await cdp.eval(`document.body.innerText`);
      assert.match(reflTxt, /Not posted yet for CH-7/);
      assert.match(reflTxt, /Not posted/);

      await goto('/participant/resources.html', 350);
      const resTxt = await cdp.eval(`document.body.innerText`);
      assert.match(resTxt, /Reflection due \d{4}-\d{2}-\d{2}/);
      return `max dropdown SVG ${Math.round(maxSvg)}px · Calendar 2/6 · Not posted · Due dates`;
    });

    // Item 7: Facilitator progress view, private staff notes & Send reminder
    await check('Item 07: Facilitator progress view saves private note & sends reminder', async () => {
      await goto('/sign-in.html?qa=1', 300);
      await cdp.eval(`document.querySelector('[data-acct-id="acct-fac"]').click()`);
      await wait(450);
      await goto('/participant/progress.html', 350);
      await cdp.eval(`document.getElementById('prog-private-note').value = 'FAC_PRIVATE_NOTE_TEST'; document.getElementById('prog-save-note').click();`);
      await wait(150);
      await cdp.eval(`document.getElementById('prog-send-reminder').click();`);
      await wait(150);
      const saved = await cdp.eval(`window.LEAP_STORE.getParticipant('p-01').privateProgressNote`);
      assert.equal(saved, 'FAC_PRIVATE_NOTE_TEST');
      const nudged = await cdp.eval(`window.LEAP_STORE.getState().notifications.some(n => n.title.includes('Reminder from your facilitator'))`);
      assert.equal(nudged, true);

      // Verify hidden from participant!
      await goto('/sign-in.html?qa=1', 300);
      await cdp.eval(`document.querySelector('[data-acct-id="acct-p1"]').click()`);
      await wait(450);
      await goto('/participant/progress.html', 350);
      assert.equal(await cdp.eval(`document.body.innerText.includes('FAC_PRIVATE_NOTE_TEST')`), false);
      return 'note saved + reminder sent + hidden from participant';
    });

    // Item 8: My Account Updates & individual account-data deletion (preserves other cohort rows)
    await check('Item 08: My Account Updates & individual deletion preserves other cohort members', async () => {
      await goto('/participant/me.html', 350);
      const txt = await cdp.eval(`document.body.innerText`);
      assert.match(txt, /Recent Updates/);
      await cdp.eval(`window.confirm = () => true; document.getElementById('me-delete-data').click();`);
      await wait(200);
      const after = await cdp.eval(`({
        p1Read: window.LEAP_STORE.getParticipantProgress('p-01').readCount,
        p2Read: window.LEAP_STORE.getParticipantProgress('p-02').readCount,
        p1Deleted: window.LEAP_STORE.getParticipant('p-01').dataDeletedDemo
      })`);
      assert.equal(after.p1Read, 0);
      assert.equal(after.p1Deleted, true);
      assert.ok(after.p2Read > 0, 'Other cohort member p-02 must remain untouched!');
      // Restore seed for clean subsequent checks
      await cdp.eval(`window.LEAP_STORE.resetDemo();`);
      return 'individual delete cleared p-01 only; p-02 intact';
    });

    // Item 9: Alumni 4 certificate share controls + Copy link + Check a Certificate
    await check('Item 09: Alumni renders all 4 share controls (LinkedIn, Facebook, WhatsApp, Copy)', async () => {
      await goto('/sign-in.html?qa=1', 300);
      await cdp.eval(`document.querySelector('[data-acct-id="acct-alumni"]').click()`);
      for (let i = 0; i < 30; i++) {
        await wait(120);
        const ready = await cdp.eval(`Boolean(document.querySelector('[data-al-share]'))`).catch(() => false);
        if (ready) break;
      }
      const shareBtns = await cdp.eval(`Array.from(document.querySelectorAll('[data-al-share]')).map(b => b.getAttribute('data-al-share'))`);
      assert.deepEqual(shareBtns, ['LinkedIn', 'Facebook', 'WhatsApp']);
      await cdp.eval(`document.querySelector('[data-al-share="LinkedIn"]').click();`);
      await wait(120);
      assert.ok(await cdp.eval(`Boolean(document.getElementById('al-copy-cert'))`));
      return 'LinkedIn + Facebook + WhatsApp + Copy link active';
    });

    // Item 10: Staff Reports UTF-8 CSV download + Preview modal + no misleading .xls
    await check('Item 10: Reports valid UTF-8 CSV downloads, Preview modal & no fake .xls', async () => {
      await goto('/sign-in.html?qa=1', 300);
      await cdp.eval(`document.querySelector('[data-acct-id="acct-staff"]').click()`);
      await wait(450);
      await goto('/staff/reports.html', 350);
      assert.equal(await cdp.eval(`document.querySelectorAll('[data-fmt="xls"]').length`), 0, 'Misleading HTML-as-.xls button must be removed');
      await cdp.eval(`document.querySelector('[data-preview="participants"]').click();`);
      await wait(150);
      assert.ok(await cdp.eval(`Boolean(document.getElementById('lms-active-modal'))`), 'Preview modal should open');
      await cdp.eval(`document.querySelector('.lms-modal__close').click();`);
      await wait(120);
      const info = await cdp.eval(`(async () => {
        const captured = [];
        const orig = window.LEAP_SHELL.downloadBlob;
        window.LEAP_SHELL.downloadBlob = (name, content, mime) => { captured.push({ name, len: content.length, mime, head: content.slice(0, 200) }); };
        document.querySelector('[data-exp="participants"]').click();
        // Change filter to all cohorts
        const sel = document.getElementById('rep-cohort');
        sel.value = 'all'; sel.dispatchEvent(new Event('change'));
        await new Promise(r => setTimeout(r, 100));
        document.querySelector('[data-exp="participants"]').click();
        window.LEAP_SHELL.downloadBlob = orig;
        return captured;
      })()`);
      assert.equal(info.length, 2);
      assert.ok(info[0].name.endsWith('.csv') && info[0].head.includes('participant_id'));
      assert.ok(info[0].head.charCodeAt(0) === 0xFEFF, 'Expected UTF-8 BOM for clean Excel opening');
      assert.ok(info[1].len > info[0].len, 'All-cohorts CSV must contain more rows than single cohort!');
      return `CSV=${info[0].len}B (filtered) vs ${info[1].len}B (all), UTF-8 BOM + Preview modal`;
    });

    // Verify zero %20.html or /api/ hits across the entire session
    assert.equal(cdp.seenUrls.some(u => u.includes('%20.html')), false, 'Saw %20.html!');

  } finally {
    cdp.close();
    chrome.kill();
    server.close();
    try { fs.rmSync(tmpProfile, { recursive: true, force: true }); } catch {}
  }

  const passed = results.filter((r) => r.pass).length;
  console.log(`\nOUTSTANDING-17 SUITE: ${passed}/${results.length} passed.`);
  if (passed !== results.length) process.exit(1);
}

run().catch((e) => { console.error(e); process.exit(1); });
