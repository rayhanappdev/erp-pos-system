# Contributing to ERP + POS System

Thanks for your interest in improving this project! Contributions of all sizes are
welcome — bug fixes, new features, documentation, and translations.

## Getting Started

1. Fork the repository and clone your fork.
2. Make sure you have **Node.js 18 or newer** installed. There are no dependencies
   to install — the backend uses only Node.js built-in modules.
3. Start the app:

   ```bash
   npm start
   ```

   Then open <http://localhost:3000> and log in with a demo account from the README.

4. Run the test suite before and after your change:

   ```bash
   npm test
   ```

## Project Structure

```
backend/src/
  config/       constants and environment
  data/         seeded demo data and in-memory store
  middleware/   auth, validation, logging
  models/       data access helpers
  services/     business logic (sales, inventory, reports…)
  controllers/  HTTP handlers
  routes/       pattern router wiring /api endpoints
frontend/
  css/          design-system stylesheets
  js/           API client, store, components and views
```

Keep the layering intact: controllers stay thin, business rules live in services,
and money calculations go through `backend/src/utils/money.js` so VAT, discount,
change and due amounts stay consistent everywhere.

## Making Changes

- Create a feature branch from `main`, e.g. `feat/barcode-scanner` or
  `fix/due-calculation`.
- Keep commits focused and use [Conventional Commits](https://www.conventionalcommits.org/)
  messages, e.g. `feat(pos): add keyboard shortcut for hold bill`.
- Add or update tests in `backend/tests/` for any backend behaviour change.
- Amounts are in Bangladeshi Taka (BDT). Do not hard-code currency symbols in
  business logic — use the settings currency where the UI displays money.
- Never commit real shop data, passwords, or `.env` files. Demo seed data only.

## Pull Requests

1. Push your branch and open a pull request against `main`.
2. Describe **what** changed and **why**, and note how you tested it
   (`npm test` output is enough for backend changes).
3. Make sure the test suite passes — pull requests with failing tests will be
   asked for fixes before merging.

## Reporting Bugs

Open an issue with:

- Steps to reproduce
- Expected vs. actual behaviour
- Your Node.js version and browser

## Code of Conduct

Be respectful and constructive. This is a learning-friendly project — questions
are welcome in issues.
