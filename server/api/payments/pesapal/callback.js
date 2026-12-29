import { sendJson, getQuery, handleError } from '../../../../lib/http.js';
import { getPesapalTransactionStatus } from '../../../../lib/pesapal.js';
import { applyVerifiedPaymentStatus } from '../../../../lib/store.js';

/**
 * Pesapal Callback Handler — NEVER trusts query string alone as payment confirmation!
 * Always verifies directly with Pesapal API 3.0 GetTransactionStatus.
 */
export default async function handler(req, res) {
  if (req.method !== 'GET') return sendJson(res, 405, { error: 'Method not allowed.' });
  try {
    const q = getQuery(req);
    const orderTrackingId = q.OrderTrackingId || q.orderTrackingId || '';
    const merchantReference = q.OrderMerchantReference || q.merchantReference || '';
    if (!orderTrackingId) {
      return sendJson(res, 400, { error: 'Missing OrderTrackingId parameter.', code: 'MISSING_TRACKING_ID' });
    }

    let live;
    try {
      live = await getPesapalTransactionStatus(orderTrackingId);
    } catch {
      return sendJson(res, 503, {
        status: 'verification_unavailable',
        orderTrackingId,
        merchantReference,
        message: 'Could not verify payment status with Pesapal right now. Your payment has not been marked failed.',
      });
    }

    const result = await applyVerifiedPaymentStatus({
      orderTrackingId,
      merchantReference: live.merchantReference || merchantReference,
      mappedStatus: live.mappedStatus,
      amount: live.amount,
      currency: live.currency,
      confirmationCode: live.confirmationCode,
      paymentMethod: live.paymentMethod,
      rawDescription: live.description,
      source: 'pesapal_callback',
      eventKey: `cb:${orderTrackingId}:${live.mappedStatus}:${live.confirmationCode || ''}`,
    });

    return sendJson(res, 200, {
      duplicate: result.duplicate,
      status: result.payment?.status || live.mappedStatus,
      paymentReference: result.payment?.reference || merchantReference,
      receiptNumber: result.receipt?.receiptNumber || result.receipt?.receipt_number || null,
    });
  } catch (err) {
    return handleError(res, err);
  }
}
