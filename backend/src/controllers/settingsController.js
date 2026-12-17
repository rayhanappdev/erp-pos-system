'use strict';

const settingsService = require('../services/settingsService');
const { sendJson } = require('../utils/response');

module.exports = {
  get: (req, res) => sendJson(res, 200, settingsService.getSettings()),
  update: (req, res) => sendJson(res, 200, settingsService.updateSettings(req.body)),
};
