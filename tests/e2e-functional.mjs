import assert from 'node:assert/strict';
import { createAppServer } from '../server/dev-server.mjs';
import {
  resetMemoryStoreForTests,
  seedCertificateForTests,
  applyVerifiedPaymentStatus,
  createOrReusePaymentAttempt,
  attachPesapalOrder,
  getApplicationAuthorized,
} from '../lib/store.js';
import { resetRateLimitsForTests } from '../lib/security.js';
import { mapPesapalStatus } from '../lib/pesapal.js';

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

async function withServer(env, fn) {
  const saved = { ...process.env };
  Object.assign(process.env, env);
  resetRateLimitsForTests();
  resetMemoryStoreForTests();
  const server = createAppServer();
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    await fn(base);
  } finally {
    server.close();
    for (const k of Object.keys(process.env)) {
      if (!(k in saved)) delete process.env[k];
    }
    Object.assign(process.env, saved);
  }
}

const VALID_APP = {
  idempotencyKey: 'test-idem-001',
  firstName: 'Test',
  lastName: 'Applicant',
  countryCode: '+254',
  phoneNumber: '700000001',
  email: 'test.applicant@example.test',
  privacyAccepted: true,
  dataProcessingAccepted: true,
  age18Confirmed: true,
  answers: {
    q1_values: 'Integrity and humility in serving people consistently.',
    q2_accomplishments: 'Coordinated a community learning circle for emerging leaders.',
    q3_hardest_part: 'Balancing operational pressure with patient mentoring.',
    q4_growth_areas: 'Listening skills and structured long-term planning.',
    q5_interest: 'Seeking guided reading and cohort accountability.',
    q6_outcomes: 'A practical personal development plan for the next year.',
  },
  referee: {
    fullName: 'Test Referee',
    relationshipRole: 'Mentor',
    email: 'test.referee@example.test',
    countryCode: '+254',
    phoneNumber: '711000002',
  },
  paymentPlanCode: 'full',
};

// 1. Unconfigured production safety checks
await withServer({ DATABASE_URL: '', LEAP_TEST_STORE: '', ENABLE_DEMO_MODE: 'false', PESAPAL_CONSUMER_KEY: '', PESAPAL_CONSUMER_SECRET: '', PESAPAL_IPN_ID: '', MPESA_INSTRUCTIONS_CONFIRMED: 'false' }, async (base) => {
  await test('Unconfigured /api/config truthfully reports disabled services', async () => {
    const r = await fetch(`${base}/api/config`);
    assert.equal(r.status, 200);
    const j = await r.json();
    assert.equal(j.demoMode, false);
    assert.equal(j.databaseConfigured, false);
    assert.equal(j.pesapalConfigured, false);
    assert.equal(j.mpesaConfirmed, false);
  });

  await test('Unconfigured POST /api/applications returns 503 (no fake success)', async () => {
    const r = await fetch(`${base}/api/applications`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(VALID_APP),
    });
    assert.equal(r.status, 503);
  });

  await test('Unconfigured POST /api/certificates/verify returns 503 service_unavailable', async () => {
    const r = await fetch(`${base}/api/certificates/verify`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ certificateNumber: 'LEAP-2025-TEST1' }),
    });
    assert.equal(r.status, 503);
    const j = await r.json();
    assert.equal(j.status, 'service_unavailable');
  });

  await test('Unconfigured GET /api/resources returns configured:false and 0 items', async () => {
    const r = await fetch(`${base}/api/resources`);
    assert.equal(r.status, 200);
    const j = await r.json();
    assert.equal(j.configured, false);
    assert.equal(j.total, 0);
    assert.deepEqual(j.resources, []);
  });
});

// 2. Full isolated functional workflow checks
await withServer({
  LEAP_TEST_STORE: 'memory',
  ENABLE_DEMO_MODE: 'true',
  APP_SECRET: 'test-only-signing-secret-0123456789',
  STAFF_API_TOKEN: 'test-only-staff-token',
  MPESA_INSTRUCTIONS_CONFIRMED: 'false',
}, async (base) => {
  await test('Validation rejects incomplete application payload (400)', async () => {
    const r = await fetch(`${base}/api/applications`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ firstName: 'A', email: 'bad' }),
    });
    assert.equal(r.status, 400);
    const j = await r.json();
    assert.equal(j.code, 'VALIDATION_ERROR');
    assert.ok(j.fieldErrors.email);
    assert.ok(j.fieldErrors.age18Confirmed);
  });

  let appRef = '';
  let appToken = '';
  await test('Creates valid application with server reference and access token (201)', async () => {
    const r = await fetch(`${base}/api/applications`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(VALID_APP),
    });
    assert.equal(r.status, 201);
    const j = await r.json();
    assert.equal(j.duplicate, false);
    assert.match(j.application.reference, /^LEAP-APP-/);
    assert.equal(j.application.applicationStatus, 'submitted');
    assert.equal(j.application.paymentStatus, 'not_started');
    assert.ok(j.accessToken);
    appRef = j.application.reference;
    appToken = j.accessToken;
  });

  await test('Duplicate submission with same idempotencyKey prevented (200 duplicate:true)', async () => {
    const r = await fetch(`${base}/api/applications`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(VALID_APP),
    });
    assert.equal(r.status, 200);
    const j = await r.json();
    assert.equal(j.duplicate, true);
    assert.equal(j.application.reference, appRef);
  });

  await test('Private application detail rejects missing (401) and wrong (403) token', async () => {
    const r1 = await fetch(`${base}/api/applications/${appRef}`);
    assert.equal(r1.status, 401);
    const r2 = await fetch(`${base}/api/applications/${appRef}`, { headers: { Authorization: 'Bearer wrong' } });
    assert.equal(r2.status, 403);
    const r3 = await fetch(`${base}/api/applications/${appRef}`, { headers: { Authorization: `Bearer ${appToken}` } });
    assert.equal(r3.status, 200);
  });

  await test('Manual M-Pesa report stores reported status, prevents duplicate code, requires staff auth to verify', async () => {
    const reportBody = {
      applicationReference: appRef,
      paidDate: '2026-12-28',
      confirmationCode: 'TESTMPESA123',
      amount: 120,
      currency: 'USD',
      accessToken: appToken,
    };
    const r1 = await fetch(`${base}/api/payments/report-mpesa`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(reportBody),
    });
    assert.equal(r1.status, 201);
    const j1 = await r1.json();
    assert.equal(j1.status, 'reported');

    const rDup = await fetch(`${base}/api/payments/report-mpesa`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(reportBody),
    });
    assert.equal(rDup.status, 409);

    const rUnauth = await fetch(`${base}/api/staff/mpesa-verify`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ paymentReference: j1.paymentReference, decision: 'verified' }),
    });
    assert.equal(rUnauth.status, 401);

    const rOk = await fetch(`${base}/api/staff/mpesa-verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer test-only-staff-token' },
      body: JSON.stringify({ paymentReference: j1.paymentReference, decision: 'verified', reason: 'Verified in test' }),
    });
    assert.equal(rOk.status, 200);
    const jOk = await rOk.json();
    assert.equal(jOk.status, 'verified');
    assert.match(jOk.receiptNumber, /^LEAP-RCP-/);

    // Receipt authorization enforced
    const rcNoAuth = await fetch(`${base}/api/receipts/${jOk.receiptNumber}`);
    assert.equal(rcNoAuth.status, 401);
    const rcOk = await fetch(`${base}/api/receipts/${jOk.receiptNumber}`, { headers: { Authorization: `Bearer ${appToken}` } });
    assert.equal(rcOk.status, 200);
    const rcJson = await rcOk.json();
    assert.equal(rcJson.receipt.status, 'verified');
    assert.equal(rcJson.receipt.amount, 120);
  });

  await test('Pesapal status mapping handles COMPLETED / FAILED / REVERSED / CANCELLED / PENDING', () => {
    assert.equal(mapPesapalStatus('COMPLETED', 1), 'verified');
    assert.equal(mapPesapalStatus('FAILED', 2), 'failed');
    assert.equal(mapPesapalStatus('REVERSED', 3), 'reversed');
    assert.equal(mapPesapalStatus('CANCELLED'), 'cancelled');
    assert.equal(mapPesapalStatus('PENDING', 0), 'pending');
  });

  await test('Pesapal failure issues NO receipt; retry & exact-amount verification succeed idempotently', async () => {
    const rApp = await fetch(`${base}/api/applications`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...VALID_APP, idempotencyKey: 'test-idem-002', email: 'retry@example.test', paymentPlanCode: 'instalments' }),
    });
    const { application: a2 } = await rApp.json();
    const rec = await getApplicationAuthorized(a2.reference, null).catch(() => null);
    assert.equal(rec, null); // token required

    const p1 = await createOrReusePaymentAttempt({
      application: { reference: a2.reference, firstName: 'Retry', lastName: 'User', email: 'retry@example.test', paymentPlanCode: 'instalments', paymentStatus: 'not_started' },
      method: 'pesapal_card',
      planCode: 'instalments',
    });
    await attachPesapalOrder(p1.reference, 'TRK-FAIL-001', 'https://cybqa.pesapal.com/mock');
    const failRes = await applyVerifiedPaymentStatus({
      orderTrackingId: 'TRK-FAIL-001',
      merchantReference: p1.reference,
      mappedStatus: 'failed',
      amount: 50,
      currency: 'USD',
      rawDescription: 'Insufficient funds',
      source: 'pesapal_callback',
      eventKey: 'ev-fail-1',
    });
    assert.equal(failRes.payment.status, 'failed');
    assert.equal(failRes.receipt, null);

    // Retry with underpaid amount must be rejected as failed
    const p2 = await createOrReusePaymentAttempt({
      application: { reference: a2.reference, firstName: 'Retry', lastName: 'User', email: 'retry@example.test', paymentPlanCode: 'instalments', paymentStatus: 'failed' },
      method: 'pesapal_card',
      planCode: 'instalments',
    });
    await attachPesapalOrder(p2.reference, 'TRK-SHORT-001', 'https://cybqa.pesapal.com/mock');
    const shortRes = await applyVerifiedPaymentStatus({
      orderTrackingId: 'TRK-SHORT-001',
      merchantReference: p2.reference,
      mappedStatus: 'verified',
      amount: 10,
      currency: 'USD',
      source: 'pesapal_ipn',
      eventKey: 'ev-short-1',
    });
    assert.equal(shortRes.payment.status, 'failed');
    assert.equal(shortRes.receipt, null);

    // Exact amount succeeds and duplicate event is idempotent
    const p3 = await createOrReusePaymentAttempt({
      application: { reference: a2.reference, firstName: 'Retry', lastName: 'User', email: 'retry@example.test', paymentPlanCode: 'instalments', paymentStatus: 'failed' },
      method: 'pesapal_mobile_money',
      planCode: 'instalments',
    });
    await attachPesapalOrder(p3.reference, 'TRK-OK-001', 'https://cybqa.pesapal.com/mock');
    const ok1 = await applyVerifiedPaymentStatus({
      orderTrackingId: 'TRK-OK-001',
      merchantReference: p3.reference,
      mappedStatus: 'verified',
      amount: 50,
      currency: 'USD',
      confirmationCode: 'PESAPAL-TEST-OK',
      source: 'pesapal_ipn',
      eventKey: 'ev-ok-1',
    });
    assert.equal(ok1.payment.status, 'verified');
    assert.equal(ok1.duplicate, false);
    const ok2 = await applyVerifiedPaymentStatus({
      orderTrackingId: 'TRK-OK-001',
      merchantReference: p3.reference,
      mappedStatus: 'verified',
      amount: 50,
      currency: 'USD',
      confirmationCode: 'PESAPAL-TEST-OK',
      source: 'pesapal_callback',
      eventKey: 'ev-ok-1',
    });
    assert.equal(ok2.duplicate, true);
  });

  await test('Certificate verification enforces valid/imported/withdrawn/not_found/invalid_format & number-only privacy', async () => {
    seedCertificateForTests(
      { certificateNumber: 'LEAP-TEST-VALID', holderName: 'Private Holder Name', recordType: 'standard', status: 'valid', cohortLabel: 'Test Cohort', completionDate: '2026-01-15' },
      { shareToken: 'SHARE-TOKEN-TEST-123', showHolderName: true, showCohort: false, showCompletionDate: true, active: true }
    );
    seedCertificateForTests({ certificateNumber: 'LEAP-TEST-IMP01', holderName: 'Imported Holder', recordType: 'imported', status: 'valid' });
    seedCertificateForTests({ certificateNumber: 'LEAP-TEST-WD001', holderName: 'Withdrawn Holder', recordType: 'standard', status: 'withdrawn' });

    const v1 = await (await fetch(`${base}/api/certificates/verify`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ certificateNumber: 'LEAP-TEST-VALID' }) })).json();
    assert.equal(v1.status, 'valid');
    assert.equal(v1.holderName, undefined); // Privacy: NEVER expose holder name on number-only check!

    const v2 = await (await fetch(`${base}/api/certificates/verify`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ certificateNumber: 'LEAP-TEST-IMP01' }) })).json();
    assert.equal(v2.status, 'imported');

    const v3 = await (await fetch(`${base}/api/certificates/verify`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ certificateNumber: 'LEAP-TEST-WD001' }) })).json();
    assert.equal(v3.status, 'withdrawn');

    const v4 = await (await fetch(`${base}/api/certificates/verify`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ certificateNumber: 'LEAP-DOES-NOT-EXIST' }) })).json();
    assert.equal(v4.status, 'not_found');

    const rBad = await fetch(`${base}/api/certificates/verify`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ certificateNumber: '!' }) });
    assert.equal(rBad.status, 400);

    const share = await (await fetch(`${base}/api/certificates/share/SHARE-TOKEN-TEST-123`)).json();
    assert.equal(share.status, 'valid');
    assert.equal(share.holderName, 'Private Holder Name');
    assert.equal(share.cohortLabel, undefined); // holder hid cohort
  });

  await test('Resources library enforces public-only filtering, search, and protected download redirects', async () => {
    const empty = await (await fetch(`${base}/api/resources`)).json();
    assert.equal(empty.total, 0);

    const unauth = await fetch(`${base}/api/staff/resources`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({}) });
    assert.equal(unauth.status, 401);

    const pub = await (await fetch(`${base}/api/staff/resources`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer test-only-staff-token' },
      body: JSON.stringify({
        title: 'Test Leadership Guide',
        description: 'Isolated automated test fixture description.',
        categorySlug: 'reading-lists',
        fileType: 'PDF',
        externalUrl: 'https://example.org/test-guide.pdf',
        accessLevel: 'public',
        publicationStatus: 'published',
      }),
    })).json();
    const priv = await (await fetch(`${base}/api/staff/resources`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer test-only-staff-token' },
      body: JSON.stringify({
        title: 'Private Cohort Chapter',
        description: 'Restricted participant resource fixture.',
        categorySlug: 'reading-lists',
        fileType: 'PDF',
        externalUrl: 'https://example.org/private.pdf',
        accessLevel: 'participant',
        publicationStatus: 'published',
      }),
    })).json();

    const listAll = await (await fetch(`${base}/api/resources`)).json();
    assert.equal(listAll.total, 1);
    assert.equal(listAll.resources[0].title, 'Test Leadership Guide');

    const listSearch = await (await fetch(`${base}/api/resources?q=nonexistent`)).json();
    assert.equal(listSearch.total, 0);

    const dlPub = await fetch(`${base}/api/resources/${pub.resource.id}/download`, { redirect: 'manual' });
    assert.equal(dlPub.status, 302);
    assert.equal(dlPub.headers.get('location'), 'https://example.org/test-guide.pdf');

    const dlPriv = await fetch(`${base}/api/resources/${priv.resource.id}/download`, { redirect: 'manual' });
    assert.equal(dlPriv.status, 404);
  });
});

const failed = results.filter((r) => !r.pass);
console.log(`\nSummary: ${results.length - failed.length}/${results.length} passed.`);
if (failed.length) process.exit(1);
