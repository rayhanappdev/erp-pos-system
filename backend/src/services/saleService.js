'use strict';

const store = require('../data/store');
const saleModel = require('../models/saleModel');
const productModel = require('../models/productModel');
const customerModel = require('../models/customerModel');
const { badRequest, notFound } = require('../utils/httpError');
const { requireFields, asNumber } = require('../utils/validators');
const { nextId } = require('../utils/id');
const { round2 } = require('../utils/money');
const { PAYMENT_METHODS } = require('../config/constants');

function listSales(query = {}) {
  let items = [...saleModel.all()].sort((a, b) => new Date(b.date) - new Date(a.date));
  if (query.status) items = items.filter((s) => s.status === query.status);
  if (query.search) {
    const term = String(query.search).toLowerCase();
    items = items.filter(
      (s) => s.invoiceNo.toLowerCase().includes(term) || s.customerName.toLowerCase().includes(term)
    );
  }
  return items;
}

function getSale(id) {
  const sale = saleModel.findById(id);
  if (!sale) throw notFound('Sale not found');
  return sale;
}

/**
 * Create a sale: validates stock, computes subtotal/discount/VAT/total,
 * decrements stock, and records any unpaid remainder as customer due.
 */
function createSale(body, cashierName) {
  requireFields(body, ['items', 'paymentMethod']);
  if (!Array.isArray(body.items) || body.items.length === 0) {
    throw badRequest('Field "items" must be a non-empty array');
  }
  if (!PAYMENT_METHODS.includes(body.paymentMethod)) {
    throw badRequest(`Payment method must be one of: ${PAYMENT_METHODS.join(', ')}`);
  }

  let customer = null;
  if (body.customerId) {
    customer = customerModel.findById(body.customerId);
    if (!customer) throw notFound('Customer not found');
  }

  // Merge duplicate product lines, then validate stock before mutating.
  const wanted = new Map();
  for (const line of body.items) {
    requireFields(line, ['productId', 'qty']);
    const qty = Math.floor(asNumber(line.qty, 'qty', { min: 1 }));
    wanted.set(line.productId, (wanted.get(line.productId) || 0) + qty);
  }

  const items = [];
  for (const [productId, qty] of wanted.entries()) {
    const product = productModel.findById(productId);
    if (!product) throw notFound(`Product not found: ${productId}`);
    if (product.stock < qty) {
      throw badRequest(`Insufficient stock for "${product.name}" (available: ${product.stock}, requested: ${qty})`);
    }
    items.push({
      productId: product.id,
      name: product.name,
      qty,
      price: product.price,
      cost: product.cost,
      lineTotal: round2(product.price * qty),
    });
  }

  const subtotal = round2(items.reduce((acc, item) => acc + item.lineTotal, 0));
  const discount = body.discount !== undefined ? round2(asNumber(body.discount, 'discount', { min: 0 })) : 0;
  if (discount > subtotal) throw badRequest('Discount cannot exceed subtotal');
  const vatRate = store.db.settings.vatRate;
  const vat = round2(((subtotal - discount) * vatRate) / 100);
  const total = round2(subtotal - discount + vat);
  const paidAmount = body.paidAmount !== undefined ? round2(asNumber(body.paidAmount, 'paidAmount', { min: 0 })) : total;
  const change = round2(Math.max(0, paidAmount - total));
  const due = round2(Math.max(0, total - paidAmount));
  if (due > 0 && !customer) {
    throw badRequest('A customer is required when the paid amount is less than the total (due sale)');
  }

  for (const item of items) {
    const product = productModel.findById(item.productId);
    productModel.update(product.id, { stock: product.stock - item.qty });
  }
  if (customer) {
    customerModel.update(customer.id, {
      due: round2(customer.due + due),
      totalPurchases: round2(customer.totalPurchases + total),
    });
  }

  return saleModel.insert({
    id: nextId('sale'),
    invoiceNo: store.nextInvoiceNo(),
    date: new Date().toISOString(),
    customerId: customer ? customer.id : null,
    customerName: customer ? customer.name : body.customerName || 'Walk-in Customer',
    items,
    subtotal,
    discount,
    vatRate,
    vat,
    total,
    paymentMethod: body.paymentMethod,
    paidAmount,
    change,
    due,
    status: 'completed',
    cashier: cashierName || 'Cashier',
  });
}

/** Refund a sale: restocks items and reverses any customer due it added. */
function refundSale(id) {
  const sale = getSale(id);
  if (sale.status === 'refunded') throw badRequest('Sale has already been refunded');
  for (const item of sale.items) {
    const product = productModel.findById(item.productId);
    if (product) productModel.update(product.id, { stock: product.stock + item.qty });
  }
  if (sale.customerId && sale.due > 0) {
    const customer = customerModel.findById(sale.customerId);
    if (customer) customerModel.update(customer.id, { due: round2(Math.max(0, customer.due - sale.due)) });
  }
  return saleModel.update(id, { status: 'refunded' });
}

// --- Held bills (parked carts) ---

function listHeldBills() {
  return [...store.db.heldBills];
}

function createHeldBill(body) {
  requireFields(body, ['items']);
  if (!Array.isArray(body.items) || body.items.length === 0) {
    throw badRequest('Field "items" must be a non-empty array');
  }
  const items = body.items.map((line) => {
    const product = productModel.findById(line.productId);
    return {
      productId: line.productId,
      name: line.name || (product ? product.name : 'Unknown item'),
      qty: Math.floor(asNumber(line.qty || 1, 'qty', { min: 1 })),
      price: line.price !== undefined ? round2(asNumber(line.price, 'price', { min: 0 })) : product ? product.price : 0,
    };
  });
  const heldBill = {
    id: nextId('hb'),
    label: body.label || `Held Bill ${store.db.heldBills.length + 1}`,
    customerId: body.customerId || null,
    items,
    date: new Date().toISOString(),
  };
  store.db.heldBills.push(heldBill);
  return heldBill;
}

function deleteHeldBill(id) {
  const index = store.db.heldBills.findIndex((bill) => bill.id === id);
  if (index === -1) throw notFound('Held bill not found');
  store.db.heldBills.splice(index, 1);
  return { deleted: true, id };
}

module.exports = { listSales, getSale, createSale, refundSale, listHeldBills, createHeldBill, deleteHeldBill };
