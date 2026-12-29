import { sendJson, getQuery, handleError } from '../../../lib/http.js';
import { getApplicationAuthorized, sanitiseApplicationForClient } from '../../../lib/store.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') return sendJson(res, 405, { error: 'Method not allowed.' });
  try {
    const q = getQuery(req);
    const reference = q.reference || '';
    const auth = req.headers?.authorization || '';
    const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : (q.token || '');
    const app = await getApplicationAuthorized(reference, token);
    if (!app) return sendJson(res, 404, { error: 'Application not found.', code: 'NOT_FOUND' });
    return sendJson(res, 200, { application: sanitiseApplicationForClient(app) });
  } catch (err) {
    return handleError(res, err);
  }
}
