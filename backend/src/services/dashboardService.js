'use strict';

const saleModel = require('../models/saleModel');
const productModel = require('../models/productModel');
const customerModel = require('../models/customerModel');
const supplierModel = require('../models/supplierModel');
const { round2 } = require('../utils/money');

function dateKey(date) {
  return new Date(date).toISOString().slice(0, 10);
}

function saleProfit(sale) {
  const cost = sale.items.reduce((acc, item) => acc + item.cost * item.qty, 0);
  return round2(sale.subtotal - sale.discount - cost);
}

/** Aggregated dashboard payload: today, 14-day trend, top products, alerts. */
function getDashboard() {
  const sales = saleModel.completed();
  const todayKey = dateKey(new Date());
  const todaySales = sales.filter((sale) => dateKey(sale.date) === todayKey);

  const last14Days = [];
  for (let offset = 13; offset >= 0; offset -= 1) {
    const day = new Date();
    day.setDate(day.getDate() - offset);
    const key = dateKey(day);
    const daySales = sales.filter((sale) => dateKey(sale.date) === key);
    last14Days.push({
      date: key,
      revenue: round2(daySales.reduce((acc, sale) => acc + sale.total, 0)),
      orders: daySales.length,
    });
  }

  const productAgg = new Map();
  for (const sale of sales) {
    for (const item of sale.items) {
      const entry = productAgg.get(item.name) || { name: item.name, qty: 0, revenue: 0 };
      entry.qty += item.qty;
      entry.revenue = round2(entry.revenue + item.lineTotal);
      productAgg.set(item.name, entry);
    }
  }
  const topProducts = [...productAgg.values()].sort((a, b) => b.qty - a.qty).slice(0, 5);

  const paymentAgg = new Map();
  for (const sale of sales) {
    const entry = paymentAgg.get(sale.paymentMethod) || { method: sale.paymentMethod, amount: 0, count: 0 };
    entry.amount = round2(entry.amount + sale.total);
    entry.count += 1;
    paymentAgg.set(sale.paymentMethod, entry);
  }

  const products = productModel.all();
  return {
    today: {
      sales: todaySales.length,
      revenue: round2(todaySales.reduce((acc, sale) => acc + sale.total, 0)),
      orders: todaySales.length,
      profit: round2(todaySales.reduce((acc, sale) => acc + saleProfit(sale), 0)),
    },
    last14Days,
    topProducts,
    lowStock: products.filter((p) => p.stock <= p.reorderLevel),
    paymentMix: [...paymentAgg.values()],
    recentSales: [...sales].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 5),
    totals: {
      products: products.length,
      customers: customerModel.all().length,
      suppliers: supplierModel.all().length,
      stockValue: round2(products.reduce((acc, p) => acc + p.cost * p.stock, 0)),
    },
  };
}

module.exports = { getDashboard, saleProfit, dateKey };
