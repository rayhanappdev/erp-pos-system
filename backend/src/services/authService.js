'use strict';

const userModel = require('../models/userModel');
const { verifyPassword } = require('../utils/password');
const { signToken } = require('../utils/token');
const { unauthorized, badRequest } = require('../utils/httpError');
const { requireFields } = require('../utils/validators');

function publicUser(user) {
  return { id: user.id, name: user.name, email: user.email, role: user.role };
}

function login(body) {
  requireFields(body, ['email', 'password']);
  const user = userModel.findByEmail(body.email);
  if (!user || !verifyPassword(body.password, user.passwordHash)) {
    throw unauthorized('Invalid email or password');
  }
  const token = signToken({ sub: user.id, name: user.name, email: user.email, role: user.role });
  return { token, user: publicUser(user) };
}

function me(userId) {
  const user = userModel.findById(userId);
  if (!user) throw badRequest('User no longer exists');
  return publicUser(user);
}

module.exports = { login, me, publicUser };
