import { sendJson, readJsonBody, getQuery, handleError } from '../../../../lib/http.js';
import { getPesapalTransactionStatus } from '../../../../lib/pesapal.js';
import { applyVerifiedPaymentStatus } from '../../../../lib/store.js';

/**
 * Pesapal IPN Endpoint (POST or GET per registered IPN type).
 * Always retrieves transaction status server-to-server from Pesapal API 3.0.
 * Idempotent: duplicate notifications will not create duplicate payments or receipts.
 */
export default async function handler(req, res) {
  if (req.method !== 'POST' && req.method !== 'GET') {
    return sendJson(res, 405, { error: 'Method not allowed.' });
  }
  try {
    const q = getQuery(req);
    const body = req.method === 'POST' ? await readJsonBody(req).catch(() => ({})) : {};
    const orderTrackingId = body.OrderTrackingId || q.OrderTrackingId || '';
    const merchantReference = body.OrderMerchantReference || q.OrderMerchantReference || '';
    const notificationType = body.OrderNotificationType || q.OrderNotificationType || 'IPNCHANGE';

    if (!orderTrackingId) {
      return sendJson(res, 400, { error: 'Missing OrderTrackingId.', status: 400 });
    }

    let live;
    try {
      live = await getPesapalTransactionStatus(orderTrackingId);
    } catch {
      return sendJson(res, 503, {
        orderNotificationType: notificationType,
        orderTrackingId,
        orderMerchantReference: merchantReference,
        status: 500,
      });
    }

    await applyVerifiedPaymentStatus({
      orderTrackingId,
      merchantReference: live.merchantReference || merchantReference,
      mappedStatus: live.mappedStatus,
      amount: live.amount,
      currency: live.currency,
      confirmationCode: live.confirmationCode,
      paymentMethod: live.paymentMethod,
      rawDescription: live.description,
      source: 'pesapal_ipn',
      eventKey: `ipn:${orderTrackingId}:${live.mappedStatus}:${live.confirmationCode || ''}`,
    });

    // Official Pesapal IPN acknowledgement payload
    return sendJson(res, 200, {
      orderNotificationType: notificationType,
      orderTrackingId,
      orderMerchantReference: live.merchantReference || merchantReference,
      status: 200,
    });
  } catch (err) {
    return handleError(res, err);
  }
}
