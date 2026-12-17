'use strict';

process.env.NODE_ENV = 'test';

const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');

const { createApp } = require('../src/app');
const store = require('../src/data/store');

let server;
let base;
let adminToken;
let cashierToken;

async function api(path, { method = 'GET', token, body } = {}) {
  const res = await fetch(`${base}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
}

before(async () => {
  store.reset();
  server = createApp();
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  base = `http://127.0.0.1:${server.address().port}`;

  const admin = await api('/api/auth/login', {
    method: 'POST',
    body: { email: 'admin@erppos.bd', password: 'admin123' },
  });
  adminToken = admin.data.token;
  const cashier = await api('/api/auth/login', {
    method: 'POST',
    body: { email: 'cashier@erppos.bd', password: 'cashier123' },
  });
  cashierToken = cashier.data.token;
});

after(() => server.close());

test('GET /api/health is public and ok', async () => {
  const { status, data } = await api('/api/health');
  assert.equal(status, 200);
  assert.equal(data.ok, true);
});

test('login rejects wrong password', async () => {
  const { status, data } = await api('/api/auth/login', {
    method: 'POST',
    body: { email: 'admin@erppos.bd', password: 'wrong' },
  });
  assert.equal(status, 401);
  assert.ok(data.error);
});

test('login returns token and user; /auth/me echoes the user', async () => {
  assert.ok(adminToken);
  const { status, data } = await api('/api/auth/me', { token: adminToken });
  assert.equal(status, 200);
  assert.equal(data.user.email, 'admin@erppos.bd');
  assert.equal(data.user.role, 'admin');
});

test('protected routes reject missing token', async () => {
  const { status } = await api('/api/products');
  assert.equal(status, 401);
});

test('products are seeded and searchable', async () => {
  const all = await api('/api/products', { token: adminToken });
  assert.equal(all.status, 200);
  assert.equal(all.data.items.length, 30);
  assert.equal(all.data.items[0].barcode.length, 13);

  const search = await api('/api/products?search=rice', { token: adminToken });
  assert.ok(search.data.items.some((p) => p.name.includes('Rice')));

  const category = await api('/api/products?category=Electronics', { token: adminToken });
  assert.ok(category.data.items.length >= 4);
  assert.ok(category.data.items.every((p) => p.category === 'Electronics'));

  const low = await api('/api/products?lowStock=1', { token: adminToken });
  assert.ok(low.data.items.length > 0);
  assert.ok(low.data.items.every((p) => p.stock <= p.reorderLevel));
});

test('categories endpoint returns counts', async () => {
  const { status, data } = await api('/api/categories', { token: adminToken });
  assert.equal(status, 200);
  const total = data.items.reduce((acc, c) => acc + c.count, 0);
  assert.equal(total, 30);
});

test('create, update, stock-adjust and delete a product', async () => {
  const created = await api('/api/products', {
    method: 'POST',
    token: adminToken,
    body: { name: 'Test Honey 500g', category: 'Grocery', unit: 'pcs', cost: 300, price: 380, stock: 20, reorderLevel: 5 },
  });
  assert.equal(created.status, 201);
  const id = created.data.id;

  const updated = await api(`/api/products/${id}`, {
    method: 'PUT',
    token: adminToken,
    body: { price: 399 },
  });
  assert.equal(updated.data.price, 399);

  const stocked = await api(`/api/products/${id}/stock`, {
    method: 'POST',
    token: adminToken,
    body: { delta: -5 },
  });
  assert.equal(stocked.data.stock, 15);

  const overdraw = await api(`/api/products/${id}/stock`, {
    method: 'POST',
    token: adminToken,
    body: { delta: -999 },
  });
  assert.equal(overdraw.status, 400);

  const cashierDelete = await api(`/api/products/${id}`, { method: 'DELETE', token: cashierToken });
  assert.equal(cashierDelete.status, 403);

  const deleted = await api(`/api/products/${id}`, { method: 'DELETE', token: adminToken });
  assert.equal(deleted.status, 200);
});

test('customers: create and collect due', async () => {
  const list = await api('/api/customers', { token: adminToken });
  assert.equal(list.data.items.length, 8);
  const withDue = list.data.items.find((c) => c.due > 0);
  assert.ok(withDue);

  const collected = await api(`/api/customers/${withDue.id}/collect`, {
    method: 'POST',
    token: adminToken,
    body: { amount: 100, method: 'bKash' },
  });
  assert.equal(collected.status, 200);
  assert.equal(collected.data.customer.due, withDue.due - 100);

  const tooMuch = await api(`/api/customers/${withDue.id}/collect`, {
    method: 'POST',
    token: adminToken,
    body: { amount: 999999, method: 'Cash' },
  });
  assert.equal(tooMuch.status, 400);

  const created = await api('/api/customers', {
    method: 'POST',
    token: adminToken,
    body: { name: 'Imran Hossain', phone: '01799998888', email: 'imran@example.com', address: 'Mirpur, Dhaka' },
  });
  assert.equal(created.status, 201);
  assert.equal(created.data.due, 0);
});

test('suppliers: list and create', async () => {
  const list = await api('/api/suppliers', { token: adminToken });
  assert.equal(list.data.items.length, 5);

  const created = await api('/api/suppliers', {
    method: 'POST',
    token: adminToken,
    body: { name: 'New Supplier Ltd', contact: 'Rasel', phone: '01811112222' },
  });
  assert.equal(created.status, 201);
  assert.equal(created.data.balance, 0);
});

test('purchase lifecycle: create pending, receive increases stock', async () => {
  const before_ = await api('/api/products?search=Miniket', { token: adminToken });
  const rice = before_.data.items[0];

  const created = await api('/api/purchases', {
    method: 'POST',
    token: adminToken,
    body: { supplierId: 'sup1', items: [{ productId: rice.id, qty: 10, cost: 335 }] },
  });
  assert.equal(created.status, 201);
  assert.equal(created.data.status, 'pending');
  assert.equal(created.data.total, 3350);
  assert.equal(created.data.supplierName, 'Dhaka Wholesale Traders');

  const received = await api(`/api/purchases/${created.data.id}/receive`, {
    method: 'POST',
    token: adminToken,
    body: {},
  });
  assert.equal(received.data.status, 'received');

  const after_ = await api('/api/products?search=Miniket', { token: adminToken });
  assert.equal(after_.data.items[0].stock, rice.stock + 10);

  const again = await api(`/api/purchases/${created.data.id}/receive`, {
    method: 'POST',
    token: adminToken,
    body: {},
  });
  assert.equal(again.status, 400);
});

test('sale computes VAT, change and decrements stock', async () => {
  const products = await api('/api/products?search=Soybean', { token: adminToken });
  const oil = products.data.items[0]; // price 340

  const sale = await api('/api/sales', {
    method: 'POST',
    token: cashierToken,
    body: { items: [{ productId: oil.id, qty: 2 }], discount: 0, paymentMethod: 'Cash', paidAmount: 1000 },
  });
  assert.equal(sale.status, 201);
  assert.match(sale.data.invoiceNo, /^INV-\d+$/);
  assert.equal(sale.data.subtotal, 680);
  assert.equal(sale.data.vatRate, 5);
  assert.equal(sale.data.vat, 34);
  assert.equal(sale.data.total, 714);
  assert.equal(sale.data.change, 286);
  assert.equal(sale.data.due, 0);
  assert.equal(sale.data.status, 'completed');
  assert.equal(sale.data.cashier, 'Cashier');

  const after_ = await api('/api/products?search=Soybean', { token: adminToken });
  assert.equal(after_.data.items[0].stock, oil.stock - 2);

  const fetched = await api(`/api/sales/${sale.data.id}`, { token: adminToken });
  assert.equal(fetched.data.invoiceNo, sale.data.invoiceNo);
});

test('sale with partial payment adds customer due', async () => {
  const customers = await api('/api/customers', { token: adminToken });
  const customer = customers.data.items[1];
  const products = await api('/api/products?search=Coca-Cola', { token: adminToken });
  const coke = products.data.items[0]; // price 95, VAT 5% -> 99.75

  const sale = await api('/api/sales', {
    method: 'POST',
    token: adminToken,
    body: { customerId: customer.id, items: [{ productId: coke.id, qty: 1 }], paymentMethod: 'Nagad', paidAmount: 50 },
  });
  assert.equal(sale.status, 201);
  assert.equal(sale.data.total, 99.75);
  assert.equal(sale.data.due, 49.75);

  const after_ = await api('/api/customers', { token: adminToken });
  const updated = after_.data.items.find((c) => c.id === customer.id);
  assert.equal(updated.due, customer.due + 49.75);
});

test('sale rejects insufficient stock and due without customer', async () => {
  const products = await api('/api/products?search=PowerBank', { token: adminToken });
  const powerBank = products.data.items[0];

  const tooMany = await api('/api/sales', {
    method: 'POST',
    token: adminToken,
    body: { items: [{ productId: powerBank.id, qty: 999 }], paymentMethod: 'Cash', paidAmount: 9999999 },
  });
  assert.equal(tooMany.status, 400);
  assert.match(tooMany.data.error, /Insufficient stock/);

  const dueNoCustomer = await api('/api/sales', {
    method: 'POST',
    token: adminToken,
    body: { items: [{ productId: 'p1', qty: 1 }], paymentMethod: 'Cash', paidAmount: 10 },
  });
  assert.equal(dueNoCustomer.status, 400);
});

test('refund restocks and marks sale refunded', async () => {
  const products = await api('/api/products?search=Banana', { token: adminToken });
  const banana = products.data.items[0];

  const sale = await api('/api/sales', {
    method: 'POST',
    token: adminToken,
    body: { items: [{ productId: banana.id, qty: 3 }], paymentMethod: 'Card', paidAmount: 1000 },
  });
  assert.equal(sale.status, 201);

  const refunded = await api(`/api/sales/${sale.data.id}/refund`, {
    method: 'POST',
    token: adminToken,
    body: {},
  });
  assert.equal(refunded.data.status, 'refunded');

  const after_ = await api('/api/products?search=Banana', { token: adminToken });
  assert.equal(after_.data.items[0].stock, banana.stock);

  const again = await api(`/api/sales/${sale.data.id}/refund`, {
    method: 'POST',
    token: adminToken,
    body: {},
  });
  assert.equal(again.status, 400);
});

test('held bills create, list and delete', async () => {
  const created = await api('/api/held-bills', {
    method: 'POST',
    token: cashierToken,
    body: { label: 'Counter 1', customerId: 'c2', items: [{ productId: 'p1', qty: 2 }] },
  });
  assert.equal(created.status, 201);
  assert.equal(created.data.items[0].name, 'Miniket Rice 5kg');

  const list = await api('/api/held-bills', { token: adminToken });
  assert.ok(list.data.items.some((b) => b.id === created.data.id));

  const deleted = await api(`/api/held-bills/${created.data.id}`, { method: 'DELETE', token: adminToken });
  assert.equal(deleted.status, 200);
});

test('expenses create, list and delete', async () => {
  const created = await api('/api/expenses', {
    method: 'POST',
    token: adminToken,
    body: { title: 'Test Expense', category: 'Transport', amount: 500, note: 'Rickshaw fare' },
  });
  assert.equal(created.status, 201);

  const list = await api('/api/expenses', { token: adminToken });
  assert.ok(list.data.items.length >= 11);

  const deleted = await api(`/api/expenses/${created.data.id}`, { method: 'DELETE', token: adminToken });
  assert.equal(deleted.status, 200);
});

test('dashboard returns today, trend, top products and totals', async () => {
  const { status, data } = await api('/api/dashboard', { token: adminToken });
  assert.equal(status, 200);
  assert.ok(data.today.revenue > 0);
  assert.ok(data.today.orders >= 8);
  assert.equal(data.last14Days.length, 14);
  assert.ok(data.topProducts.length > 0 && data.topProducts.length <= 5);
  assert.ok(data.lowStock.length > 0);
  assert.ok(data.paymentMix.length > 0);
  assert.equal(data.recentSales.length, 5);
  assert.equal(data.totals.products, 30);
  assert.ok(data.totals.stockValue > 0);
});

test('reports summary aggregates the period', async () => {
  const { status, data } = await api('/api/reports/summary?days=14', { token: adminToken });
  assert.equal(status, 200);
  assert.ok(data.revenue > 0);
  assert.ok(data.orders >= 112);
  assert.ok(data.grossProfit > 0);
  assert.ok(data.expenses > 0);
  assert.equal(data.netProfit, Math.round((data.grossProfit - data.expenses) * 100) / 100);
  assert.ok(data.byCategory.length > 0);
  assert.ok(data.byPayment.length > 0);
  assert.equal(data.daily.length, 14);
  assert.ok(data.avgOrder > 0);
});

test('settings readable by all, writable by admin only', async () => {
  const read = await api('/api/settings', { token: cashierToken });
  assert.equal(read.status, 200);
  assert.equal(read.data.shopName, 'Dhaka Super Store');
  assert.equal(read.data.vatRate, 5);
  assert.equal(read.data.currency, 'BDT');

  const cashierWrite = await api('/api/settings', {
    method: 'PUT',
    token: cashierToken,
    body: { vatRate: 7 },
  });
  assert.equal(cashierWrite.status, 403);

  const adminWrite = await api('/api/settings', {
    method: 'PUT',
    token: adminToken,
    body: { phone: '+880 1811-223344' },
  });
  assert.equal(adminWrite.status, 200);
  assert.equal(adminWrite.data.phone, '+880 1811-223344');
  assert.equal(adminWrite.data.vatRate, 5);
});

test('unknown route returns JSON 404', async () => {
  const { status, data } = await api('/api/nope', { token: adminToken });
  assert.equal(status, 404);
  assert.ok(data.error);
});
