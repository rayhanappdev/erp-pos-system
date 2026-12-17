'use strict';

const productModel = require('../models/productModel');
const { badRequest, notFound } = require('../utils/httpError');
const { requireFields, asNumber, asString } = require('../utils/validators');
const { nextId, barcode } = require('../utils/id');
const { round2 } = require('../utils/money');

function listProducts(query = {}) {
  let items = [...productModel.all()];
  if (query.search) {
    const term = String(query.search).toLowerCase();
    items = items.filter(
      (p) =>
        p.name.toLowerCase().includes(term) ||
        p.sku.toLowerCase().includes(term) ||
        p.barcode.includes(term) ||
        p.category.toLowerCase().includes(term)
    );
  }
  if (query.category) {
    items = items.filter((p) => p.category.toLowerCase() === String(query.category).toLowerCase());
  }
  if (query.lowStock === '1' || query.lowStock === 'true') {
    items = items.filter((p) => p.stock <= p.reorderLevel);
  }
  return items;
}

function getProduct(id) {
  const product = productModel.findById(id);
  if (!product) throw notFound('Product not found');
  return product;
}

function sanitise(body, existing = {}) {
  const data = { ...existing };
  if (body.name !== undefined) data.name = asString(body.name, 'name');
  if (body.sku !== undefined) data.sku = asString(body.sku, 'sku');
  if (body.barcode !== undefined) data.barcode = String(body.barcode);
  if (body.category !== undefined) data.category = asString(body.category, 'category');
  if (body.unit !== undefined) data.unit = asString(body.unit, 'unit');
  if (body.cost !== undefined) data.cost = round2(asNumber(body.cost, 'cost', { min: 0 }));
  if (body.price !== undefined) data.price = round2(asNumber(body.price, 'price', { min: 0 }));
  if (body.stock !== undefined) data.stock = Math.floor(asNumber(body.stock, 'stock', { min: 0 }));
  if (body.reorderLevel !== undefined) data.reorderLevel = Math.floor(asNumber(body.reorderLevel, 'reorderLevel', { min: 0 }));
  if (body.image !== undefined) data.image = String(body.image || '');
  return data;
}

function createProduct(body) {
  requireFields(body, ['name', 'price']);
  const product = sanitise(body, {
    id: nextId('p'),
    sku: `SKU-${Date.now().toString(36).toUpperCase()}`,
    barcode: barcode(),
    category: 'Grocery',
    unit: 'pcs',
    cost: 0,
    price: 0,
    stock: 0,
    reorderLevel: 10,
    image: '',
  });
  return productModel.insert(product);
}

function updateProduct(id, body) {
  const existing = getProduct(id);
  const patch = sanitise(body, {});
  delete patch.id;
  return productModel.update(existing.id, patch);
}

function deleteProduct(id) {
  getProduct(id);
  productModel.remove(id);
  return { deleted: true, id };
}

function adjustStock(id, body) {
  const product = getProduct(id);
  requireFields(body, ['delta']);
  const delta = Math.floor(asNumber(body.delta, 'delta'));
  const stock = product.stock + delta;
  if (stock < 0) throw badRequest(`Stock cannot go below zero (current: ${product.stock})`);
  return productModel.update(id, { stock });
}

function listCategories() {
  const counts = new Map();
  for (const product of productModel.all()) {
    counts.set(product.category, (counts.get(product.category) || 0) + 1);
  }
  return [...counts.entries()]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

module.exports = { listProducts, getProduct, createProduct, updateProduct, deleteProduct, adjustStock, listCategories };
