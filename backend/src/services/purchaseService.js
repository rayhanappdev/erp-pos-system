'use strict';

const purchaseModel = require('../models/purchaseModel');
const productModel = require('../models/productModel');
const supplierModel = require('../models/supplierModel');
const { badRequest, notFound } = require('../utils/httpError');
const { requireFields, asNumber } = require('../utils/validators');
const { nextId } = require('../utils/id');
const { round2 } = require('../utils/money');

function listPurchases(query = {}) {
  let items = [...purchaseModel.all()].sort((a, b) => new Date(b.date) - new Date(a.date));
  if (query.status) items = items.filter((p) => p.status === query.status);
  if (query.supplierId) items = items.filter((p) => p.supplierId === query.supplierId);
  return items;
}

function getPurchase(id) {
  const purchase = purchaseModel.findById(id);
  if (!purchase) throw notFound('Purchase not found');
  return purchase;
}

/** Create a pending purchase order; stock only moves on receive. */
function createPurchase(body) {
  requireFields(body, ['supplierId', 'items']);
  const supplier = supplierModel.findById(body.supplierId);
  if (!supplier) throw notFound('Supplier not found');
  if (!Array.isArray(body.items) || body.items.length === 0) {
    throw badRequest('Field "items" must be a non-empty array');
  }
  const items = body.items.map((line) => {
    requireFields(line, ['productId', 'qty']);
    const product = productModel.findById(line.productId);
    if (!product) throw notFound(`Product not found: ${line.productId}`);
    return {
      productId: product.id,
      name: product.name,
      qty: Math.floor(asNumber(line.qty, 'qty', { min: 1 })),
      cost: line.cost !== undefined ? round2(asNumber(line.cost, 'cost', { min: 0 })) : product.cost,
    };
  });
  return purchaseModel.insert({
    id: nextId('pur'),
    supplierId: supplier.id,
    supplierName: supplier.name,
    items,
    total: round2(items.reduce((acc, item) => acc + item.qty * item.cost, 0)),
    status: 'pending',
    date: new Date().toISOString(),
  });
}

/** Receive a pending purchase: increases stock and supplier balance. */
function receivePurchase(id) {
  const purchase = getPurchase(id);
  if (purchase.status === 'received') throw badRequest('Purchase has already been received');
  for (const item of purchase.items) {
    const product = productModel.findById(item.productId);
    if (product) productModel.update(product.id, { stock: product.stock + item.qty, cost: item.cost });
  }
  const supplier = supplierModel.findById(purchase.supplierId);
  if (supplier) supplierModel.update(supplier.id, { balance: round2(supplier.balance + purchase.total) });
  return purchaseModel.update(id, { status: 'received' });
}

module.exports = { listPurchases, getPurchase, createPurchase, receivePurchase };
