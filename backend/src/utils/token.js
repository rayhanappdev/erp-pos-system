'use strict';

const crypto = require('crypto');
const env = require('../config/env');

/** Minimal HMAC-SHA256 signed token: base64url(payload).base64url(signature). */
function signToken(payload) {
  const body = {
    ...payload,
    iat: Math.floor(Date.now() / 1000),
    exp: Math.floor(Date.now() / 1000) + env.tokenTtlHours * 3600,
  };
  const encoded = Buffer.from(JSON.stringify(body)).toString('base64url');
  const signature = crypto.createHmac('sha256', env.authSecret).update(encoded).digest('base64url');
  return `${encoded}.${signature}`;
}

/** Returns the decoded payload, or null when invalid/expired. */
function verifyToken(token) {
  if (!token || typeof token !== 'string' || !token.includes('.')) return null;
  const [encoded, signature] = token.split('.');
  const expected = crypto.createHmac('sha256', env.authSecret).update(encoded).digest('base64url');
  const given = Buffer.from(signature || '');
  const want = Buffer.from(expected);
  if (given.length !== want.length || !crypto.timingSafeEqual(given, want)) return null;
  try {
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
    if (!payload.exp || payload.exp < Math.floor(Date.now() / 1000)) return null;
    return payload;
  } catch {
    return null;
  }
}

module.exports = { signToken, verifyToken };
