'use strict';

const crypto = require('crypto');

/** Short random id with a readable prefix, e.g. nextId('p') -> "p-8f3ka2". */
function nextId(prefix) {
  return `${prefix}-${crypto.randomBytes(4).toString('hex')}`;
}

/** 13-digit EAN-style barcode string. */
function barcode(seedNumber) {
  const base = String(880000000000 + (seedNumber || Math.floor(Math.random() * 99999999)));
  return base.padStart(13, '0').slice(0, 13);
}

module.exports = { nextId, barcode };
