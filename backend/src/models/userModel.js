'use strict';

const store = require('../data/store');

const users = store.collection('users');

module.exports = {
  ...users,
  findByEmail: (email) =>
    users.all().find((user) => user.email.toLowerCase() === String(email).toLowerCase()) || null,
};
