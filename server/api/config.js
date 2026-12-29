import { getEnvConfig, PAYMENT_PLANS, RESOURCE_CATEGORIES } from '../../lib/config.js';
import { getStoreMode } from '../../lib/store.js';
import { sendJson } from '../../lib/http.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') return sendJson(res, 405, { error: 'Method not allowed.' });
  const cfg = getEnvConfig();
  return sendJson(res, 200, {
    demoMode: cfg.demoMode,
    storeMode: getStoreMode(),
    databaseConfigured: cfg.hasDatabase,
    pesapalConfigured: cfg.pesapal.configured,
    pesapalEnv: cfg.pesapal.env,
    mpesaConfirmed: cfg.mpesa.confirmed,
    mpesaTillNumber: cfg.mpesa.tillNumber || null,
    mpesaTillName: cfg.mpesa.tillName || null,
    emailConfigured: cfg.email.configured,
    paymentPlans: Object.values(PAYMENT_PLANS),
    resourceCategories: RESOURCE_CATEGORIES,
  });
}
