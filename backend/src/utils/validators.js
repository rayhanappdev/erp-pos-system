'use strict';

const { badRequest } = require('./httpError');

function requireFields(body, fields) {
  for (const field of fields) {
    if (body[field] === undefined || body[field] === null || body[field] === '') {
      throw badRequest(`Field "${field}" is required`);
    }
  }
}

function asNumber(value, field, { min = null } = {}) {
  const num = Number(value);
  if (!Number.isFinite(num)) throw badRequest(`Field "${field}" must be a number`);
  if (min !== null && num < min) throw badRequest(`Field "${field}" must be at least ${min}`);
  return num;
}

function asString(value, field) {
  if (typeof value !== 'string' || !value.trim()) throw badRequest(`Field "${field}" must be a non-empty string`);
  return value.trim();
}

function isEmail(value) {
  return typeof value === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

module.exports = { requireFields, asNumber, asString, isEmail };
