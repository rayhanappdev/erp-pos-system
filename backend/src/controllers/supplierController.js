'use strict';

const supplierService = require('../services/supplierService');
const { sendJson } = require('../utils/response');
const { paginate } = require('../utils/pagination');

module.exports = {
  list: (req, res) => sendJson(res, 200, paginate(supplierService.listSuppliers(req.query), req.query)),
  create: (req, res) => sendJson(res, 201, supplierService.createSupplier(req.body)),
  update: (req, res) => sendJson(res, 200, supplierService.updateSupplier(req.params.id, req.body)),
};
