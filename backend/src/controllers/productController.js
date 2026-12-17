'use strict';

const productService = require('../services/productService');
const { sendJson } = require('../utils/response');
const { paginate } = require('../utils/pagination');

module.exports = {
  list: (req, res) => sendJson(res, 200, paginate(productService.listProducts(req.query), req.query)),
  categories: (req, res) => sendJson(res, 200, { items: productService.listCategories() }),
  create: (req, res) => sendJson(res, 201, productService.createProduct(req.body)),
  update: (req, res) => sendJson(res, 200, productService.updateProduct(req.params.id, req.body)),
  remove: (req, res) => sendJson(res, 200, productService.deleteProduct(req.params.id)),
  adjustStock: (req, res) => sendJson(res, 200, productService.adjustStock(req.params.id, req.body)),
};
