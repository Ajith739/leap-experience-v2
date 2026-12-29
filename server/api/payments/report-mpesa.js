import { sendJson, readJsonBody, handleError } from '../../../lib/http.js';
import { validateMpesaReport } from '../../../lib/validation.js';
import { getApplicationAuthorized, recordManualMpesaReport } from '../../../lib/store.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return sendJson(res, 405, { error: 'Method not allowed.' });
  try {
    const body = await readJsonBody(req);
    const check = validateMpesaReport(body);
    if (!check.valid) return sendJson(res, 400, { error: 'Please correct the M-Pesa report fields.', code: 'VALIDATION_ERROR', fieldErrors: check.errors });

    const auth = req.headers?.authorization || '';
    const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : (body.accessToken || '');
    const app = await getApplicationAuthorized(check.data.applicationReference, token);
    if (!app) return sendJson(res, 404, { error: 'Application not found.', code: 'NOT_FOUND' });

    const result = await recordManualMpesaReport({ application: app, reportData: check.data });
    return sendJson(res, 201, {
      status: 'reported',
      message: 'Reported — Awaiting Verification by the Lead Africa Network office.',
      paymentReference: result.payment.reference,
      confirmationCode: check.data.confirmationCode,
    });
  } catch (err) {
    return handleError(res, err);
  }
}
