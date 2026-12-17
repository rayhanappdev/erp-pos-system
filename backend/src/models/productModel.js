'use strict';

const store = require('../data/store');

const products = store.collection('products');

module.exports = {
  ...products,
  findByBarcode: (barcode) => products.all().find((p) => p.barcode === barcode) || null,
  findBySku: (sku) => products.all().find((p) => p.sku.toLowerCase() === String(sku).toLowerCase()) || null,
};
