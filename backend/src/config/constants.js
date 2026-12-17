'use strict';

/** Domain constants shared across services and validation. */
const PAYMENT_METHODS = ['Cash', 'bKash', 'Nagad', 'Card'];
const ROLES = ['admin', 'cashier'];
const DEFAULT_VAT_RATE = 5; // percent
const CATEGORIES = [
  'Grocery',
  'Beverages',
  'Dairy & Eggs',
  'Snacks',
  'Household',
  'Personal Care',
  'Electronics',
  'Accessories',
];
const UNITS = ['pcs', 'kg', 'litre', 'pack', 'box', 'dozen'];
const EXPENSE_CATEGORIES = ['Rent', 'Utilities', 'Salary', 'Transport', 'Marketing', 'Maintenance', 'Other'];

module.exports = { PAYMENT_METHODS, ROLES, DEFAULT_VAT_RATE, CATEGORIES, UNITS, EXPENSE_CATEGORIES };
