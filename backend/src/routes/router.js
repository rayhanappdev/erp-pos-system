'use strict';

const auth = require('../controllers/authController');
const product = require('../controllers/productController');
const customer = require('../controllers/customerController');
const supplier = require('../controllers/supplierController');
const sale = require('../controllers/saleController');
const purchase = require('../controllers/purchaseController');
const expense = require('../controllers/expenseController');
const report = require('../controllers/reportController');
const dashboard = require('../controllers/dashboardController');
const settings = require('../controllers/settingsController');
const { sendJson } = require('../utils/response');

/**
 * Tiny pattern router. Each route: { method, pattern, handler, auth, roles }.
 * `auth: false` marks a public route; `roles` restricts to those roles.
 */
const routes = [];

function route(method, pattern, handler, options = {}) {
  const keys = [];
  const regex = new RegExp(
    '^' +
      pattern.replace(/:[^/]+/g, (match) => {
        keys.push(match.slice(1));
        return '([^/]+)';
      }) +
      '$'
  );
  routes.push({ method, pattern, regex, keys, handler, auth: options.auth !== false, roles: options.roles || null });
}

route('GET', '/api/health', (req, res) =>
  sendJson(res, 200, { ok: true, service: 'erp-pos-system', version: '1.0.0', time: new Date().toISOString() }),
  { auth: false }
);

route('POST', '/api/auth/login', auth.login, { auth: false });
route('GET', '/api/auth/me', auth.me);

route('GET', '/api/products', product.list);
route('POST', '/api/products', product.create);
route('PUT', '/api/products/:id', product.update);
route('DELETE', '/api/products/:id', product.remove, { roles: ['admin'] });
route('POST', '/api/products/:id/stock', product.adjustStock);
route('GET', '/api/categories', product.categories);

route('GET', '/api/customers', customer.list);
route('POST', '/api/customers', customer.create);
route('PUT', '/api/customers/:id', customer.update);
route('POST', '/api/customers/:id/collect', customer.collect);

route('GET', '/api/suppliers', supplier.list);
route('POST', '/api/suppliers', supplier.create);
route('PUT', '/api/suppliers/:id', supplier.update);

route('GET', '/api/purchases', purchase.list);
route('POST', '/api/purchases', purchase.create);
route('POST', '/api/purchases/:id/receive', purchase.receive);

route('GET', '/api/sales', sale.list);
route('GET', '/api/sales/:id', sale.get);
route('POST', '/api/sales', sale.create);
route('POST', '/api/sales/:id/refund', sale.refund);

route('GET', '/api/held-bills', sale.listHeldBills);
route('POST', '/api/held-bills', sale.createHeldBill);
route('DELETE', '/api/held-bills/:id', sale.deleteHeldBill);

route('GET', '/api/expenses', expense.list);
route('POST', '/api/expenses', expense.create);
route('DELETE', '/api/expenses/:id', expense.remove);

route('GET', '/api/dashboard', dashboard.get);
route('GET', '/api/reports/summary', report.summary);

route('GET', '/api/settings', settings.get);
route('PUT', '/api/settings', settings.update, { roles: ['admin'] });

/** Find a route matching method + pathname; returns { route, params } or null. */
function match(method, pathname) {
  for (const candidate of routes) {
    if (candidate.method !== method) continue;
    const found = candidate.regex.exec(pathname);
    if (!found) continue;
    const params = {};
    candidate.keys.forEach((key, index) => {
      params[key] = decodeURIComponent(found[index + 1]);
    });
    return { route: candidate, params };
  }
  return null;
}

module.exports = { routes, match };
