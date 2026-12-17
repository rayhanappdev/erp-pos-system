'use strict';

const customerModel = require('../models/customerModel');
const { badRequest, notFound } = require('../utils/httpError');
const { requireFields, asNumber, asString, isEmail } = require('../utils/validators');
const { nextId } = require('../utils/id');
const { round2 } = require('../utils/money');
const { PAYMENT_METHODS } = require('../config/constants');

function listCustomers(query = {}) {
  let items = [...customerModel.all()];
  if (query.search) {
    const term = String(query.search).toLowerCase();
    items = items.filter(
      (c) => c.name.toLowerCase().includes(term) || c.phone.includes(term) || c.email.toLowerCase().includes(term)
    );
  }
  return items;
}

function getCustomer(id) {
  const customer = customerModel.findById(id);
  if (!customer) throw notFound('Customer not found');
  return customer;
}

function sanitise(body) {
  const data = {};
  if (body.name !== undefined) data.name = asString(body.name, 'name');
  if (body.phone !== undefined) data.phone = asString(body.phone, 'phone');
  if (body.email !== undefined) {
    if (body.email && !isEmail(body.email)) throw badRequest('Field "email" must be a valid email address');
    data.email = body.email || '';
  }
  if (body.address !== undefined) data.address = String(body.address || '');
  if (body.due !== undefined) data.due = round2(asNumber(body.due, 'due', { min: 0 }));
  return data;
}

function createCustomer(body) {
  requireFields(body, ['name', 'phone']);
  return customerModel.insert({
    id: nextId('c'),
    email: '',
    address: '',
    due: 0,
    totalPurchases: 0,
    ...sanitise(body),
  });
}

function updateCustomer(id, body) {
  getCustomer(id);
  return customerModel.update(id, sanitise(body));
}

/** Collect a due payment from a customer; due never drops below zero. */
function collectDue(id, body) {
  const customer = getCustomer(id);
  requireFields(body, ['amount']);
  const amount = round2(asNumber(body.amount, 'amount', { min: 0.01 }));
  const method = body.method || 'Cash';
  if (!PAYMENT_METHODS.includes(method)) {
    throw badRequest(`Payment method must be one of: ${PAYMENT_METHODS.join(', ')}`);
  }
  if (amount > customer.due) {
    throw badRequest(`Amount exceeds outstanding due of ${customer.due}`);
  }
  const updated = customerModel.update(id, { due: round2(customer.due - amount) });
  return { ...updated, customer: updated, collected: amount, method };
}

module.exports = { listCustomers, getCustomer, createCustomer, updateCustomer, collectDue };
