'use strict';

const customerService = require('../services/customerService');
const { sendJson } = require('../utils/response');
const { paginate } = require('../utils/pagination');

module.exports = {
  list: (req, res) => sendJson(res, 200, paginate(customerService.listCustomers(req.query), req.query)),
  create: (req, res) => sendJson(res, 201, customerService.createCustomer(req.body)),
  update: (req, res) => sendJson(res, 200, customerService.updateCustomer(req.params.id, req.body)),
  collect: (req, res) => sendJson(res, 200, customerService.collectDue(req.params.id, req.body)),
};
