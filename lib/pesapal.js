import { getEnvConfig } from './config.js';

let cachedToken = null;
let cachedExpiryMs = 0;

/**
 * Official Pesapal API 3.0 Status Mapping
 * Docs: https://developer.pesapal.com/api/transaction-status/
 */
export function mapPesapalStatus(statusDescription = '', statusCode = null) {
  const desc = String(statusDescription || '').trim().toUpperCase();
  if (desc === 'COMPLETED' || Number(statusCode) === 1) return 'verified';
  if (desc === 'FAILED' || desc === 'INVALID' || Number(statusCode) === 2) return 'failed';
  if (desc === 'REVERSED' || Number(statusCode) === 3) return 'reversed';
  if (desc === 'CANCELLED' || desc === 'CANCELED') return 'cancelled';
  return 'pending';
}

export async function requestPesapalToken() {
  const { pesapal } = getEnvConfig();
  if (!pesapal.consumerKey || !pesapal.consumerSecret) {
    throw Object.assign(new Error('Pesapal credentials are not configured.'), { status: 503, code: 'PESAPAL_UNCONFIGURED' });
  }

  if (cachedToken && Date.now() < cachedExpiryMs - 30_000) {
    return cachedToken;
  }

  const res = await fetch(`${pesapal.baseUrl}/api/Auth/RequestToken`, {
    method: 'POST',
    headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
    body: JSON.stringify({
      consumer_key: pesapal.consumerKey,
      consumer_secret: pesapal.consumerSecret,
    }),
  });

  if (!res.ok) {
    throw Object.assign(new Error(`Pesapal auth failed with HTTP ${res.status}`), { status: 502, code: 'PESAPAL_AUTH_FAILED' });
  }
  const json = await res.json();
  if (!json.token || json.error) {
    throw Object.assign(new Error(json.error?.message || json.message || 'Pesapal auth returned no token.'), { status: 502, code: 'PESAPAL_AUTH_ERROR' });
  }

  cachedToken = json.token;
  cachedExpiryMs = json.expiryDate ? Date.parse(json.expiryDate) : Date.now() + 4 * 60_000;
  return cachedToken;
}

export async function registerPesapalIpn(url, notificationType = 'POST') {
  const { pesapal } = getEnvConfig();
  const token = await requestPesapalToken();
  const res = await fetch(`${pesapal.baseUrl}/api/URLSetup/RegisterIPN`, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      url,
      ipn_notification_type: notificationType,
    }),
  });
  if (!res.ok) {
    throw Object.assign(new Error(`Pesapal RegisterIPN failed with HTTP ${res.status}`), { status: 502 });
  }
  return res.json();
}

export async function submitPesapalOrder({
  merchantReference,
  currency,
  amount,
  description,
  callbackUrl,
  billingAddress,
}) {
  const { pesapal } = getEnvConfig();
  if (!pesapal.ipnId) {
    throw Object.assign(new Error('PESAPAL_IPN_ID is not configured.'), { status: 503, code: 'PESAPAL_IPN_UNCONFIGURED' });
  }
  const token = await requestPesapalToken();
  const payload = {
    id: merchantReference,
    currency,
    amount: Number(amount),
    description: String(description || 'LEAP Experience Programme Fee').slice(0, 100),
    callback_url: callbackUrl || pesapal.callbackUrl,
    notification_id: pesapal.ipnId,
    billing_address: {
      email_address: billingAddress.email,
      phone_number: billingAddress.phone || '',
      country_code: billingAddress.countryIso || '',
      first_name: billingAddress.firstName || '',
      last_name: billingAddress.lastName || '',
    },
  };

  const res = await fetch(`${pesapal.baseUrl}/api/Transactions/SubmitOrderRequest`, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw Object.assign(new Error(`Pesapal SubmitOrderRequest failed with HTTP ${res.status}`), { status: 502, code: 'PESAPAL_ORDER_FAILED' });
  }
  const json = await res.json();
  if (json.error || !json.order_tracking_id || !json.redirect_url) {
    throw Object.assign(new Error(json.error?.message || json.message || 'Pesapal order creation failed.'), { status: 502, code: 'PESAPAL_ORDER_ERROR' });
  }
  return {
    orderTrackingId: json.order_tracking_id,
    merchantReference: json.merchant_reference || merchantReference,
    redirectUrl: json.redirect_url,
  };
}

export async function getPesapalTransactionStatus(orderTrackingId) {
  const { pesapal } = getEnvConfig();
  const token = await requestPesapalToken();
  const url = `${pesapal.baseUrl}/api/Transactions/GetTransactionStatus?orderTrackingId=${encodeURIComponent(orderTrackingId)}`;
  const res = await fetch(url, {
    method: 'GET',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
  });
  if (!res.ok) {
    throw Object.assign(new Error(`Pesapal GetTransactionStatus failed with HTTP ${res.status}`), { status: 502, code: 'PESAPAL_STATUS_FAILED' });
  }
  const json = await res.json();
  return {
    rawStatusDescription: json.payment_status_description || '',
    statusCode: json.status_code ?? null,
    mappedStatus: mapPesapalStatus(json.payment_status_description, json.status_code),
    amount: json.amount != null ? Number(json.amount) : null,
    currency: json.currency ? String(json.currency).toUpperCase() : null,
    confirmationCode: json.confirmation_code || null,
    paymentMethod: json.payment_method || null,
    merchantReference: json.merchant_reference || null,
    description: json.description || json.message || '',
    createdDate: json.created_date || null,
    paymentAccountMasked: json.payment_account || null,
  };
}
