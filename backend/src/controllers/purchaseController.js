'use strict';

const purchaseService = require('../services/purchaseService');
const { sendJson } = require('../utils/response');
const { paginate } = require('../utils/pagination');

module.exports = {
  list: (req, res) => sendJson(res, 200, paginate(purchaseService.listPurchases(req.query), req.query)),
  create: (req, res) => sendJson(res, 201, purchaseService.createPurchase(req.body)),
  receive: (req, res) => sendJson(res, 200, purchaseService.receivePurchase(req.params.id)),
};
