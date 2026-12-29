import { sendJson, getQuery, readJsonBody, handleError } from '../../../lib/http.js';
import { getApplicationAuthorized } from '../../../lib/store.js';
import { PAYMENT_PLANS } from '../../../lib/config.js';

export default async function handler(req, res) {
  if (req.method !== 'PATCH') return sendJson(res, 405, { error: 'Method not allowed.' });
  try {
    const q = getQuery(req);
    const auth = req.headers?.authorization || '';
    const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
    const app = await getApplicationAuthorized(q.reference || '', token);
    if (!app) return sendJson(res, 404, { error: 'Application not found.', code: 'NOT_FOUND' });
    const body = await readJsonBody(req);
    if (body.paymentPlanCode && !PAYMENT_PLANS[body.paymentPlanCode]) {
      return sendJson(res, 400, { error: 'Invalid payment plan.', code: 'VALIDATION_ERROR' });
    }
    if (body.paymentPlanCode && (app.paymentStatus || app.payment_status) !== 'verified') {
      app.paymentPlanCode = body.paymentPlanCode;
    }
    return sendJson(res, 200, { ok: true, reference: app.reference, paymentPlanCode: app.paymentPlanCode || app.payment_plan_code });
  } catch (err) {
    return handleError(res, err);
  }
}
