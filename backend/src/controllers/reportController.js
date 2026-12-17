'use strict';

const reportService = require('../services/reportService');
const { sendJson } = require('../utils/response');

module.exports = {
  summary: (req, res) => sendJson(res, 200, reportService.getSummary(req.query)),
};
