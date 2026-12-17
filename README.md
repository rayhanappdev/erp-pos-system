# ERP + POS System

[![Node.js](https://img.shields.io/badge/Node.js-%E2%89%A518-339933?logo=node.js&logoColor=white)](https://nodejs.org)
[![Zero Dependencies](https://img.shields.io/badge/dependencies-0-brightgreen)](#tech-stack)
[![Tests](https://img.shields.io/badge/tests-20%20passing-brightgreen)](#run-tests)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-blue.svg)](CONTRIBUTING.md)

A full-stack **ERP and Point of Sale (POS)** system for Bangladeshi retail shops — inventory, sales billing with VAT, customer dues (বাকি), suppliers, purchases, expenses, dashboard analytics and profit reports, all in Bangladeshi Taka (BDT).

The backend is **zero-dependency Node.js** (only built-in modules: `http`, `crypto`, `fs`), organised in a clean layered architecture. The frontend is vanilla HTML/CSS/JavaScript served by the same server — no build step, no `npm install` needed.

## Features

- **POS billing** — cart, quantity controls, discount, VAT (configurable, default 5%), change calculation, invoice numbers (`INV-1001`…)
- **Payments** — Cash, bKash, Nagad and Card, with a payment-mix breakdown
- **Customer dues** — partial payments recorded as due (বাকি), due collection with method tracking
- **Inventory** — 30 seeded products (grocery + electronics), SKU, 13-digit barcode, cost/price, stock, reorder level, low-stock alerts, stock adjustment
- **Purchases** — purchase orders per supplier; receiving stock updates inventory and supplier balance
- **Suppliers & customers** — full CRUD with balances and purchase history totals
- **Expenses** — categorised expense tracking (rent, utilities, salary…)
- **Dashboard** — today's revenue/orders/profit, 14-day revenue trend, top products, low-stock list, recent sales, stock value
- **Reports** — revenue, cost, gross/net profit, average order, sales by category and payment method, daily series
- **Held bills** — park a cart and resume it later
- **Refunds** — refund a sale with automatic restocking and due reversal
- **Auth & roles** — scrypt-hashed passwords, HMAC-signed tokens, `admin` / `cashier` roles (product delete and settings are admin-only)
- **Seeded demo data** — ~112 sales across the last 14 days, customers, suppliers, purchases and expenses, generated deterministically on boot

## Quick Start

Requires Node.js 18 or newer. No dependencies to install.

```bash
npm start
```

Then open <http://localhost:3000> in your browser.

Set a different port or auth secret via environment variables (see `.env.example`):

```bash
PORT=8080 AUTH_SECRET=my-secret npm start
```

### Demo Logins

| Role    | Email              | Password     |
| ------- | ------------------ | ------------ |
| Admin   | `admin@erppos.bd`  | `admin123`   |
| Cashier | `cashier@erppos.bd`| `cashier123` |

### Run Tests

```bash
npm test
```

Runs the `node:test` suite (20 tests) covering auth, products, sales/VAT math, dues, purchases, refunds, held bills, dashboard and reports.

## Project Structure

```
erp-pos-system/
├── README.md
├── LICENSE
├── package.json                  # npm start / npm test
├── .env.example
├── frontend/                     # Vanilla JS single-page app (served statically)
└── backend/
    ├── package.json
    ├── .env.example
    ├── tests/
    │   └── erp-pos.test.js       # node:test API test suite
    └── src/
        ├── server.js             # Entry point (PORT env, default 3000)
        ├── app.js                # HTTP server: CORS, JSON body, static files, errors
        ├── config/
        │   ├── env.js            # Environment configuration
        │   └── constants.js      # Payment methods, roles, VAT default, categories
        ├── routes/
        │   └── router.js         # Pattern router + route table with auth/roles
        ├── middleware/
        │   ├── auth.js           # Bearer token auth + role guard
        │   ├── logger.js         # Request logging
        │   └── validate.js       # Body validation helpers
        ├── controllers/          # Thin HTTP layer (10 controllers)
        ├── services/             # Business logic (10 services)
        ├── models/               # Thin data accessors over the store
        ├── data/
        │   ├── seed.js           # Deterministic demo data
        │   └── store.js          # In-memory store (swap for a real DB here)
        └── utils/                # httpError, id, money, password (scrypt),
                                  # token (HMAC), validators, response, pagination
```

## API Reference

All responses are JSON. Errors return `{ "error": "message" }` with a proper HTTP status. Every route except `GET /api/health` and `POST /api/auth/login` requires an `Authorization: Bearer <token>` header.

| Method | Endpoint | Description | Access |
| ------ | -------- | ----------- | ------ |
| GET | `/api/health` | Service health check | Public |
| POST | `/api/auth/login` | Login, returns `{ token, user }` | Public |
| GET | `/api/auth/me` | Current user from token | Auth |
| GET | `/api/products?search=&category=&lowStock=1` | List / search / filter products | Auth |
| POST | `/api/products` | Create product | Auth |
| PUT | `/api/products/:id` | Update product | Auth |
| DELETE | `/api/products/:id` | Delete product | Admin |
| POST | `/api/products/:id/stock` | Adjust stock by `{ delta }` | Auth |
| GET | `/api/categories` | Categories with product counts | Auth |
| GET | `/api/customers` | List customers (with due balances) | Auth |
| POST | `/api/customers` | Create customer | Auth |
| PUT | `/api/customers/:id` | Update customer | Auth |
| POST | `/api/customers/:id/collect` | Collect due payment `{ amount, method }` | Auth |
| GET | `/api/suppliers` | List suppliers | Auth |
| POST | `/api/suppliers` | Create supplier | Auth |
| PUT | `/api/suppliers/:id` | Update supplier | Auth |
| GET | `/api/purchases` | List purchase orders | Auth |
| POST | `/api/purchases` | Create purchase (status `pending`) | Auth |
| POST | `/api/purchases/:id/receive` | Receive purchase, stock increases | Auth |
| GET | `/api/sales` | List sales (newest first) | Auth |
| GET | `/api/sales/:id` | Single sale / invoice | Auth |
| POST | `/api/sales` | Create sale (VAT, change, due, stock decrement) | Auth |
| POST | `/api/sales/:id/refund` | Refund sale and restock | Auth |
| GET | `/api/held-bills` | List held (parked) bills | Auth |
| POST | `/api/held-bills` | Hold a bill `{ label, items, customerId }` | Auth |
| DELETE | `/api/held-bills/:id` | Delete a held bill | Auth |
| GET | `/api/expenses` | List expenses | Auth |
| POST | `/api/expenses` | Create expense | Auth |
| DELETE | `/api/expenses/:id` | Delete expense | Auth |
| GET | `/api/dashboard` | Today, 14-day trend, top products, totals | Auth |
| GET | `/api/reports/summary?days=14` | Profit report for the period | Auth |
| GET | `/api/settings` | Shop settings (name, VAT rate, currency…) | Auth |
| PUT | `/api/settings` | Update shop settings | Admin |

### Example: Create a Sale

```bash
TOKEN=$(curl -s -X POST localhost:3000/api/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"cashier@erppos.bd","password":"cashier123"}' | ...)
curl -X POST localhost:3000/api/sales \
  -H "Authorization: Bearer $TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{"items":[{"productId":"p1","qty":2}],"discount":0,"paymentMethod":"bKash","paidAmount":1000}'
```

Response includes `invoiceNo`, `subtotal`, `vat`, `total`, `change` and `due`. If `paidAmount` is less than the total, a `customerId` is required and the remainder is added to that customer's due balance.

## Tech Stack

- **Backend:** Node.js ≥ 18, zero dependencies — built-in `http` server, `crypto.scrypt` password hashing, HMAC-SHA256 tokens, in-memory seeded store
- **Frontend:** Vanilla HTML/CSS/JavaScript, served as static files by the backend
- **Tests:** Built-in `node:test` runner with real HTTP calls against an ephemeral port

## Contributing

Contributions are welcome! Please read [CONTRIBUTING.md](CONTRIBUTING.md) for the
project structure, commit conventions and pull-request checklist. In short:
fork, branch from `main`, keep the backend layering intact, and make sure
`npm test` passes before opening your PR.

## Author

**Md Rabbi Rayhan**

## License

MIT — see [LICENSE](LICENSE).
