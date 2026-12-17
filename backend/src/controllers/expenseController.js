'use strict';

const expenseService = require('../services/expenseService');
const { sendJson } = require('../utils/response');
const { paginate } = require('../utils/pagination');

module.exports = {
  list: (req, res) => sendJson(res, 200, paginate(expenseService.listExpenses(req.query), req.query)),
  create: (req, res) => sendJson(res, 201, expenseService.createExpense(req.body)),
  remove: (req, res) => sendJson(res, 200, expenseService.deleteExpense(req.params.id)),
};
