import { sendJson, readJsonBody, handleError } from '../../../lib/http.js';
import { validateApplicationPayload } from '../../../lib/validation.js';
import { createApplication } from '../../../lib/store.js';
import { checkRateLimit, getClientIp, hashSecret } from '../../../lib/security.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return sendJson(res, 405, { error: 'Method not allowed.' });
  try {
    const ip = getClientIp(req);
    const rl = checkRateLimit(`apply:${ip}`, 15, 60_000);
    if (!rl.allowed) {
      return sendJson(res, 429, { error: 'Too many requests. Please wait and try again.', code: 'RATE_LIMITED' }, { 'Retry-After': String(rl.retryAfterSec) });
    }
    const body = await readJsonBody(req);
    const check = validateApplicationPayload(body);
    if (!check.valid) {
      return sendJson(res, 400, { error: 'Please correct the highlighted fields.', code: 'VALIDATION_ERROR', fieldErrors: check.errors });
    }
    const result = await createApplication(check.data, hashSecret(ip));
    if (result.duplicate) {
      return sendJson(res, 200, {
        duplicate: true,
        message: 'This application has already been received.',
        application: result.application,
      });
    }
    return sendJson(res, 201, {
      duplicate: false,
      message: 'Your application has been submitted for review by Lead Africa Network.',
      application: result.application,
      accessToken: result.accessToken,
    });
  } catch (err) {
    return handleError(res, err);
  }
}
