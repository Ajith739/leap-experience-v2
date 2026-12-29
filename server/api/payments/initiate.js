import { sendJson, readJsonBody, handleError } from '../../../lib/http.js';
import { validatePaymentInitiation } from '../../../lib/validation.js';
import { getApplicationAuthorized, createOrReusePaymentAttempt, attachPesapalOrder } from '../../../lib/store.js';
import { submitPesapalOrder } from '../../../lib/pesapal.js';
import { getEnvConfig, PAYMENT_PLANS } from '../../../lib/config.js';
import { checkRateLimit, getClientIp } from '../../../lib/security.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return sendJson(res, 405, { error: 'Method not allowed.' });
  try {
    const rl = checkRateLimit(`pay-init:${getClientIp(req)}`, 15, 60_000);
    if (!rl.allowed) return sendJson(res, 429, { error: 'Too many payment attempts. Please wait briefly.', code: 'RATE_LIMITED' });

    const body = await readJsonBody(req);
    const check = validatePaymentInitiation(body);
    if (!check.valid) return sendJson(res, 400, { error: 'Invalid payment request.', code: 'VALIDATION_ERROR', fieldErrors: check.errors });

    const auth = req.headers?.authorization || '';
    const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : (body.accessToken || '');
    const app = await getApplicationAuthorized(check.data.applicationReference, token);
    if (!app) return sendJson(res, 404, { error: 'Application not found.', code: 'NOT_FOUND' });

    const plan = PAYMENT_PLANS[check.data.planCode || app.paymentPlanCode || app.payment_plan_code];
    if (check.data.method === 'manual_mpesa') {
      const cfg = getEnvConfig();
      if (!cfg.mpesa.confirmed) {
        return sendJson(res, 503, {
          error: 'Manual M-Pesa till instructions are pending confirmation by Lead Africa Network.',
          code: 'MPESA_DETAILS_UNCONFIRMED',
        });
      }
      return sendJson(res, 200, {
        status: 'instructions_ready',
        method: 'manual_mpesa',
        tillNumber: cfg.mpesa.tillNumber,
        tillName: cfg.mpesa.tillName,
        amount: plan.amountDueNowCents / 100,
        currency: plan.currency,
        applicationReference: app.reference,
      });
    }

    const cfg = getEnvConfig();
    if (!cfg.pesapal.configured) {
      return sendJson(res, 503, {
        error: 'Pesapal merchant credentials are not configured yet. Your application has been saved safely.',
        code: 'PESAPAL_UNCONFIGURED',
        applicationReference: app.reference,
        planCode: plan.code,
        amount: plan.amountDueNowCents / 100,
        currency: plan.currency,
      });
    }

    const payment = await createOrReusePaymentAttempt({ application: app, method: check.data.method, planCode: plan.code });
    const order = await submitPesapalOrder({
      merchantReference: payment.reference,
      currency: payment.currency,
      amount: payment.expectedAmountCents / 100,
      description: `LEAP ${plan.name} (${app.reference})`,
      callbackUrl: cfg.pesapal.callbackUrl || `${cfg.appBaseUrl}/register.html?paymentRef=${encodeURIComponent(payment.reference)}`,
      billingAddress: {
        email: app.email,
        phone: `${app.countryCode || app.country_code || ''}${app.phoneNumber || app.phone_number || ''}`,
        firstName: app.firstName || app.first_name || '',
        lastName: app.lastName || app.last_name || '',
      },
    });
    await attachPesapalOrder(payment.reference, order.orderTrackingId, order.redirectUrl);

    return sendJson(res, 200, {
      status: 'redirect_ready',
      paymentReference: payment.reference,
      orderTrackingId: order.orderTrackingId,
      redirectUrl: order.redirectUrl,
      amount: payment.expectedAmountCents / 100,
      currency: payment.currency,
    });
  } catch (err) {
    return handleError(res, err);
  }
}
