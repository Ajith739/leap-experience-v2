// Lightweight zero-dependency static file server for local frontend testing only.
// NOT a backend application — Vercel serves the exact same static files directly.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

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
  '.ics': 'text/calendar; charset=utf-8',
};

const CLEAN_ROUTES = {
  '/': 'index.html',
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

export function createStaticServer() {
  return http.createServer((req, res) => {
    const parsedUrl = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
    const pathname = decodeURIComponent(parsedUrl.pathname);

    if (pathname.includes('..') || pathname.toLowerCase().startsWith('/.')) {
      res.statusCode = 403;
      res.end('Forbidden');
      return;
    }

    const rel = CLEAN_ROUTES[pathname] || pathname.replace(/^\/+/, '');
    const filePath = path.resolve(ROOT, rel);
    if (!filePath.startsWith(ROOT) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
      res.statusCode = 404;
      res.setHeader('Content-Type', 'text/plain; charset=utf-8');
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
  const port = Number(process.env.PORT || 8080);
  const server = createStaticServer();
  server.listen(port, '127.0.0.1', () => {
    console.log(`LEAP Experience V2 static preview running at http://localhost:${port}/`);
  });
}
