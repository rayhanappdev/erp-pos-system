'use strict';

const expenseModel = require('../models/expenseModel');
const { notFound } = require('../utils/httpError');
const { requireFields, asNumber, asString } = require('../utils/validators');
const { nextId } = require('../utils/id');
const { round2 } = require('../utils/money');

function listExpenses(query = {}) {
  let items = [...expenseModel.all()].sort((a, b) => new Date(b.date) - new Date(a.date));
  if (query.category) items = items.filter((e) => e.category.toLowerCase() === String(query.category).toLowerCase());
  return items;
}

function createExpense(body) {
  requireFields(body, ['title', 'amount']);
  return expenseModel.insert({
    id: nextId('exp'),
    title: asString(body.title, 'title'),
    category: body.category ? asString(body.category, 'category') : 'Other',
    amount: round2(asNumber(body.amount, 'amount', { min: 0.01 })),
    date: body.date ? new Date(body.date).toISOString() : new Date().toISOString(),
    note: body.note || '',
  });
}

function deleteExpense(id) {
  const expense = expenseModel.findById(id);
  if (!expense) throw notFound('Expense not found');
  expenseModel.remove(id);
  return { deleted: true, id };
}

module.exports = { listExpenses, createExpense, deleteExpense };
