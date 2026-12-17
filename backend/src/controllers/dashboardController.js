'use strict';

const dashboardService = require('../services/dashboardService');
const { sendJson } = require('../utils/response');

module.exports = {
  get: (req, res) => sendJson(res, 200, dashboardService.getDashboard()),
};
