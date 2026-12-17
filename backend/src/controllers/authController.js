'use strict';

const authService = require('../services/authService');
const { sendJson } = require('../utils/response');

module.exports = {
  login: (req, res) => sendJson(res, 200, authService.login(req.body)),
  me: (req, res) => {
    const user = authService.me(req.user.id);
    sendJson(res, 200, { ...user, user });
  },
};
