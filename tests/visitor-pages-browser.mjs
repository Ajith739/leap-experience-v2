import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { createAppServer } from '../server/dev-server.mjs';

const CHROME_CANDIDATES = [
  process.env.CHROME_PATH,
  path.join(process.env.LOCALAPPDATA || '', 'ms-playwright', 'chromium-1260', 'chrome-win64', 'chrome.exe'),
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  '/usr/bin/chromium',
  '/usr/bin/google-chrome',
].filter(Boolean);

const CHROME_BIN = CHROME_CANDIDATES.find((p) => fs.existsSync(p));
if (!CHROME_BIN) {
  throw new Error('No Chromium/Chrome executable found. Set CHROME_PATH.');
}

const SCREENSHOT_DIR = process.env.LEAP_SCREENSHOT_DIR || '';
if (SCREENSHOT_DIR) fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });

class CdpClient {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl);
    this.id = 0;
    this.pending = new Map();
    this.handlers = new Map();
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
      } else if (msg.method) {
        const list = this.handlers.get(msg.method) || [];
        for (const fn of list) fn(msg.params);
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
  on(method, fn) {
    const list = this.handlers.get(method) || [];
    list.push(fn);
    this.handlers.set(method, list);
  }
  async eval(expr) {
    const res = await this.send('Runtime.evaluate', {
      expression: `(async () => { ${expr} })()`,
      awaitPromise: true,
      returnByValue: true,
    });
    if (res.exceptionDetails) {
      throw new Error(res.exceptionDetails.exception?.description || res.exceptionDetails.text || 'Eval error');
    }
    return res.result ? res.result.value : undefined;
  }
  close() {
    try { this.ws.close(); } catch {}
  }
}

async function launchChrome() {
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'leap-cdp-'));
  const proc = spawn(CHROME_BIN, [
    '--headless=new',
    '--disable-gpu',
    '--no-first-run',
    '--no-default-browser-check',
    '--remote-debugging-port=0',
    `--user-data-dir=${userDataDir}`,
    'about:blank',
  ], { stdio: ['ignore', 'pipe', 'pipe'] });

  const wsUrl = await new Promise((resolve, reject) => {
    let buf = '';
    const timer = setTimeout(() => reject(new Error('Chrome DevTools timeout')), 15000);
    proc.stderr.on('data', (chunk) => {
      buf += chunk.toString();
      const m = buf.match(/DevTools listening on (ws:\/\/[^\s]+)/);
      if (m) {
        clearTimeout(timer);
        resolve(m[1]);
      }
    });
    proc.on('exit', (code) => {
      clearTimeout(timer);
      reject(new Error(`Chrome exited early with code ${code}: ${buf}`));
    });
  });

  const browserPort = new URL(wsUrl).port;
  const targets = await (await fetch(`http://127.0.0.1:${browserPort}/json/list`)).json();
  const pageTarget = targets.find((t) => t.type === 'page') || targets[0];
  const client = new CdpClient(pageTarget.webSocketDebuggerUrl);
  await client.connect();
  return {
    proc,
    client,
    cleanup() {
      client.close();
      try { proc.kill(); } catch {}
      try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch {}
    },
  };
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const results = [];
async function test(name, fn) {
  try {
    await fn();
    results.push({ name, pass: true });
    console.log(`PASS  ${name}`);
  } catch (err) {
    results.push({ name, pass: false, error: err.message });
    console.error(`FAIL  ${name}: ${err.message}`);
  }
}

const server = createAppServer();
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const BASE = `http://127.0.0.1:${server.address().port}`;
const chrome = await launchChrome();
const cdp = chrome.client;

const pageErrors = [];
const consoleErrors = [];
const apiCalls = [];
const failedRequests = [];

await cdp.send('Page.enable');
await cdp.send('Runtime.enable');
await cdp.send('Network.enable');

cdp.on('Runtime.exceptionThrown', (p) => {
  pageErrors.push(p.exceptionDetails?.exception?.description || p.exceptionDetails?.text || 'exception');
});
cdp.on('Runtime.consoleAPICalled', (p) => {
  if (p.type === 'error') {
    consoleErrors.push(p.args.map((a) => a.value ?? a.description ?? '').join(' '));
  }
});
cdp.on('Network.requestWillBeSent', (p) => {
  if (p.request.url.startsWith(`${BASE}/api/`)) apiCalls.push(p.request.url);
});
cdp.on('Network.responseReceived', (p) => {
  if (p.response.status >= 400 && !p.response.url.includes('favicon')) {
    failedRequests.push(`${p.response.status} ${p.response.url}`);
  }
});

async function goto(urlPath, width = 1440, height = 900) {
  await cdp.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < 600 });
  await cdp.send('Page.navigate', { url: `${BASE}${urlPath}` });
  await wait(800);
  await cdp.eval(`if (document.readyState !== 'complete') await new Promise(r => window.addEventListener('load', r, { once: true }));`);
  await wait(300);
}

async function shot(fileName) {
  if (!SCREENSHOT_DIR) return;
  const { data } = await cdp.send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(SCREENSHOT_DIR, fileName), Buffer.from(data, 'base64'));
}

try {
  // 0. Clean prototype-style routes
  await test('Clean prototype-style routes return HTTP 200', async () => {
    for (const r of ['/register', '/sample-week', '/free-resources', '/check', '/privacy', '/privacy-policy', '/register.html', '/sample-week.html', '/free-resources.html', '/check.html', '/privacy-policy.html']) {
      const res = await fetch(`${BASE}${r}`);
      assert.equal(res.status, 200, `${r} returned ${res.status}`);
    }
  });

  // 1. Register page
  await test('register.html: progress starts 0%, blocks bypass, validates fields, preserves values', async () => {
    await goto('/register.html');
    const init = await cdp.eval(`return {
      stepText: document.getElementById('leap-step-status').textContent,
      counts: document.getElementById('leap-step-counts').textContent,
      pct: document.getElementById('leap-step-pct').textContent,
      demoBarVisible: !document.getElementById('leap-demo-bar').hidden,
      stepsCount: document.querySelectorAll('.leap-hstep').length,
    };`);
    assert.equal(init.stepsCount, 6);
    assert.equal(init.demoBarVisible, true);
    assert.match(init.counts, /0 completed · 6 remaining/);
    assert.match(init.pct, /0% complete/);

    // Attempt to bypass Step 1 via Continue and Step 5 pill
    await cdp.eval(`document.getElementById('leap-next-step').click();`);
    await cdp.eval(`document.querySelector('.leap-hstep[data-step="4"]').click();`);
    const blocked = await cdp.eval(`return {
      activePanel: document.querySelector('.leap-step-panel.is-active').dataset.panel,
      fnErr: document.getElementById('err-fn').textContent,
      privErr: document.getElementById('err-c-privacy').textContent,
    };`);
    assert.equal(blocked.activePanel, '0');
    assert.ok(blocked.fnErr.length > 0);
    assert.ok(blocked.privErr.length > 0);

    // Invalid email/phone validation
    await cdp.eval(`
      document.getElementById('fn').value = 'Amina';
      document.getElementById('ln').value = 'Karanja';
      document.getElementById('cc').value = '+254';
      document.getElementById('ph').value = '12';
      document.getElementById('em').value = 'not-an-email';
      document.getElementById('c-privacy').checked = true;
      document.getElementById('c-storage').checked = true;
      document.getElementById('c-age').checked = true;
      document.getElementById('leap-next-step').click();
    `);
    const badContact = await cdp.eval(`return {
      phErr: document.getElementById('err-ph').textContent,
      emErr: document.getElementById('err-em').textContent,
      panel: document.querySelector('.leap-step-panel.is-active').dataset.panel,
    };`);
    assert.equal(badContact.panel, '0');
    assert.ok(badContact.phErr.length > 0);
    assert.ok(badContact.emErr.length > 0);

    // Fix contact info -> Step 2 (17% = 1/6)
    await cdp.eval(`
      document.getElementById('ph').value = '712345678';
      document.getElementById('em').value = 'amina.example@example.test';
      document.getElementById('leap-next-step').click();
    `);
    const step2 = await cdp.eval(`return {
      panel: document.querySelector('.leap-step-panel.is-active').dataset.panel,
      counts: document.getElementById('leap-step-counts').textContent,
      pct: document.getElementById('leap-step-pct').textContent,
      privacyHref: document.querySelector('#c-privacy').closest('label').querySelector('a').getAttribute('href'),
    };`);
    assert.equal(step2.panel, '1');
    assert.equal(step2.counts, '1 completed · 5 remaining');
    assert.equal(step2.pct, '17% complete');
    assert.equal(step2.privacyHref, 'privacy-policy.html');

    // Back preserves entered value
    await cdp.eval(`document.getElementById('leap-prev-step').click();`);
    const backVal = await cdp.eval(`return document.getElementById('fn').value;`);
    assert.equal(backVal, 'Amina');
    await shot('register_step1_desktop.png');
  });

  await test('register.html: sample fill -> 83% pre-submit (never 100%), M-Pesa validation, submit -> 100% & PDF download', async () => {
    await goto('/register.html');
    await cdp.eval(`document.getElementById('leap-demo-fill-btn').click();`);
    const filled = await cdp.eval(`return {
      counts: document.getElementById('leap-step-counts').textContent,
      pct: document.getElementById('leap-step-pct').textContent,
      status: document.getElementById('leap-step-status').textContent,
    };`);
    assert.equal(filled.counts, '5 completed · 1 remaining');
    assert.equal(filled.pct, '83% complete', 'Progress MUST NOT reach 100% before successful submission');

    // Jump to step 6 and test future date rejection
    await cdp.eval(`
      document.querySelector('.leap-hstep[data-step="5"]').click();
      document.getElementById('mpesa-date').value = '2099-01-01';
      document.getElementById('mpesa-code').value = '';
      document.getElementById('mpesa-amount').value = '-5';
      document.getElementById('mpesa-currency').value = '';
      document.getElementById('leap-submit-pay').click();
    `);
    const mErr = await cdp.eval(`return {
      date: document.getElementById('err-mpesa-date').textContent,
      code: document.getElementById('err-mpesa-code').textContent,
      amt: document.getElementById('err-mpesa-amount').textContent,
      cur: document.getElementById('err-mpesa-currency').textContent,
      tillTag: document.getElementById('leap-mpesa-fixture-tag').textContent,
    };`);
    assert.ok(mErr.date.length > 0 && mErr.code.length > 0 && mErr.amt.length > 0 && mErr.cur.length > 0);
    assert.match(mErr.tillTag, /Unconfirmed/i);

    // Restore valid sample data with instalments plan & submit
    await cdp.eval(`
      document.getElementById('leap-demo-fill-btn').click();
      document.querySelector('input[name="paymentPlan"][value="instalments"]').click();
      document.getElementById('leap-submit-pay').click();
    `);
    const duringSubmit = await cdp.eval(`return document.getElementById('leap-submit-pay').disabled;`);
    assert.equal(duringSubmit, true, 'Submit button must disable during processing');
    await wait(600);

    const rec = await cdp.eval(`return {
      pct: document.getElementById('leap-step-pct').textContent,
      counts: document.getElementById('leap-step-counts').textContent,
      text: document.getElementById('leap-outcome-view').textContent,
      hasVerifiedReceiptBtn: Boolean(document.getElementById('leap-view-receipt')),
      hasReportAckBtn: Boolean(document.getElementById('leap-view-report-ack')),
      hasAppAckBtn: Boolean(document.getElementById('leap-view-app-ack')),
      hasHomeLink: Boolean(document.querySelector('#leap-outcome-view a[href="index.html"]')),
    };`);
    assert.equal(rec.pct, '100% complete', 'Progress reaches 100% ONLY upon submission');
    assert.equal(rec.counts, '6 completed · 0 remaining');
    assert.match(rec.text, /Application Received/);
    assert.match(rec.text, /Pay in 3 Instalments/);
    assert.match(rec.text, /Instalments 2 and 3 — to pay later/);
    assert.match(rec.text, /not yet verified/i);
    assert.equal(rec.hasVerifiedReceiptBtn, false, 'Unverified M-Pesa must NOT generate verified receipt');
    assert.equal(rec.hasReportAckBtn, true);
    assert.equal(rec.hasAppAckBtn, true);
    assert.equal(rec.hasHomeLink, true);

    // Verify valid PDF output from pure generator
    const pdfCheck = await cdp.eval(`
      const s = window.LEAP_DEMO_PDF.build({
        banner: 'DEMONSTRATION ACKNOWLEDGEMENT - NOT PROOF OF PAYMENT',
        title: 'Payment Report Acknowledgement',
        rows: [{ label: 'Reference', value: 'DEMO-APP-TEST' }],
        note: 'Demo test note.',
      });
      return { starts: s.startsWith('%PDF-1.4'), ends: s.trimEnd().endsWith('%%EOF'), hasBanner: s.includes('NOT PROOF OF PAYMENT'), hasRef: s.includes('DEMO-APP-TEST') };
    `);
    assert.ok(pdfCheck.starts && pdfCheck.ends && pdfCheck.hasBanner && pdfCheck.hasRef, 'Generated PDF must be valid PDF-1.4 with watermark');

    // Open Payment Report Acknowledgement and ensure PDF button & Not Proof of Payment badge exist
    await cdp.eval(`document.getElementById('leap-view-report-ack').click();`);
    const ack = await cdp.eval(`return {
      text: document.getElementById('leap-outcome-view').textContent,
      hasPdfBtn: Boolean(document.getElementById('leap-dl-report-ack-pdf')),
    };`);
    assert.match(ack.text, /Not Proof of Payment/i);
    assert.equal(ack.hasPdfBtn, true);
    await shot('register_received_mpesa_desktop.png');
  });

  await test('register.html: Pesapal failure recovery, pending state, simulated success & demo receipt, clean storage', async () => {
    await goto('/register.html');
    await cdp.eval(`document.getElementById('leap-demo-fail-btn').click();`);
    await wait(200);
    const failText = await cdp.eval(`return document.getElementById('leap-pesapal-inline-fail').textContent;`);
    assert.match(failText, /Payment not completed/);

    // Switch channel to mobile money and click Try again -> simulated checkout
    await cdp.eval(`
      document.querySelector('input[name="pesapalChannel"][value="pesapal_mobile_money"]').click();
      document.getElementById('inline-retry-pesapal').click();
    `);
    await wait(600);
    const checkout = await cdp.eval(`return {
      text: document.getElementById('leap-outcome-view').textContent,
      hasSuccess: Boolean(document.getElementById('sim-success')),
      hasFail: Boolean(document.getElementById('sim-fail')),
      hasPending: Boolean(document.getElementById('sim-pending')),
    };`);
    assert.match(checkout.text, /Pesapal Mobile Money/);
    assert.ok(checkout.hasSuccess && checkout.hasFail && checkout.hasPending);

    // Pending state -> no verified receipt
    await cdp.eval(`document.getElementById('sim-pending').click();`);
    const pend = await cdp.eval(`return {
      text: document.getElementById('leap-outcome-view').textContent,
      hasRcp: Boolean(document.getElementById('leap-view-receipt')),
      hasRetry: Boolean(document.getElementById('leap-retry-from-pending')),
    };`);
    assert.match(pend.text, /awaiting confirmation/i);
    assert.equal(pend.hasRcp, false);
    assert.equal(pend.hasRetry, true);

    // Retry -> Success -> Demo Receipt
    await cdp.eval(`document.getElementById('leap-retry-from-pending').click();`);
    await cdp.eval(`document.getElementById('sim-success').click();`);
    const okRec = await cdp.eval(`return {
      text: document.getElementById('leap-outcome-view').textContent,
      hasRcp: Boolean(document.getElementById('leap-view-receipt')),
    };`);
    assert.equal(okRec.hasRcp, true);
    await cdp.eval(`document.getElementById('leap-view-receipt').click();`);
    const rcpText = await cdp.eval(`return document.getElementById('leap-outcome-view').textContent;`);
    assert.match(rcpText, /Demonstration Receipt — Not Proof of Payment/i);

    const storageDump = await cdp.eval(`return JSON.stringify({ local: { ...localStorage }, session: { ...sessionStorage } });`);
    assert.ok(!/Amara|Okafor|QH71XK2M9P|example\.org/i.test(storageDump), 'No personal/payment data may be stored in browser storage');
  });

  // 2. Sample Week page
  await test('sample-week.html: 12-week tracker, 7 activities, live progress bar, pledge validation, 3x80%, CTAs', async () => {
    await goto('/sample-week.html');
    const init = await cdp.eval(`return {
      weeks: document.querySelectorAll('.leap-sw-week').length,
      currentWeek: document.querySelector('.leap-sw-week--current .leap-sw-week__num')?.textContent,
      currentAria: document.querySelector('.leap-sw-week--current')?.getAttribute('aria-current'),
      activities: document.querySelectorAll('.leap-sw-check').length,
      certCards: document.querySelectorAll('.leap-cert-card').length,
      hasApply: Boolean(document.querySelector('a[href="register.html"]')),
      hasResources: Boolean(document.querySelector('a[href="free-resources.html"]')),
      hasExplore: Boolean(document.querySelector('a[href="programme.html"]')),
      pledgeText: document.querySelector('.leap-pledge-quote')?.textContent || '',
    };`);
    assert.equal(init.weeks, 12);
    assert.equal(init.currentWeek, '3');
    assert.equal(init.currentAria, 'true');
    assert.equal(init.activities, 7);
    assert.equal(init.certCards, 3);
    assert.ok(init.hasApply && init.hasResources && init.hasExplore);
    assert.match(init.pledgeText, /whether in person or online/);
    const swBody = await cdp.eval(`return document.getElementById('main-content').textContent;`);
    for (const code of ['LP3-RD1', 'LP3-RF1', 'LP3-RD2', 'LP3-RF2', 'LP3-RD3', 'LP3-RF3', 'LP3-S2', 'LP3-PD']) {
      assert.ok(swBody.includes(code), `Sample Week missing activity code ${code}`);
    }

    // Verify ALL 8 expected progress percentages (0/7 through 7/7)
    const expectedPcts = ['0%', '14%', '29%', '43%', '57%', '71%', '86%', '100%'];
    assert.equal(await cdp.eval(`return document.getElementById('leap-sw-pct').textContent;`), '0%');
    for (let i = 0; i < 7; i += 1) {
      await cdp.eval(`document.querySelectorAll('.leap-sw-check')[${i}].click();`);
      const st = await cdp.eval(`return {
        pct: document.getElementById('leap-sw-pct').textContent,
        done: document.getElementById('leap-sw-completed').textContent,
        rem: document.getElementById('leap-sw-remaining').textContent,
        aria: document.getElementById('leap-sw-bar-track').getAttribute('aria-valuenow'),
      };`);
      assert.equal(st.pct, expectedPcts[i + 1], `Activity ${i + 1} expected ${expectedPcts[i + 1]}, got ${st.pct}`);
      assert.equal(st.done, `${i + 1} of 7`);
      assert.equal(st.rem, `${6 - i} remaining`);
      assert.equal(st.aria, expectedPcts[i + 1].replace('%', ''));
    }

    // Unchecking reduces progress from 100% to 86%
    await cdp.eval(`document.querySelectorAll('.leap-sw-check')[6].click();`);
    assert.equal(await cdp.eval(`return document.getElementById('leap-sw-pct').textContent;`), '86%');
    await cdp.eval(`document.querySelectorAll('.leap-sw-check')[6].click();`);
    assert.equal(await cdp.eval(`return document.getElementById('leap-sw-pct').textContent;`), '100%');

    await cdp.eval(`document.querySelector('.leap-sw-tracker').scrollIntoView({ behavior: 'instant', block: 'start' });`);
    await wait(200);
    await shot('sample-week_tracker_desktop.png');
    await cdp.eval(`document.querySelector('.leap-pledge-card').scrollIntoView({ behavior: 'instant', block: 'center' });`);
    await wait(200);
    await shot('sample-week_pledge_desktop.png');
    assert.match(await cdp.eval(`return document.querySelector('.leap-pledge-card').textContent;`), /Draft wording/i);
    await cdp.eval(`document.getElementById('leap-sw-reset').click();`);
    assert.equal(await cdp.eval(`return document.getElementById('leap-sw-pct').textContent;`), '0%');

    // Commitment pledge validation & demo confirmation
    await cdp.eval(`document.querySelector('#leap-pledge-form button[type="submit"]').click();`);
    assert.ok((await cdp.eval(`return document.getElementById('err-leap-pledge-confirm').textContent;`)).length > 0);
    await cdp.eval(`
      document.getElementById('leap-pledge-confirm').checked = true;
      document.getElementById('leap-pledge-name').value = 'Preview Visitor';
      document.getElementById('leap-pledge-date').value = '2026-12-30';
      document.querySelector('#leap-pledge-form button[type="submit"]').click();
    `);
    const pledgeOk = await cdp.eval(`return document.getElementById('leap-pledge-result').textContent;`);
    assert.match(pledgeOk, /Demonstration preview only/);
    assert.match(pledgeOk, /Preview Visitor/);
  });

  // 3. Free Resources page
  await test('free-resources.html: 9 entries, 5 filters, Wi-Fi warning, availability dialog, error recovery', async () => {
    await goto('/free-resources.html');
    await wait(400);
    const checkCount = async (val, expected) => {
      await cdp.eval(`
        const s = document.getElementById('leap-res-type');
        s.value = ${JSON.stringify(val)};
        s.dispatchEvent(new Event('change', { bubbles: true }));
      `);
      const n = await cdp.eval(`return document.querySelectorAll('#leap-res-list .leap-res-row').length;`);
      assert.equal(n, expected, `Filter ${val} expected ${expected}, got ${n}`);
    };
    await checkCount('all', 9);
    const wifiCount = await cdp.eval(`return document.querySelectorAll('.leap-res-row__advisory').length;`);
    assert.equal(wifiCount, 3, 'All 3 large MP3 talks should display Wi-Fi warning');
    const wifiText = await cdp.eval(`return document.querySelector('.leap-res-row__advisory').textContent;`);
    assert.equal(wifiText, 'Large file. Use Wi-Fi if you can.');
    await checkCount('reading-lists', 2);
    await checkCount('recorded-talks', 3);
    await checkCount('devotional-guides', 2);
    await checkCount('sermon-notes', 2);
    await checkCount('all', 9);

    // Ensure no external Vercel preview URLs
    const badUrls = await cdp.eval(`return Array.from(document.querySelectorAll('a[href]')).map(a => a.href).filter(h => h.includes('leap-experience-gilt'));`);
    assert.equal(badUrls.length, 0);

    // Open availability dialog
    await cdp.eval(`document.querySelector('[data-res-preview]').click();`);
    const dlg = await cdp.eval(`return {
      open: document.getElementById('leap-res-dialog').open,
      text: document.getElementById('leap-res-dialog').textContent,
    };`);
    assert.equal(dlg.open, true);
    assert.match(dlg.text, /awaiting publication/i);
    await shot('free-resources_dialog_desktop.png');
    await cdp.eval(`document.getElementById('leap-res-dialog').close();`);

    // Ensure developer error-preview button is hidden for ordinary visitors
    const qaHiddenOnNormal = await cdp.eval(`return document.getElementById('leap-res-qa-actions').hidden;`);
    assert.equal(qaHiddenOnNormal, true, 'Dev error-preview button must stay hidden without ?qa=1');

    // Error state & recovery (verified via ?qa=1)
    await goto('/free-resources.html?qa=1');
    await cdp.eval(`document.getElementById('leap-res-demo-error-btn').click();`);
    assert.match(await cdp.eval(`return document.getElementById('leap-res-empty').textContent;`), /temporarily unavailable/i);
    await cdp.eval(`document.getElementById('leap-res-retry-btn').click();`);
    assert.equal(await cdp.eval(`return document.querySelectorAll('#leap-res-list .leap-res-row').length;`), 9);
  });

  // 4. Certificate Check page
  await test('check.html & /check: all 5 states, privacy, clean URL query params stay local', async () => {
    const apiBefore = apiCalls.length;

    // Clean URL with share param
    await goto('/check?share=DEMO-SHARE-LINK');
    const cleanShare = await cdp.eval(`return document.getElementById('leap-check-result').textContent;`);
    assert.match(cleanShare, /Authorised Link/i);
    assert.match(cleanShare, /Demo Certificate Holder/);
    assert.equal(apiCalls.length, apiBefore, 'Clean /check?share=... must NOT call /api/');

    // Direct valid share link
    await goto('/check.html?share=DEMO-SHARE-LINK');
    const shareOk = await cdp.eval(`return document.getElementById('leap-check-result').textContent;`);
    assert.match(shareOk, /Authorised Link/i);
    assert.match(shareOk, /Demo Certificate Holder/);
    assert.match(shareOk, /Demonstration/);
    await shot('check_valid_share_desktop.png');

    // Direct unknown share link MUST NOT hit /api/
    await goto('/check.html?share=UNKNOWN-DEMO-XYZ');
    const shareBad = await cdp.eval(`return document.getElementById('leap-check-result').textContent;`);
    assert.match(shareBad, /Share Link Not Found/i);
    assert.equal(apiCalls.length, apiBefore, 'Unknown share token in demo mode must NOT call /api/');

    // Empty & invalid format validation
    await goto('/check.html');
    await cdp.eval(`document.getElementById('leap-cert-submit').click();`);
    assert.ok((await cdp.eval(`return document.getElementById('err-leap-cert-input').textContent;`)).length > 0);
    await cdp.eval(`
      document.getElementById('leap-cert-input').value = '!!';
      document.getElementById('leap-cert-submit').click();
    `);
    assert.match(await cdp.eval(`return document.getElementById('leap-check-result').textContent;`), /Invalid Certificate Number Format/i);

    // State 3: Manual number-only check NEVER exposes holder name
    await cdp.eval(`
      document.getElementById('leap-cert-input').value = 'DEMO-VALID-001';
      document.getElementById('leap-cert-submit').click();
    `);
    await wait(350);
    const numOnly = await cdp.eval(`return document.getElementById('leap-check-result').textContent;`);
    assert.match(numOnly, /Number Only/i);
    assert.ok(!/Demo Certificate Holder|Esther Wanjiru|Daniel Kiptoo/i.test(numOnly), 'Number-only check must NOT leak holder name');

    // State 2: Imported, State 4: Not found, State 5: Withdrawn
    await cdp.eval(`document.querySelector('[data-demo="DEMO-IMPORTED-001"]').click();`);
    assert.match(await cdp.eval(`return document.getElementById('leap-check-result').textContent;`), /Imported Record/i);
    await cdp.eval(`document.querySelector('[data-demo="DEMO-UNKNOWN-999"]').click();`);
    assert.match(await cdp.eval(`return document.getElementById('leap-check-result').textContent;`), /Certificate Not Found/i);
    await cdp.eval(`document.querySelector('[data-demo="DEMO-WITHDRAWN-001"]').click();`);
    assert.match(await cdp.eval(`return document.getElementById('leap-check-result').textContent;`), /Certificate Withdrawn/i);

    // Check again button & contact email
    await cdp.eval(`document.querySelector('[data-check-again]').click();`);
    assert.equal(await cdp.eval(`return document.getElementById('leap-check-result').hidden;`), true);
    assert.ok(await cdp.eval(`return Boolean(document.querySelector('a[href^="mailto:leap@lead-africa.com"]'));`));
  });

  // 5. Privacy Notice page
  await test('privacy-policy.html: 11 sections, 2 tables, Draft v1 pending approval notice, read-only', async () => {
    await goto('/privacy-policy.html');
    const priv = await cdp.eval(`return {
      headings: Array.from(document.querySelectorAll('.leap-prose h2')).map(h => h.textContent.trim()),
      tables: document.querySelectorAll('.leap-prose table').length,
      regions: document.querySelectorAll('.leap-privacy-table-wrap[role="region"]').length,
      checkboxes: document.querySelectorAll('#main-content input[type="checkbox"]').length,
      body: document.querySelector('#main-content').textContent,
    };`);
    assert.equal(priv.headings.length, 11);
    assert.equal(priv.tables, 2);
    assert.equal(priv.regions, 2);
    assert.equal(priv.checkboxes, 0, 'Privacy Notice must remain read-only');
    assert.match(priv.body, /Draft v1 · Pending approval/);
    assert.match(priv.body, /not in force until the Program Director approves it/);
  });

  // 6. Technical hygiene: duplicate IDs, broken images, dead buttons, fonts
  await test('Technical hygiene: zero duplicate IDs, zero broken images, fonts loaded on all 5 visitor pages', async () => {
    const PAGES_CHECK = ['/register.html', '/sample-week.html', '/free-resources.html', '/check.html', '/privacy-policy.html'];
    for (const p of PAGES_CHECK) {
      await goto(p, 1440, 900);
      const report = await cdp.eval(`
        const ids = Array.from(document.querySelectorAll('[id]')).map(e => e.id);
        const counts = {};
        const dups = [];
        for (const id of ids) { counts[id] = (counts[id] || 0) + 1; if (counts[id] === 2) dups.push(id); }
        const brokenImgs = Array.from(document.querySelectorAll('img')).filter(i => i.offsetParent !== null && (!i.complete || i.naturalWidth === 0)).map(i => i.getAttribute('src'));
        const emptyBtns = Array.from(document.querySelectorAll('button')).filter(b => b.offsetParent !== null && !b.textContent.trim() && !b.getAttribute('aria-label')).length;
        const loadedFonts = Array.from(document.fonts).filter(f => f.status === 'loaded').length;
        return { dups, brokenImgs, emptyBtns, loadedFonts };
      `);
      assert.deepEqual(report.dups, [], `${p} has duplicate IDs: ${report.dups.join(', ')}`);
      assert.deepEqual(report.brokenImgs, [], `${p} has broken visible images: ${report.brokenImgs.join(', ')}`);
      assert.equal(report.emptyBtns, 0, `${p} has buttons without text or aria-label`);
      assert.ok(report.loadedFonts > 0, `${p} failed to load custom fonts`);
    }
  });

  // 7. Responsive overflow sweep across ALL 8 required widths
  const VIEWPORTS = [
    [320, 640],
    [375, 812],
    [390, 844],
    [430, 932],
    [768, 1024],
    [1024, 768],
    [1440, 900],
    [1920, 1080],
  ];
  const PAGES = ['/register.html', '/sample-week.html', '/free-resources.html', '/check.html', '/privacy-policy.html'];
  await test('Responsive sweep (320, 375, 390, 430, 768, 1024, 1440, 1920): zero horizontal overflow on all 5 visitor pages', async () => {
    for (const p of PAGES) {
      for (const [w, h] of VIEWPORTS) {
        await goto(p, w, h);
        const overflow = await cdp.eval(`return {
          sw: document.documentElement.scrollWidth,
          iw: window.innerWidth,
        };`);
        assert.ok(overflow.sw <= overflow.iw + 1, `${p} at ${w}x${h} overflowed: scrollWidth=${overflow.sw} > innerWidth=${overflow.iw}`);
        if (w === 320 && (p === '/register.html' || p === '/sample-week.html' || p === '/free-resources.html' || p === '/check.html' || p === '/privacy-policy.html')) {
          await shot(`${p.replace('/', '').replace('.html', '')}_320.png`);
        }
        if (w === 768 && (p === '/sample-week.html' || p === '/register.html')) {
          await shot(`${p.replace('/', '').replace('.html', '')}_768.png`);
        }
      }
    }
  });

  // 7. Homepage & marketing LMS pages sanity check
  await test('index.html, about-us.html, programme.html, help.html load cleanly with zero errors and accurate LMS copy', async () => {
    await goto('/index.html', 1440, 900);
    const home = await cdp.eval(`return {
      hasHeader: Boolean(document.querySelector('header.leap-header')),
      hasFooter: Boolean(document.querySelector('footer.footer')),
      body: document.getElementById('main-content').textContent,
    };`);
    assert.ok(home.hasHeader && home.hasFooter);
    assert.match(home.body, /LEAP Experience/);
    assert.match(home.body, /Lead Africa Network/);

    for (const p of ['/about-us.html', '/programme.html', '/help.html']) {
      await goto(p, 1440, 900);
      const ok = await cdp.eval(`return {
        h1: Boolean(document.querySelector('h1')),
        overflow: document.documentElement.scrollWidth <= window.innerWidth + 1,
        brokenImgs: Array.from(document.querySelectorAll('img')).filter(i => i.offsetParent !== null && i.loading !== 'lazy' && (!i.complete || i.naturalWidth === 0)).length,
      };`);
      assert.ok(ok.h1 && ok.overflow && ok.brokenImgs === 0, `${p} failed sanity check: ${JSON.stringify(ok)}`);
    }
  });

  await test('Zero unhandled JS errors, zero console errors, zero failed requests, zero /api/ calls in demo mode', async () => {
    assert.deepEqual(pageErrors, [], `Page errors: ${pageErrors.join(' | ')}`);
    assert.deepEqual(consoleErrors, [], `Console errors: ${consoleErrors.join(' | ')}`);
    assert.deepEqual(failedRequests, [], `Failed requests: ${failedRequests.join(' | ')}`);
    assert.deepEqual(apiCalls, [], `Unexpected /api/ calls in demo mode: ${apiCalls.join(' | ')}`);
  });
} finally {
  chrome.cleanup();
  server.close();
}

const failed = results.filter((r) => !r.pass);
console.log(`\nBrowser verification summary: ${results.length - failed.length}/${results.length} passed.`);
if (failed.length) process.exit(1);
