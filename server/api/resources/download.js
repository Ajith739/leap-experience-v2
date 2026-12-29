import { sendJson, getQuery, handleError } from '../../../lib/http.js';
import { getPublicResourceById } from '../../../lib/store.js';
import { isSafeHttpUrl } from '../../../lib/security.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') return sendJson(res, 405, { error: 'Method not allowed.' });
  try {
    const q = getQuery(req);
    const id = String(q.id || '').trim();
    if (!id) return sendJson(res, 400, { error: 'Resource ID is required.' });
    const resource = await getPublicResourceById(id);
    if (!resource) {
      return sendJson(res, 404, { error: 'Resource not found or not publicly available.' });
    }
    const targetUrl = resource.externalUrl || '';
    if (!isSafeHttpUrl(targetUrl)) {
      return sendJson(res, 404, { error: 'No approved file link is attached to this resource.' });
    }
    res.statusCode = 302;
    res.setHeader('Location', targetUrl);
    res.setHeader('Cache-Control', 'no-store');
    res.end();
  } catch (err) {
    return handleError(res, err);
  }
}
