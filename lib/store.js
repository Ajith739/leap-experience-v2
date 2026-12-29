import { getEnvConfig, PAYMENT_PLANS, RESOURCE_CATEGORIES } from './config.js';
import { generateReference, generateOpaqueToken, hashSecret, timingSafeEqualStr } from './security.js';

let pgPool = null;

// Strictly empty isolated in-memory store (activated ONLY when LEAP_TEST_STORE=memory)
const mem = {
  applications: new Map(), // ref -> record
  applicationsByIdem: new Map(),
  payments: new Map(), // ref -> record
  paymentsByTracking: new Map(),
  paymentAttempts: new Map(), // merchantRef -> record
  paymentEvents: new Set(),
  mpesaReports: new Map(), // code:currency -> record
  receipts: new Map(), // receiptNumber -> record
  receiptsByPaymentRef: new Map(),
  certificates: new Map(), // normalized certNumber -> record
  certificateShares: new Map(), // shareToken -> record
  resources: new Map(), // id -> record
  auditLogs: [],
};

export function resetMemoryStoreForTests() {
  mem.applications.clear();
  mem.applicationsByIdem.clear();
  mem.payments.clear();
  mem.paymentsByTracking.clear();
  mem.paymentAttempts.clear();
  mem.paymentEvents.clear();
  mem.mpesaReports.clear();
  mem.receipts.clear();
  mem.receiptsByPaymentRef.clear();
  mem.certificates.clear();
  mem.certificateShares.clear();
  mem.resources.clear();
  mem.auditLogs.length = 0;
}

function unavailableError(msg = 'Database service is not configured yet.') {
  return Object.assign(new Error(msg), { status: 503, code: 'SERVICE_UNAVAILABLE', publicMessage: true });
}

async function getPgPool() {
  if (!process.env.DATABASE_URL) throw unavailableError();
  if (!pgPool) {
    const { default: pg } = await import('pg');
    pgPool = new pg.Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: process.env.DATABASE_SSL === 'false' ? false : { rejectUnauthorized: false },
      max: 5,
    });
  }
  return pgPool;
}

export function getStoreMode() {
  const cfg = getEnvConfig();
  if (cfg.useMemoryStore) return 'memory';
  if (process.env.DATABASE_URL) return 'postgres';
  return 'unconfigured';
}

export async function createApplication(data, ipHash = null) {
  const mode = getStoreMode();
  if (mode === 'unconfigured') throw unavailableError('Online application storage is not configured yet.');

  const plan = PAYMENT_PLANS[data.paymentPlanCode];
  if (!plan) throw Object.assign(new Error('Invalid payment plan.'), { status: 400 });

  if (mode === 'memory') {
    if (data.idempotencyKey && mem.applicationsByIdem.has(data.idempotencyKey)) {
      const existingRef = mem.applicationsByIdem.get(data.idempotencyKey);
      const existing = mem.applications.get(existingRef);
      return { duplicate: true, application: sanitiseApplicationForClient(existing), accessToken: null };
    }
    const ref = generateReference('LEAP-APP');
    const accessToken = generateOpaqueToken(24);
    const now = new Date().toISOString();
    const record = {
      id: generateOpaqueToken(12),
      reference: ref,
      idempotencyKey: data.idempotencyKey || null,
      firstName: data.firstName,
      lastName: data.lastName,
      countryCode: data.countryCode,
      phoneNumber: data.phoneNumber,
      email: data.email,
      answers: { ...data.answers },
      consents: { ...data.consents, acceptedAt: now, ipHash },
      referee: { ...data.referee },
      paymentPlanCode: plan.code,
      amountDueNowCents: plan.amountDueNowCents,
      totalAmountCents: plan.totalAmountCents,
      currency: plan.currency,
      applicationStatus: 'submitted',
      paymentStatus: 'not_started',
      accessTokenHash: hashSecret(accessToken),
      submittedAt: now,
      createdAt: now,
      updatedAt: now,
    };
    mem.applications.set(ref, record);
    if (record.idempotencyKey) mem.applicationsByIdem.set(record.idempotencyKey, ref);
    mem.auditLogs.push({ action: 'application.submitted', entityType: 'application', entityReference: ref, at: now });
    return { duplicate: false, application: sanitiseApplicationForClient(record), accessToken };
  }

  // PostgreSQL path
  const pool = await getPgPool();
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    if (data.idempotencyKey) {
      const dup = await client.query('SELECT * FROM applications WHERE idempotency_key = $1', [data.idempotencyKey]);
      if (dup.rows[0]) {
        await client.query('COMMIT');
        return { duplicate: true, application: mapPgApplication(dup.rows[0], plan), accessToken: null };
      }
    }
    const ref = generateReference('LEAP-APP');
    const accessToken = generateOpaqueToken(24);
    const accessTokenHash = hashSecret(accessToken);
    const ins = await client.query(
      `INSERT INTO applications
        (reference, idempotency_key, first_name, last_name, country_code, phone_number, email,
         payment_plan_code, application_status, payment_status, access_token_hash, submitted_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,'submitted','not_started',$9,now())
       RETURNING *`,
      [ref, data.idempotencyKey || null, data.firstName, data.lastName, data.countryCode, data.phoneNumber, data.email, plan.code, accessTokenHash]
    );
    const appId = ins.rows[0].id;
    for (const [k, v] of Object.entries(data.answers)) {
      await client.query(
        'INSERT INTO application_answers (application_id, question_key, answer_text) VALUES ($1,$2,$3)',
        [appId, k, v]
      );
    }
    await client.query(
      `INSERT INTO application_consents
        (application_id, privacy_notice_version, privacy_accepted, data_processing_accepted, age_18_confirmed, ip_hash)
       VALUES ($1,$2,$3,$4,$5,$6)`,
      [appId, data.consents.privacyNoticeVersion, data.consents.privacyAccepted, data.consents.dataProcessingAccepted, data.consents.age18Confirmed, ipHash]
    );
    await client.query(
      `INSERT INTO referees (application_id, full_name, relationship_role, email, country_code, phone_number)
       VALUES ($1,$2,$3,$4,$5,$6)`,
      [appId, data.referee.fullName, data.referee.relationshipRole, data.referee.email, data.referee.countryCode, data.referee.phoneNumber]
    );
    // Create payment instalments schedule
    if (plan.instalmentCount === 1) {
      await client.query(
        `INSERT INTO payment_installments (application_id, instalment_number, label, currency, amount_cents, status, due_stage)
         VALUES ($1,1,'Full Payment','USD',$2,'due','At application')`,
        [appId, plan.totalAmountCents]
      );
    } else {
      const stages = ['At application (Module 1)', 'Before Module 2', 'Before Module 3'];
      for (let i = 1; i <= 3; i += 1) {
        await client.query(
          `INSERT INTO payment_installments (application_id, instalment_number, label, currency, amount_cents, status, due_stage)
           VALUES ($1,$2,$3,'USD',5000,'due',$4)`,
          [appId, i, `Instalment ${i} of 3`, stages[i - 1]]
        );
      }
    }
    await client.query(
      `INSERT INTO audit_logs (actor_role, action, entity_type, entity_reference)
       VALUES ('applicant','application.submitted','application',$1)`,
      [ref]
    );
    await client.query('COMMIT');
    return { duplicate: false, application: mapPgApplication(ins.rows[0], plan), accessToken };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

export async function getApplicationAuthorized(reference, accessToken) {
  const mode = getStoreMode();
  if (mode === 'unconfigured') throw unavailableError();
  if (!accessToken) throw Object.assign(new Error('Access token required.'), { status: 401 });

  if (mode === 'memory') {
    const rec = mem.applications.get(reference);
    if (!rec) return null;
    if (!timingSafeEqualStr(hashSecret(accessToken), rec.accessTokenHash)) {
      throw Object.assign(new Error('Unauthorised access to application.'), { status: 403 });
    }
    return rec;
  }
  const pool = await getPgPool();
  const r = await pool.query('SELECT * FROM applications WHERE reference = $1', [reference]);
  if (!r.rows[0]) return null;
  if (!timingSafeEqualStr(hashSecret(accessToken), r.rows[0].access_token_hash)) {
    throw Object.assign(new Error('Unauthorised access to application.'), { status: 403 });
  }
  return r.rows[0];
}

export function sanitiseApplicationForClient(rec) {
  const plan = PAYMENT_PLANS[rec.paymentPlanCode || rec.payment_plan_code];
  return {
    reference: rec.reference,
    applicantName: `${rec.firstName || rec.first_name} ${rec.lastName || rec.last_name}`.trim(),
    email: rec.email,
    paymentPlanCode: plan.code,
    paymentPlanName: plan.name,
    amountDueNowCents: plan.amountDueNowCents,
    totalAmountCents: plan.totalAmountCents,
    currency: plan.currency,
    applicationStatus: rec.applicationStatus || rec.application_status,
    paymentStatus: rec.paymentStatus || rec.payment_status,
    submittedAt: rec.submittedAt || rec.submitted_at,
  };
}

function mapPgApplication(row, plan) {
  return {
    reference: row.reference,
    applicantName: `${row.first_name} ${row.last_name}`.trim(),
    email: row.email,
    paymentPlanCode: plan.code,
    paymentPlanName: plan.name,
    amountDueNowCents: plan.amountDueNowCents,
    totalAmountCents: plan.totalAmountCents,
    currency: plan.currency,
    applicationStatus: row.application_status,
    paymentStatus: row.payment_status,
    submittedAt: row.submitted_at,
  };
}

export async function createOrReusePaymentAttempt({ application, method, planCode }) {
  const mode = getStoreMode();
  if (mode === 'unconfigured') throw unavailableError();
  const selectedPlan = PAYMENT_PLANS[planCode || application.paymentPlanCode || application.payment_plan_code];
  const appRef = application.reference;

  // Prevent charging twice if already verified
  if ((application.paymentStatus || application.payment_status) === 'verified') {
    throw Object.assign(new Error('This application payment has already been verified.'), { status: 409, code: 'ALREADY_VERIFIED' });
  }

  const now = new Date().toISOString();
  const merchantReference = generateReference('LEAP-PAY');
  const provider = method === 'manual_mpesa' ? 'manual_mpesa' : 'pesapal';

  if (mode === 'memory') {
    const rec = {
      id: generateOpaqueToken(12),
      reference: merchantReference,
      applicationReference: appRef,
      applicantName: `${application.firstName} ${application.lastName}`.trim(),
      applicantEmail: application.email,
      planCode: selectedPlan.code,
      instalmentNumber: selectedPlan.instalmentCount === 3 ? 1 : null,
      method,
      provider,
      currency: selectedPlan.currency,
      expectedAmountCents: selectedPlan.amountDueNowCents,
      verifiedAmountCents: null,
      status: 'pending',
      providerTrackingId: null,
      confirmationCode: null,
      failureReason: null,
      attempts: [{ attemptNumber: 1, merchantReference, status: 'initiated', createdAt: now }],
      createdAt: now,
      updatedAt: now,
      verifiedAt: null,
    };
    mem.payments.set(merchantReference, rec);
    mem.paymentAttempts.set(merchantReference, rec);
    application.paymentStatus = 'pending';
    application.paymentPlanCode = selectedPlan.code;
    application.updatedAt = now;
    return rec;
  }

  const pool = await getPgPool();
  const ins = await pool.query(
    `INSERT INTO payments
      (reference, application_id, plan_code, method, currency, expected_amount_cents, status, provider)
     VALUES ($1,$2,$3,$4,$5,$6,'pending',$7)
     RETURNING *`,
    [merchantReference, application.id, selectedPlan.code, method, selectedPlan.currency, selectedPlan.amountDueNowCents, provider]
  );
  await pool.query(
    `INSERT INTO payment_attempts (payment_id, attempt_number, merchant_reference, status)
     VALUES ($1,1,$2,'initiated')`,
    [ins.rows[0].id, merchantReference]
  );
  await pool.query(
    `UPDATE applications SET payment_status='pending', payment_plan_code=$1, updated_at=now() WHERE id=$2`,
    [selectedPlan.code, application.id]
  );
  return {
    ...ins.rows[0],
    reference: ins.rows[0].reference,
    applicationReference: appRef,
    expectedAmountCents: ins.rows[0].expected_amount_cents,
    planCode: ins.rows[0].plan_code,
  };
}

export async function attachPesapalOrder(paymentRef, orderTrackingId, redirectUrl) {
  const mode = getStoreMode();
  if (mode === 'memory') {
    const p = mem.payments.get(paymentRef);
    if (!p) return null;
    p.providerTrackingId = orderTrackingId;
    p.attempts[p.attempts.length - 1].orderTrackingId = orderTrackingId;
    p.attempts[p.attempts.length - 1].redirectUrl = redirectUrl;
    mem.paymentsByTracking.set(orderTrackingId, paymentRef);
    return p;
  }
  const pool = await getPgPool();
  await pool.query('UPDATE payments SET provider_tracking_id=$1, updated_at=now() WHERE reference=$2', [orderTrackingId, paymentRef]);
  await pool.query('UPDATE payment_attempts SET order_tracking_id=$1, redirect_url=$2, updated_at=now() WHERE merchant_reference=$3', [orderTrackingId, redirectUrl, paymentRef]);
  return true;
}

export async function applyVerifiedPaymentStatus({ orderTrackingId, merchantReference, mappedStatus, amount, currency, confirmationCode, paymentMethod, rawDescription, source, eventKey }) {
  const mode = getStoreMode();
  if (mode === 'unconfigured') throw unavailableError();
  const now = new Date().toISOString();

  if (mode === 'memory') {
    if (eventKey && mem.paymentEvents.has(eventKey)) {
      const ref = mem.paymentsByTracking.get(orderTrackingId) || merchantReference;
      return { duplicate: true, payment: mem.payments.get(ref) || null, receipt: mem.receiptsByPaymentRef.get(ref) || null };
    }
    const ref = mem.paymentsByTracking.get(orderTrackingId) || merchantReference;
    const p = mem.payments.get(ref);
    if (!p) return { duplicate: false, payment: null, receipt: null };

    // Verify amount & currency match server expectation before marking verified
    let finalStatus = mappedStatus;
    let failureReason = null;
    if (mappedStatus === 'verified') {
      const paidCents = amount != null ? Math.round(Number(amount) * 100) : null;
      if (currency && currency.toUpperCase() !== p.currency.toUpperCase()) {
        finalStatus = 'failed';
        failureReason = 'Currency mismatch during server verification.';
      } else if (paidCents != null && paidCents < p.expectedAmountCents) {
        finalStatus = 'failed';
        failureReason = 'Verified amount is less than the expected amount due.';
      }
    } else if (mappedStatus === 'failed') {
      failureReason = rawDescription || 'The payment provider reported that this payment could not be completed.';
    }

    p.status = finalStatus;
    p.confirmationCode = confirmationCode || p.confirmationCode;
    p.failureReason = failureReason;
    p.verifiedAmountCents = finalStatus === 'verified' ? p.expectedAmountCents : null;
    p.verifiedAt = finalStatus === 'verified' ? now : p.verifiedAt;
    p.updatedAt = now;
    if (eventKey) mem.paymentEvents.add(eventKey);

    const app = mem.applications.get(p.applicationReference);
    if (app) {
      app.paymentStatus = finalStatus === 'verification_unavailable' ? 'pending' : finalStatus;
      app.updatedAt = now;
    }

    let receipt = mem.receiptsByPaymentRef.get(p.reference) || null;
    if (finalStatus === 'verified' && !receipt && app) {
      const plan = PAYMENT_PLANS[p.planCode];
      const receiptNumber = generateReference('LEAP-RCP');
      receipt = {
        receiptNumber,
        paymentReference: p.reference,
        applicationReference: app.reference,
        applicantName: `${app.firstName} ${app.lastName}`.trim(),
        planCode: plan.code,
        planName: plan.name,
        instalmentNumber: p.instalmentNumber,
        amountCents: p.expectedAmountCents,
        remainingBalanceCents: Math.max(0, plan.totalAmountCents - p.expectedAmountCents),
        currency: p.currency,
        paymentMethod: paymentMethod || p.method,
        confirmationReference: p.confirmationCode || orderTrackingId || p.reference,
        status: 'verified',
        issuedAt: now,
        accessTokenHash: app.accessTokenHash,
      };
      mem.receipts.set(receiptNumber, receipt);
      mem.receiptsByPaymentRef.set(p.reference, receipt);
    }
    return { duplicate: false, payment: p, receipt };
  }

  // PostgreSQL idempotent update
  const pool = await getPgPool();
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    if (eventKey) {
      const ev = await client.query('SELECT id FROM payment_events WHERE event_key=$1', [eventKey]);
      if (ev.rows[0]) {
        await client.query('COMMIT');
        return { duplicate: true, payment: null, receipt: null };
      }
    }
    const pr = await client.query(
      'SELECT * FROM payments WHERE provider_tracking_id=$1 OR reference=$2 LIMIT 1 FOR UPDATE',
      [orderTrackingId || '', merchantReference || '']
    );
    const p = pr.rows[0];
    if (!p) {
      await client.query('COMMIT');
      return { duplicate: false, payment: null, receipt: null };
    }
    let finalStatus = mappedStatus;
    let failureReason = null;
    if (mappedStatus === 'verified') {
      const paidCents = amount != null ? Math.round(Number(amount) * 100) : null;
      if (currency && currency.toUpperCase() !== p.currency.toUpperCase()) {
        finalStatus = 'failed';
        failureReason = 'Currency mismatch during server verification.';
      } else if (paidCents != null && paidCents < p.expected_amount_cents) {
        finalStatus = 'failed';
        failureReason = 'Verified amount is less than the expected amount due.';
      }
    } else if (mappedStatus === 'failed') {
      failureReason = rawDescription || 'The payment provider reported that this payment could not be completed.';
    }

    await client.query(
      `UPDATE payments
       SET status=$1, confirmation_code=COALESCE($2, confirmation_code), failure_reason=$3,
           verified_amount_cents=CASE WHEN $1='verified' THEN expected_amount_cents ELSE verified_amount_cents END,
           verified_at=CASE WHEN $1='verified' AND verified_at IS NULL THEN now() ELSE verified_at END,
           updated_at=now()
       WHERE id=$4`,
      [finalStatus, confirmationCode || null, failureReason, p.id]
    );
    await client.query(
      `UPDATE applications SET payment_status=$1, updated_at=now() WHERE id=$2`,
      [finalStatus === 'verification_unavailable' ? 'pending' : finalStatus, p.application_id]
    );
    if (eventKey) {
      await client.query(
        `INSERT INTO payment_events (payment_id, event_key, source, provider_status, payload_sanitised)
         VALUES ($1,$2,$3,$4,$5::jsonb)`,
        [p.id, eventKey, source || 'reconciliation', rawDescription || finalStatus, JSON.stringify({ orderTrackingId, currency, amount })]
      );
    }

    let receipt = null;
    if (finalStatus === 'verified') {
      const existingR = await client.query('SELECT * FROM receipts WHERE payment_id=$1', [p.id]);
      if (existingR.rows[0]) {
        receipt = existingR.rows[0];
      } else {
        const appR = await client.query('SELECT * FROM applications WHERE id=$1', [p.application_id]);
        const app = appR.rows[0];
        const plan = PAYMENT_PLANS[p.plan_code];
        const receiptNumber = generateReference('LEAP-RCP');
        const insR = await client.query(
          `INSERT INTO receipts
            (receipt_number, payment_id, application_id, applicant_name, plan_code, instalment_number,
             amount_cents, remaining_balance_cents, currency, payment_method, confirmation_reference, access_token_hash)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) RETURNING *`,
          [
            receiptNumber, p.id, app.id, `${app.first_name} ${app.last_name}`.trim(),
            plan.code, plan.instalmentCount === 3 ? 1 : null,
            p.expected_amount_cents, Math.max(0, plan.totalAmountCents - p.expected_amount_cents),
            p.currency, paymentMethod || p.method, confirmationCode || orderTrackingId || p.reference,
            app.access_token_hash,
          ]
        );
        receipt = insR.rows[0];
      }
    }
    await client.query('COMMIT');
    return { duplicate: false, payment: { ...p, status: finalStatus, failureReason }, receipt };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

export async function recordManualMpesaReport({ application, reportData }) {
  const mode = getStoreMode();
  if (mode === 'unconfigured') throw unavailableError();
  const dedupeKey = `${reportData.confirmationCode}:${reportData.currency}`;
  const now = new Date().toISOString();

  if (mode === 'memory') {
    if (mem.mpesaReports.has(dedupeKey)) {
      throw Object.assign(new Error('This M-Pesa confirmation code has already been reported.'), { status: 409, code: 'DUPLICATE_CONFIRMATION_CODE' });
    }
    const payment = await createOrReusePaymentAttempt({ application, method: 'manual_mpesa', planCode: application.paymentPlanCode });
    payment.status = 'reported';
    payment.confirmationCode = reportData.confirmationCode;
    payment.currency = reportData.currency;
    application.paymentStatus = 'reported';
    const report = {
      id: generateOpaqueToken(10),
      paymentReference: payment.reference,
      applicationReference: application.reference,
      paidDate: reportData.paidDate,
      confirmationCode: reportData.confirmationCode,
      amountCents: reportData.amountCents,
      currency: reportData.currency,
      reviewStatus: 'reported',
      createdAt: now,
    };
    mem.mpesaReports.set(dedupeKey, report);
    mem.auditLogs.push({ action: 'mpesa.reported', entityType: 'payment', entityReference: payment.reference, at: now });
    return { payment, report };
  }

  const pool = await getPgPool();
  const dup = await pool.query(
    'SELECT id FROM manual_payment_reports WHERE confirmation_code=$1 AND currency=$2',
    [reportData.confirmationCode, reportData.currency]
  );
  if (dup.rows[0]) {
    throw Object.assign(new Error('This M-Pesa confirmation code has already been reported.'), { status: 409, code: 'DUPLICATE_CONFIRMATION_CODE' });
  }
  const payment = await createOrReusePaymentAttempt({ application, method: 'manual_mpesa', planCode: application.payment_plan_code });
  await pool.query("UPDATE payments SET status='reported', confirmation_code=$1, updated_at=now() WHERE reference=$2", [reportData.confirmationCode, payment.reference]);
  await pool.query("UPDATE applications SET payment_status='reported', updated_at=now() WHERE id=$1", [application.id]);
  const ins = await pool.query(
    `INSERT INTO manual_payment_reports (payment_id, application_id, paid_date, confirmation_code, amount_cents, currency, review_status)
     VALUES ($1,$2,$3,$4,$5,$6,'reported') RETURNING *`,
    [payment.id, application.id, reportData.paidDate, reportData.confirmationCode, reportData.amountCents, reportData.currency]
  );
  return { payment: { ...payment, status: 'reported' }, report: ins.rows[0] };
}

export async function reviewManualMpesaReport({ paymentReference, decision, reason }) {
  const mode = getStoreMode();
  if (mode === 'unconfigured') throw unavailableError();
  if (!['verified', 'rejected'].includes(decision)) {
    throw Object.assign(new Error('Decision must be verified or rejected.'), { status: 400 });
  }
  const mappedStatus = decision === 'verified' ? 'verified' : 'failed';
  return applyVerifiedPaymentStatus({
    orderTrackingId: null,
    merchantReference: paymentReference,
    mappedStatus,
    amount: null,
    currency: null,
    confirmationCode: null,
    paymentMethod: 'manual_mpesa',
    rawDescription: reason || (decision === 'verified' ? 'Verified by LAN office' : 'Rejected by LAN office'),
    source: 'staff_verification',
    eventKey: `staff:${paymentReference}:${decision}:${Date.now()}`,
  });
}

export async function getPaymentByReference(reference) {
  const mode = getStoreMode();
  if (mode === 'unconfigured') throw unavailableError();
  if (mode === 'memory') return mem.payments.get(reference) || null;
  const pool = await getPgPool();
  const r = await pool.query('SELECT * FROM payments WHERE reference=$1', [reference]);
  return r.rows[0] || null;
}

export async function getReceiptAuthorized(receiptOrPaymentRef, accessToken) {
  const mode = getStoreMode();
  if (mode === 'unconfigured') throw unavailableError();
  if (!accessToken) throw Object.assign(new Error('Authorisation required to view receipt.'), { status: 401 });
  const tokenHash = hashSecret(accessToken);

  if (mode === 'memory') {
    const rec = mem.receipts.get(receiptOrPaymentRef) || mem.receiptsByPaymentRef.get(receiptOrPaymentRef);
    if (!rec) return null;
    if (!timingSafeEqualStr(tokenHash, rec.accessTokenHash)) {
      throw Object.assign(new Error('Unauthorised access to receipt.'), { status: 403 });
    }
    return rec;
  }
  const pool = await getPgPool();
  const r = await pool.query(
    `SELECT rc.*, a.reference AS application_reference, p.reference AS payment_reference
     FROM receipts rc
     JOIN applications a ON a.id = rc.application_id
     JOIN payments p ON p.id = rc.payment_id
     WHERE rc.receipt_number = $1 OR p.reference = $1 LIMIT 1`,
    [receiptOrPaymentRef]
  );
  if (!r.rows[0]) return null;
  if (!timingSafeEqualStr(tokenHash, r.rows[0].access_token_hash)) {
    throw Object.assign(new Error('Unauthorised access to receipt.'), { status: 403 });
  }
  return r.rows[0];
}

export async function verifyCertificateNumber(normalizedRef) {
  const mode = getStoreMode();
  if (mode === 'unconfigured') throw unavailableError('Certificate verification service is temporarily unavailable.');

  if (mode === 'memory') {
    const cert = mem.certificates.get(normalizedRef);
    if (!cert) return { status: 'not_found' };
    if (cert.status === 'withdrawn') {
      return { status: 'withdrawn', certificateNumber: cert.certificateNumber, recordType: cert.recordType };
    }
    // Privacy rule: number-only lookup NEVER reveals holder name
    return {
      status: cert.recordType === 'imported' ? 'imported' : 'valid',
      certificateNumber: cert.certificateNumber,
      recordType: cert.recordType,
      issuedBy: 'Lead Africa Network',
      programme: 'Leadership Enrichment Accelerated Program (LEAP)',
    };
  }

  const pool = await getPgPool();
  const r = await pool.query(
    'SELECT certificate_number, record_type, status FROM certificates WHERE upper(certificate_number) = $1 LIMIT 1',
    [normalizedRef]
  );
  const cert = r.rows[0];
  if (!cert) return { status: 'not_found' };
  if (cert.status === 'withdrawn') {
    return { status: 'withdrawn', certificateNumber: cert.certificate_number, recordType: cert.record_type };
  }
  return {
    status: cert.record_type === 'imported' ? 'imported' : 'valid',
    certificateNumber: cert.certificate_number,
    recordType: cert.record_type,
    issuedBy: 'Lead Africa Network',
    programme: 'Leadership Enrichment Accelerated Program (LEAP)',
  };
}

export async function getCertificateByShareToken(shareToken) {
  const mode = getStoreMode();
  if (mode === 'unconfigured') throw unavailableError('Certificate verification service is temporarily unavailable.');

  if (mode === 'memory') {
    const share = mem.certificateShares.get(shareToken);
    if (!share || !share.active) return null;
    const cert = mem.certificates.get(share.certificateNumber);
    if (!cert) return null;
    return {
      status: cert.status === 'withdrawn' ? 'withdrawn' : (cert.recordType === 'imported' ? 'imported' : 'valid'),
      certificateNumber: cert.certificateNumber,
      recordType: cert.recordType,
      holderName: share.showHolderName ? cert.holderName : undefined,
      cohortLabel: share.showCohort ? cert.cohortLabel : undefined,
      completionDate: share.showCompletionDate ? cert.completionDate : undefined,
      issuedBy: 'Lead Africa Network',
    };
  }

  const pool = await getPgPool();
  const r = await pool.query(
    `SELECT c.certificate_number, c.holder_name, c.cohort_label, c.completion_date, c.record_type, c.status,
            s.show_holder_name, s.show_cohort, s.show_completion_date, s.active
     FROM certificate_sharing s
     JOIN certificates c ON c.id = s.certificate_id
     WHERE s.share_token = $1 LIMIT 1`,
    [shareToken]
  );
  const row = r.rows[0];
  if (!row || !row.active) return null;
  return {
    status: row.status === 'withdrawn' ? 'withdrawn' : (row.record_type === 'imported' ? 'imported' : 'valid'),
    certificateNumber: row.certificate_number,
    recordType: row.record_type,
    holderName: row.show_holder_name ? row.holder_name : undefined,
    cohortLabel: row.show_cohort ? row.cohort_label : undefined,
    completionDate: row.show_completion_date ? row.completion_date : undefined,
    issuedBy: 'Lead Africa Network',
  };
}

export async function listPublicResources({ category = 'all', q = '' } = {}) {
  const mode = getStoreMode();
  if (mode === 'unconfigured') {
    // Truthful empty response with serviceUnconfigured flag so UI explains availability honestly
    return { configured: false, categories: RESOURCE_CATEGORIES, total: 0, resources: [] };
  }
  const term = String(q || '').trim().toLowerCase();
  const cat = String(category || 'all').trim().toLowerCase();

  if (mode === 'memory') {
    const all = [...mem.resources.values()].filter(
      (r) => r.publicationStatus === 'published' && r.accessLevel === 'public'
    );
    const filtered = all.filter((r) => {
      if (cat && cat !== 'all' && r.categorySlug !== cat) return false;
      if (term) {
        const hay = `${r.title} ${r.description} ${r.speakerOrAuthor || ''}`.toLowerCase();
        if (!hay.includes(term)) return false;
      }
      return true;
    });
    return { configured: true, categories: RESOURCE_CATEGORIES, total: filtered.length, resources: filtered };
  }

  const pool = await getPgPool();
  const params = [];
  const where = ["publication_status = 'published'", "access_level = 'public'"];
  if (cat && cat !== 'all') {
    params.push(cat);
    where.push(`category_slug = $${params.length}`);
  }
  if (term) {
    params.push(`%${term}%`);
    where.push(`(lower(title) LIKE $${params.length} OR lower(description) LIKE $${params.length} OR lower(COALESCE(speaker_or_author,'')) LIKE $${params.length})`);
  }
  const r = await pool.query(
    `SELECT id, title, description, category_slug AS "categorySlug", speaker_or_author AS "speakerOrAuthor",
            published_date AS "publishedDate", file_type AS "fileType", file_size_bytes AS "fileSizeBytes",
            duration_seconds AS "durationSeconds", external_url AS "externalUrl", cover_image_url AS "coverImageUrl"
     FROM resources
     WHERE ${where.join(' AND ')}
     ORDER BY published_date DESC NULLS LAST, created_at DESC`,
    params
  );
  return { configured: true, categories: RESOURCE_CATEGORIES, total: r.rows.length, resources: r.rows };
}

export async function getPublicResourceById(id) {
  const mode = getStoreMode();
  if (mode === 'unconfigured') throw unavailableError();
  if (mode === 'memory') {
    const r = mem.resources.get(id);
    if (!r || r.publicationStatus !== 'published' || r.accessLevel !== 'public') return null;
    return r;
  }
  const pool = await getPgPool();
  const r = await pool.query(
    `SELECT id, title, file_type AS "fileType", external_url AS "externalUrl", access_level AS "accessLevel", publication_status AS "publicationStatus"
     FROM resources WHERE id=$1 LIMIT 1`,
    [id]
  );
  const row = r.rows[0];
  if (!row || row.publicationStatus !== 'published' || row.accessLevel !== 'public') return null;
  return row;
}

export async function createResourceRecord(data) {
  const mode = getStoreMode();
  if (mode === 'unconfigured') throw unavailableError();
  const id = generateOpaqueToken(10);
  const now = new Date().toISOString();
  if (mode === 'memory') {
    const rec = { id, ...data, createdAt: now, updatedAt: now };
    mem.resources.set(id, rec);
    return rec;
  }
  const pool = await getPgPool();
  const r = await pool.query(
    `INSERT INTO resources
      (title, description, category_slug, speaker_or_author, published_date, file_type,
       file_size_bytes, duration_seconds, external_url, cover_image_url, access_level, publication_status)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) RETURNING *`,
    [data.title, data.description, data.categorySlug, data.speakerOrAuthor, data.publishedDate, data.fileType,
     data.fileSizeBytes, data.durationSeconds, data.externalUrl, data.coverImageUrl, data.accessLevel, data.publicationStatus]
  );
  return r.rows[0];
}

// Test-only fixture helpers (NEVER imported by production API routes)
export function seedCertificateForTests(cert, share = null) {
  if (process.env.LEAP_TEST_STORE !== 'memory') {
    throw new Error('Test fixtures may only be seeded in isolated memory test store.');
  }
  const key = cert.certificateNumber.toUpperCase();
  mem.certificates.set(key, { ...cert, certificateNumber: key });
  if (share) {
    mem.certificateShares.set(share.shareToken, { ...share, certificateNumber: key });
  }
}
