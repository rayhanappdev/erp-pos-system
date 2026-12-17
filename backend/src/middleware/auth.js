'use strict';

const { verifyToken } = require('../utils/token');
const { unauthorized, forbidden } = require('../utils/httpError');

/** Require a valid Bearer token; attaches the decoded user to req.user. */
function requireAuth(req) {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || !token) throw unauthorized('Missing or invalid Authorization header');
  const payload = verifyToken(token);
  if (!payload) throw unauthorized('Invalid or expired token');
  req.user = { id: payload.sub, name: payload.name, email: payload.email, role: payload.role };
  return req.user;
}

/** Require one of the given roles (call after requireAuth). */
function requireRole(req, roles) {
  if (!req.user) throw unauthorized();
  if (!roles.includes(req.user.role)) {
    throw forbidden(`This action requires role: ${roles.join(' or ')}`);
  }
}

module.exports = { requireAuth, requireRole };
