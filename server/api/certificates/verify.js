import { sendJson, readJsonBody, handleError } from '../../../lib/http.js';
import { validateCertificateReference } from '../../../lib/validation.js';
import { verifyCertificateNumber } from '../../../lib/store.js';
import { checkRateLimit, getClientIp } from '../../../lib/security.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return sendJson(res, 405, { error: 'Method not allowed.' });
  try {
    const ip = getClientIp(req);
    const rl = checkRateLimit(`cert:${ip}`, 20, 60_000);
    if (!rl.allowed) {
      return sendJson(
        res,
        429,
        { status: 'rate_limited', error: 'Too many verification attempts. Please wait a minute and try again.' },
        { 'Retry-After': String(rl.retryAfterSec) }
      );
    }

    const body = await readJsonBody(req);
    const check = validateCertificateReference(body.certificateNumber);
    if (!check.valid) {
      return sendJson(res, 400, {
        status: 'invalid_format',
        error: check.error,
      });
    }

    const result = await verifyCertificateNumber(check.normalized);
    return sendJson(res, 200, result);
  } catch (err) {
    if (err?.status === 503) {
      return sendJson(res, 503, {
        status: 'service_unavailable',
        error: 'Certificate verification is temporarily unavailable. Please try again later or email leap@lead-africa.com.',
      });
    }
    return handleError(res, err);
  }
}
