import { sendJson, readJsonBody, handleError } from '../../../lib/http.js';
import { requireStaffAuth } from '../../../lib/security.js';
import { validateResourceCreate } from '../../../lib/validation.js';
import { createResourceRecord } from '../../../lib/store.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return sendJson(res, 405, { error: 'Method not allowed.' });
  const auth = requireStaffAuth(req);
  if (!auth.ok) return sendJson(res, auth.status, { error: auth.error });
  try {
    const body = await readJsonBody(req);
    const check = validateResourceCreate(body);
    if (!check.valid) return sendJson(res, 400, { error: 'Invalid resource record.', fieldErrors: check.errors });
    const record = await createResourceRecord(check.data);
    return sendJson(res, 201, { resource: record });
  } catch (err) {
    return handleError(res, err);
  }
}
