import { sendJson, getQuery, handleError } from '../../../lib/http.js';
import { getReceiptAuthorized } from '../../../lib/store.js';
import { PAYMENT_PLANS } from '../../../lib/config.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') return sendJson(res, 405, { error: 'Method not allowed.' });
  try {
    const q = getQuery(req);
    const ref = q.reference || '';
    const auth = req.headers?.authorization || '';
    const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : (q.token || '');
    const rc = await getReceiptAuthorized(ref, token);
    if (!rc) {
      return sendJson(res, 404, {
        error: 'No verified payment receipt was found for this reference.',
        code: 'RECEIPT_NOT_FOUND',
      });
    }
    const planCode = rc.planCode || rc.plan_code;
    const plan = PAYMENT_PLANS[planCode] || {};
    return sendJson(res, 200, {
      receipt: {
        receiptNumber: rc.receiptNumber || rc.receipt_number,
        applicationReference: rc.applicationReference || rc.application_reference,
        paymentReference: rc.paymentReference || rc.payment_reference,
        applicantName: rc.applicantName || rc.applicant_name,
        planCode,
        planName: rc.planName || plan.name || planCode,
        instalmentNumber: rc.instalmentNumber ?? rc.instalment_number ?? null,
        amount: (rc.amountCents ?? rc.amount_cents) / 100,
        remainingBalance: (rc.remainingBalanceCents ?? rc.remaining_balance_cents ?? 0) / 100,
        currency: rc.currency,
        paymentMethod: rc.paymentMethod || rc.payment_method,
        confirmationReference: rc.confirmationReference || rc.confirmation_reference,
        status: 'verified',
        issuedAt: rc.issuedAt || rc.issued_at,
        organisation: 'Lead Africa Network (LEAP Experience)',
        contactEmail: 'leap@lead-africa.com',
      },
    });
  } catch (err) {
    return handleError(res, err);
  }
}
