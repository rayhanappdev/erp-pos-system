'use strict';

const saleModel = require('../models/saleModel');
const expenseModel = require('../models/expenseModel');
const productModel = require('../models/productModel');
const { round2 } = require('../utils/money');
const { saleProfit, dateKey } = require('./dashboardService');

/** Period summary: revenue, cost, profit, category/payment breakdowns, daily series. */
function getSummary(query = {}) {
  const days = Math.min(365, Math.max(1, Number(query.days) || 14));
  const since = new Date();
  since.setDate(since.getDate() - (days - 1));
  since.setHours(0, 0, 0, 0);

  const sales = saleModel.completed().filter((sale) => new Date(sale.date) >= since);
  const expenses = expenseModel.all().filter((expense) => new Date(expense.date) >= since);

  const revenue = round2(sales.reduce((acc, sale) => acc + sale.total, 0));
  const cost = round2(
    sales.reduce((acc, sale) => acc + sale.items.reduce((sum, item) => sum + item.cost * item.qty, 0), 0)
  );
  const grossProfit = round2(sales.reduce((acc, sale) => acc + saleProfit(sale), 0));
  const expenseTotal = round2(expenses.reduce((acc, expense) => acc + expense.amount, 0));

  const categoryAgg = new Map();
  for (const sale of sales) {
    for (const item of sale.items) {
      const product = productModel.findById(item.productId);
      const category = product ? product.category : 'Other';
      const entry = categoryAgg.get(category) || { category, revenue: 0, qty: 0 };
      entry.revenue = round2(entry.revenue + item.lineTotal);
      entry.qty += item.qty;
      categoryAgg.set(category, entry);
    }
  }

  const paymentAgg = new Map();
  for (const sale of sales) {
    const entry = paymentAgg.get(sale.paymentMethod) || { method: sale.paymentMethod, amount: 0, count: 0 };
    entry.amount = round2(entry.amount + sale.total);
    entry.count += 1;
    paymentAgg.set(sale.paymentMethod, entry);
  }

  const daily = [];
  for (let offset = days - 1; offset >= 0; offset -= 1) {
    const day = new Date();
    day.setDate(day.getDate() - offset);
    const key = dateKey(day);
    const daySales = sales.filter((sale) => dateKey(sale.date) === key);
    daily.push({
      date: key,
      revenue: round2(daySales.reduce((acc, sale) => acc + sale.total, 0)),
      orders: daySales.length,
      profit: round2(daySales.reduce((acc, sale) => acc + saleProfit(sale), 0)),
    });
  }

  return {
    days,
    revenue,
    cost,
    grossProfit,
    expenses: expenseTotal,
    netProfit: round2(grossProfit - expenseTotal),
    orders: sales.length,
    avgOrder: sales.length ? round2(revenue / sales.length) : 0,
    byCategory: [...categoryAgg.values()].sort((a, b) => b.revenue - a.revenue),
    byPayment: [...paymentAgg.values()],
    daily,
  };
}

module.exports = { getSummary };
