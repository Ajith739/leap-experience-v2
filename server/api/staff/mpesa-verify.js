import { sendJson, readJsonBody, handleError } from '../../../lib/http.js';
import { requireStaffAuth } from '../../../lib/security.js';
import { reviewManualMpesaReport } from '../../../lib/store.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return sendJson(res, 405, { error: 'Method not allowed.' });
  const auth = requireStaffAuth(req);
  if (!auth.ok) return sendJson(res, auth.status, { error: auth.error });
  try {
    const body = await readJsonBody(req);
    const result = await reviewManualMpesaReport({
      paymentReference: String(body.paymentReference || '').trim(),
      decision: String(body.decision || '').trim(),
      reason: String(body.reason || '').trim(),
    });
    if (!result.payment) return sendJson(res, 404, { error: 'Payment record not found.' });
    return sendJson(res, 200, {
      status: result.payment.status,
      paymentReference: result.payment.reference,
      receiptNumber: result.receipt?.receiptNumber || result.receipt?.receipt_number || null,
    });
  } catch (err) {
    return handleError(res, err);
  }
}
