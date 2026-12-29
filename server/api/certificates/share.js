import { sendJson, getQuery, handleError } from '../../../lib/http.js';
import { getCertificateByShareToken } from '../../../lib/store.js';
import { checkRateLimit, getClientIp } from '../../../lib/security.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') return sendJson(res, 405, { error: 'Method not allowed.' });
  try {
    const rl = checkRateLimit(`cert-share:${getClientIp(req)}`, 30, 60_000);
    if (!rl.allowed) return sendJson(res, 429, { status: 'rate_limited', error: 'Too many requests.' });

    const q = getQuery(req);
    const token = String(q.token || '').trim();
    if (!token || token.length < 8) {
      return sendJson(res, 400, { status: 'invalid_format', error: 'Invalid certificate sharing link.' });
    }
    const result = await getCertificateByShareToken(token);
    if (!result) return sendJson(res, 404, { status: 'not_found', error: 'Shared certificate link was not found or has been revoked.' });
    return sendJson(res, 200, result);
  } catch (err) {
    if (err?.status === 503) {
      return sendJson(res, 503, { status: 'service_unavailable', error: 'Certificate verification is temporarily unavailable.' });
    }
    return handleError(res, err);
  }
}
