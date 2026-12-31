import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import configHandler from './api/config.js';
import applicationsIndex from './api/applications/index.js';
import applicationsDetail from './api/applications/detail.js';
import applicationsDraft from './api/applications/draft.js';
import paymentsInitiate from './api/payments/initiate.js';
import paymentsStatus from './api/payments/status.js';
import paymentsReportMpesa from './api/payments/report-mpesa.js';
import pesapalCallback from './api/payments/pesapal/callback.js';
import pesapalIpn from './api/payments/pesapal/ipn.js';
import receiptsDetail from './api/receipts/detail.js';
import certificatesVerify from './api/certificates/verify.js';
import certificatesShare from './api/certificates/share.js';
import resourcesIndex from './api/resources/index.js';
import resourcesDownload from './api/resources/download.js';
import staffMpesaVerify from './api/staff/mpesa-verify.js';
import staffResources from './api/staff/resources.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.mp4': 'video/mp4',
  '.json': 'application/json',
  '.pdf': 'application/pdf',
};

export function createAppServer() {
  return http.createServer(async (req, res) => {
    const parsedUrl = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
    const pathname = decodeURIComponent(parsedUrl.pathname);
    req.query = Object.fromEntries(parsedUrl.searchParams.entries());

    // Security headers
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');

    // API routing matching vercel.json rewrites
    try {
      if (pathname === '/api/config') return await configHandler(req, res);
      if (pathname === '/api/applications') return await applicationsIndex(req, res);
      let m;
      if ((m = pathname.match(/^\/api\/applications\/([^/]+)\/draft$/))) {
        req.query.reference = decodeURIComponent(m[1]);
        return await applicationsDraft(req, res);
      }
      if ((m = pathname.match(/^\/api\/applications\/([^/]+)$/))) {
        req.query.reference = decodeURIComponent(m[1]);
        return await applicationsDetail(req, res);
      }
      if (pathname === '/api/payments/initiate') return await paymentsInitiate(req, res);
      if (pathname === '/api/payments/report-mpesa') return await paymentsReportMpesa(req, res);
      if (pathname === '/api/payments/pesapal/callback') return await pesapalCallback(req, res);
      if (pathname === '/api/payments/pesapal/ipn') return await pesapalIpn(req, res);
      if ((m = pathname.match(/^\/api\/payments\/([^/]+)\/status$/))) {
        req.query.reference = decodeURIComponent(m[1]);
        return await paymentsStatus(req, res);
      }
      if ((m = pathname.match(/^\/api\/receipts\/([^/]+)$/))) {
        req.query.reference = decodeURIComponent(m[1]);
        return await receiptsDetail(req, res);
      }
      if (pathname === '/api/certificates/verify') return await certificatesVerify(req, res);
      if ((m = pathname.match(/^\/api\/certificates\/share\/([^/]+)$/))) {
        req.query.token = decodeURIComponent(m[1]);
        return await certificatesShare(req, res);
      }
      if (pathname === '/api/resources') return await resourcesIndex(req, res);
      if ((m = pathname.match(/^\/api\/resources\/([^/]+)\/download$/))) {
        req.query.id = decodeURIComponent(m[1]);
        return await resourcesDownload(req, res);
      }
      if (pathname === '/api/staff/mpesa-verify') return await staffMpesaVerify(req, res);
      if (pathname === '/api/staff/resources') return await staffResources(req, res);
      if (pathname.startsWith('/api/')) {
        res.statusCode = 404;
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.end(JSON.stringify({ error: 'API route not found.' }));
        return;
      }
    } catch (err) {
      res.statusCode = 500;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.end(JSON.stringify({ error: 'Server error.' }));
      return;
    }

    // Block private files from static serving
    const lower = pathname.toLowerCase();
    if (lower.startsWith('/.') || lower.startsWith('/api/') || lower.startsWith('/lib/') || lower.startsWith('/db/') || lower.startsWith('/server/') || lower.startsWith('/tests/') || lower.includes('..')) {
      res.statusCode = 403;
      res.end('Forbidden');
      return;
    }

    const CLEAN_ROUTES = {
      '/register': 'register.html',
      '/sample-week': 'sample-week.html',
      '/free-resources': 'free-resources.html',
      '/check': 'check.html',
      '/privacy': 'privacy-policy.html',
      '/privacy-policy': 'privacy-policy.html',
      '/sign-in': 'sign-in.html',
      '/help': 'help.html',
      '/no-access': 'no-access.html',
      '/session-ended': 'session-ended.html',
      '/offline': 'offline.html',
      '/loading': 'loading.html',
      '/participant': 'participant/index.html',
      '/participant/': 'participant/index.html',
      '/participant/this-week': 'participant/index.html',
      '/participant/onboarding': 'participant/onboarding.html',
      '/participant/calendar': 'participant/calendar.html',
      '/participant/session': 'participant/session.html',
      '/participant/submission': 'participant/submission.html',
      '/participant/reflections': 'participant/reflections.html',
      '/participant/resources': 'participant/resources.html',
      '/participant/plan': 'participant/plan.html',
      '/participant/progress': 'participant/progress.html',
      '/participant/messages': 'participant/messages.html',
      '/participant/feedback': 'participant/feedback.html',
      '/participant/me': 'participant/me.html',
      '/participant/alumni': 'participant/alumni.html',
      '/staff': 'staff/dashboard.html',
      '/staff/': 'staff/dashboard.html',
      '/staff/dashboard': 'staff/dashboard.html',
      '/staff/queue': 'staff/queue.html',
      '/staff/attendance': 'staff/attendance.html',
      '/staff/review': 'staff/review.html',
      '/staff/registrations': 'staff/registrations.html',
      '/staff/cohorts': 'staff/cohorts.html',
      '/staff/alumni-import': 'staff/alumni-import.html',
      '/staff/reports': 'staff/reports.html',
    };
    const rel = pathname === '/' ? 'index.html' : (CLEAN_ROUTES[pathname] || pathname.replace(/^\/+/, ''));
    const filePath = path.resolve(ROOT, rel);
    if (!filePath.startsWith(ROOT) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
      res.statusCode = 404;
      res.end('Not found');
      return;
    }
    const ext = path.extname(filePath).toLowerCase();
    res.statusCode = 200;
    res.setHeader('Content-Type', MIME[ext] || 'application/octet-stream');
    fs.createReadStream(filePath).pipe(res);
  });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT || 4173);
  const server = createAppServer();
  server.listen(port, '127.0.0.1', () => {
    console.log(`LEAP Experience V2 server running at http://127.0.0.1:${port}`);
    console.log(`  Store mode: ${process.env.LEAP_TEST_STORE === 'memory' ? 'memory (isolated)' : (process.env.DATABASE_URL ? 'postgres' : 'unconfigured (truthful 503s)')}`);
    console.log(`  Demo mode:  ${process.env.ENABLE_DEMO_MODE === 'true'}`);
  });
}
