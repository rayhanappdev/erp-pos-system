'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');

const router = require('./routes/router');
const { requireAuth, requireRole } = require('./middleware/auth');
const { validateBody } = require('./middleware/validate');
const { logger } = require('./middleware/logger');
const { sendError } = require('./utils/response');
const { HttpError, badRequest, notFound } = require('./utils/httpError');

const FRONTEND_DIR = path.join(__dirname, '..', '..', 'frontend');
const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
};

function setCors(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > 1024 * 1024) reject(badRequest('Request body too large'));
      else chunks.push(chunk);
    });
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8');
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(badRequest('Request body must be valid JSON'));
      }
    });
    req.on('error', reject);
  });
}

function serveStatic(req, res, pathname) {
  const relative = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
  const filePath = path.normalize(path.join(FRONTEND_DIR, relative));
  if (!filePath.startsWith(FRONTEND_DIR)) throw notFound('Not found');

  const tryServe = (candidate) => {
    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
      const type = MIME_TYPES[path.extname(candidate).toLowerCase()] || 'application/octet-stream';
      res.writeHead(200, { 'Content-Type': type });
      fs.createReadStream(candidate).pipe(res);
      return true;
    }
    return false;
  };

  if (tryServe(filePath)) return;
  // SPA fallback: unknown non-API GETs get the app shell.
  if (tryServe(path.join(FRONTEND_DIR, 'index.html'))) return;
  throw notFound('Not found');
}

async function handleRequest(req, res) {
  setCors(res);
  logger(req, res);
  try {
    if (req.method === 'OPTIONS') {
      res.writeHead(204);
      return res.end();
    }

    const url = new URL(req.url, 'http://localhost');
    const pathname = url.pathname.replace(/\/+$/, '') || '/';
    req.query = Object.fromEntries(url.searchParams.entries());
    req.params = {};
    req.body = {};

    if (!pathname.startsWith('/api/') && pathname !== '/api') {
      if (req.method !== 'GET') throw notFound('Not found');
      return serveStatic(req, res, pathname);
    }

    const matched = router.match(req.method, pathname);
    if (!matched) throw notFound(`Route not found: ${req.method} ${pathname}`);
    req.params = matched.params;

    if (matched.route.auth) requireAuth(req);
    if (matched.route.roles) requireRole(req, matched.route.roles);
    if (['POST', 'PUT', 'PATCH'].includes(req.method)) {
      req.body = await readJsonBody(req);
      validateBody(req);
    }

    return matched.route.handler(req, res);
  } catch (error) {
    if (res.headersSent) return res.end();
    if (error instanceof HttpError) return sendError(res, error.status, error.message);
    console.error(error);
    return sendError(res, 500, 'Internal server error');
  }
}

/** Create (but do not start) the HTTP server — handy for tests. */
function createApp() {
  return http.createServer(handleRequest);
}

module.exports = { createApp, handleRequest };
