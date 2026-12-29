import { sendJson, getQuery, handleError } from '../../../lib/http.js';
import { getPaymentByReference, getApplicationAuthorized, applyVerifiedPaymentStatus } from '../../../lib/store.js';
import { getPesapalTransactionStatus } from '../../../lib/pesapal.js';
import { getEnvConfig } from '../../../lib/config.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') return sendJson(res, 405, { error: 'Method not allowed.' });
  try {
    const q = getQuery(req);
    const payment = await getPaymentByReference(q.reference || '');
    if (!payment) return sendJson(res, 404, { error: 'Payment record not found.', code: 'NOT_FOUND' });

    const auth = req.headers?.authorization || '';
    const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : (q.token || '');
    const appRef = payment.applicationReference || payment.application_id;
    if (payment.applicationReference) {
      await getApplicationAuthorized(appRef, token);
    }

    // Reconcile live with Pesapal when tracking ID exists and payment is still pending
    const trackingId = payment.providerTrackingId || payment.provider_tracking_id;
    if (payment.status === 'pending' && trackingId && getEnvConfig().pesapal.configured) {
      try {
        const live = await getPesapalTransactionStatus(trackingId);
        const updated = await applyVerifiedPaymentStatus({
          orderTrackingId: trackingId,
          merchantReference: payment.reference,
          mappedStatus: live.mappedStatus,
          amount: live.amount,
          currency: live.currency,
          confirmationCode: live.confirmationCode,
          paymentMethod: live.paymentMethod,
          rawDescription: live.description,
          source: 'reconciliation',
          eventKey: `reconcile:${trackingId}:${live.mappedStatus}:${live.confirmationCode || ''}`,
        });
        return sendJson(res, 200, {
          payment: updated.payment || payment,
          receiptNumber: updated.receipt?.receiptNumber || updated.receipt?.receipt_number || null,
        });
      } catch {
        return sendJson(res, 200, {
          payment: { ...payment, status: 'verification_unavailable' },
          receiptNumber: null,
          message: 'Verification is temporarily unavailable. Your payment status has not been marked failed.',
        });
      }
    }

    return sendJson(res, 200, {
      payment: {
        reference: payment.reference,
        status: payment.status,
        currency: payment.currency,
        amount: (payment.expectedAmountCents ?? payment.expected_amount_cents) / 100,
        method: payment.method,
        confirmationCode: payment.confirmationCode || payment.confirmation_code || null,
        failureReason: payment.failureReason || payment.failure_reason || null,
      },
    });
  } catch (err) {
    return handleError(res, err);
  }
}
