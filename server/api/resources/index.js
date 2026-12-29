import { sendJson, getQuery, handleError } from '../../../lib/http.js';
import { listPublicResources } from '../../../lib/store.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') return sendJson(res, 405, { error: 'Method not allowed.' });
  try {
    const q = getQuery(req);
    const result = await listPublicResources({
      category: q.category || 'all',
      q: q.q || '',
    });
    return sendJson(res, 200, result);
  } catch (err) {
    return handleError(res, err);
  }
}
