'use strict';

const store = require('../data/store');
const { badRequest } = require('../utils/httpError');
const { asNumber } = require('../utils/validators');

function getSettings() {
  return { ...store.db.settings };
}

function updateSettings(body) {
  const settings = store.db.settings;
  if (body.shopName !== undefined) settings.shopName = String(body.shopName).trim() || settings.shopName;
  if (body.vatRate !== undefined) {
    const vatRate = asNumber(body.vatRate, 'vatRate', { min: 0 });
    if (vatRate > 100) throw badRequest('Field "vatRate" must be between 0 and 100');
    settings.vatRate = vatRate;
  }
  if (body.currency !== undefined) settings.currency = String(body.currency).trim() || settings.currency;
  if (body.address !== undefined) settings.address = String(body.address || '');
  if (body.phone !== undefined) settings.phone = String(body.phone || '');
  if (body.email !== undefined) settings.email = String(body.email || '');
  return getSettings();
}

module.exports = { getSettings, updateSettings };
