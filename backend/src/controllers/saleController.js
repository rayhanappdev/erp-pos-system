'use strict';

const saleService = require('../services/saleService');
const { sendJson } = require('../utils/response');
const { paginate } = require('../utils/pagination');

module.exports = {
  list: (req, res) => sendJson(res, 200, paginate(saleService.listSales(req.query), req.query)),
  get: (req, res) => sendJson(res, 200, saleService.getSale(req.params.id)),
  create: (req, res) => sendJson(res, 201, saleService.createSale(req.body, req.user && req.user.name)),
  refund: (req, res) => sendJson(res, 200, saleService.refundSale(req.params.id)),
  listHeldBills: (req, res) => sendJson(res, 200, { items: saleService.listHeldBills() }),
  createHeldBill: (req, res) => sendJson(res, 201, saleService.createHeldBill(req.body)),
  deleteHeldBill: (req, res) => sendJson(res, 200, saleService.deleteHeldBill(req.params.id)),
};
