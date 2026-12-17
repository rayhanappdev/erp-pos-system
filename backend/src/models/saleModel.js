'use strict';

const store = require('../data/store');

const sales = store.collection('sales');

module.exports = {
  ...sales,
  completed: () => sales.all().filter((sale) => sale.status === 'completed'),
};
