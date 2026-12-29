import crypto from 'node:crypto';
import { getEnvConfig } from './config.js';

const rateBuckets = new Map();

export function generateReference(prefix) {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const rand = crypto.randomBytes(4).toString('hex').toUpperCase();
  return `${prefix}-${datePart}-${rand}`;
}

export function generateOpaqueToken(bytes = 24) {
  return crypto.randomBytes(bytes).toString('base64url');
}

export function hashSecret(value) {
  const cfg = getEnvConfig();
  const pepper = cfg.appSecret || 'unconfigured-local-only-pepper';
  return crypto.createHmac('sha256', pepper).update(String(value || '')).digest('hex');
}

export function timingSafeEqualStr(a, b) {
  const bufA = Buffer.from(String(a || ''));
  const bufB = Buffer.from(String(b || ''));
  if (bufA.length !== bufB.length || bufA.length === 0) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function sanitiseText(value, maxLen = 4000) {
  if (typeof value !== 'string') return '';
  return value.replace(/\u0000/g, '').trim().slice(0, maxLen);
}

export function isSafeHttpUrl(url) {
  if (typeof url !== 'string' || !url.trim()) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function checkRateLimit(bucketKey, maxRequests = 20, windowMs = 60_000) {
  const now = Date.now();
  const entry = rateBuckets.get(bucketKey);
  if (!entry || now - entry.windowStart >= windowMs) {
    rateBuckets.set(bucketKey, { windowStart: now, count: 1 });
    return { allowed: true, remaining: maxRequests - 1, retryAfterSec: 0 };
  }
  entry.count += 1;
  if (entry.count > maxRequests) {
    const retryAfterSec = Math.max(1, Math.ceil((windowMs - (now - entry.windowStart)) / 1000));
    return { allowed: false, remaining: 0, retryAfterSec };
  }
  return { allowed: true, remaining: maxRequests - entry.count, retryAfterSec: 0 };
}

export function resetRateLimitsForTests() {
  rateBuckets.clear();
}

export function getClientIp(req) {
  const fwd = req.headers?.['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.length > 0) return fwd.split(',')[0].trim();
  return req.socket?.remoteAddress || 'unknown';
}

export function requireStaffAuth(req) {
  const cfg = getEnvConfig();
  if (!cfg.staffToken) {
    return { ok: false, status: 503, error: 'Staff authentication is not configured.' };
  }
  const header = req.headers?.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  if (!timingSafeEqualStr(token, cfg.staffToken)) {
    return { ok: false, status: 401, error: 'Unauthorised staff request.' };
  }
  return { ok: true };
}
