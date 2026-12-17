'use strict';

const supplierModel = require('../models/supplierModel');
const { badRequest, notFound } = require('../utils/httpError');
const { requireFields, asNumber, asString, isEmail } = require('../utils/validators');
const { nextId } = require('../utils/id');
const { round2 } = require('../utils/money');

function listSuppliers(query = {}) {
  let items = [...supplierModel.all()];
  if (query.search) {
    const term = String(query.search).toLowerCase();
    items = items.filter((s) => s.name.toLowerCase().includes(term) || s.phone.includes(term));
  }
  return items;
}

function getSupplier(id) {
  const supplier = supplierModel.findById(id);
  if (!supplier) throw notFound('Supplier not found');
  return supplier;
}

function sanitise(body) {
  const data = {};
  if (body.name !== undefined) data.name = asString(body.name, 'name');
  if (body.contact !== undefined) data.contact = String(body.contact || '');
  if (body.phone !== undefined) data.phone = asString(body.phone, 'phone');
  if (body.email !== undefined) {
    if (body.email && !isEmail(body.email)) throw badRequest('Field "email" must be a valid email address');
    data.email = body.email || '';
  }
  if (body.address !== undefined) data.address = String(body.address || '');
  if (body.balance !== undefined) data.balance = round2(asNumber(body.balance, 'balance', { min: 0 }));
  return data;
}

function createSupplier(body) {
  requireFields(body, ['name', 'phone']);
  return supplierModel.insert({
    id: nextId('sup'),
    contact: '',
    email: '',
    address: '',
    balance: 0,
    ...sanitise(body),
  });
}

function updateSupplier(id, body) {
  getSupplier(id);
  return supplierModel.update(id, sanitise(body));
}

module.exports = { listSuppliers, getSupplier, createSupplier, updateSupplier };
