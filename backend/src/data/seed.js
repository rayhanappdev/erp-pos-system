'use strict';

const { hashPassword } = require('../utils/password');
const { round2 } = require('../utils/money');
const { PAYMENT_METHODS } = require('../config/constants');

const img = (photoId) => `https://images.unsplash.com/${photoId}?w=600&q=80&auto=format&fit=crop`;

// name, sku, category, unit, cost, price, stock, reorderLevel, image
const PRODUCT_ROWS = [
  ['Miniket Rice 5kg', 'GRC-RICE-5K', 'Grocery', 'pack', 340, 395, 120, 20, 'photo-1586201375761-83865001e31c'],
  ['Soybean Oil 2L', 'GRC-OIL-2L', 'Grocery', 'litre', 295, 340, 85, 15, 'photo-1474979266404-7eaacbcd87c5'],
  ['Sugar 1kg', 'GRC-SUG-1K', 'Grocery', 'kg', 108, 125, 200, 30, 'photo-1581441363689-1790c0d1d3b8'],
  ['Atta Flour 2kg', 'GRC-ATTA-2K', 'Grocery', 'pack', 92, 110, 140, 25, 'photo-1627485937980-221c88ac04f3'],
  ['Red Lentils (Masur Dal) 1kg', 'GRC-DAL-1K', 'Grocery', 'kg', 118, 140, 95, 20, 'photo-1515543904379-3d757afe72e4'],
  ['Potato 1kg', 'GRC-POT-1K', 'Grocery', 'kg', 38, 50, 300, 50, 'photo-1518977676601-b53f82aba655'],
  ['Onion 1kg', 'GRC-ONI-1K', 'Grocery', 'kg', 62, 80, 260, 40, 'photo-1518977956812-cd3dbadaaf31'],
  ['Fresh Tomato 1kg', 'GRC-TOM-1K', 'Grocery', 'kg', 55, 75, 8, 25, 'photo-1592924357228-91a4daadcfea'],
  ['Banana (Sagor) 1 Dozen', 'GRC-BAN-DZ', 'Grocery', 'dozen', 70, 95, 60, 15, 'photo-1571771894821-ce9b6c11b08e'],
  ['Red Apple 1kg', 'GRC-APP-1K', 'Grocery', 'kg', 240, 290, 45, 12, 'photo-1568702846914-96b305d2aaeb'],
  ['Ispahani Mirzapore Tea 400g', 'BEV-TEA-400', 'Beverages', 'pack', 185, 220, 75, 15, 'photo-1556679343-c7306c1976bc'],
  ['Nescafe Classic Coffee 95g', 'BEV-COF-95', 'Beverages', 'pcs', 320, 375, 40, 10, 'photo-1447933601403-0c6688de566e'],
  ['Coca-Cola 1.25L', 'BEV-COKE-125', 'Beverages', 'litre', 78, 95, 150, 30, 'photo-1554866585-cd94860890b7'],
  ['Pran Mango Juice 1L', 'BEV-JUC-1L', 'Beverages', 'litre', 105, 130, 65, 15, 'photo-1600271886742-f049cd451bba'],
  ['Aarong Milk 1L', 'DRY-MILK-1L', 'Dairy & Eggs', 'litre', 82, 95, 90, 20, 'photo-1550583724-b2692b85b150'],
  ['Farm Eggs 12 pcs', 'DRY-EGG-12', 'Dairy & Eggs', 'dozen', 132, 155, 110, 25, 'photo-1582722872445-44dc5f7e3c8f'],
  ['Aarong Butter 200g', 'DRY-BUT-200', 'Dairy & Eggs', 'pack', 210, 245, 35, 10, 'photo-1589985270826-4b7bb135bc9d'],
  ['Bombay Sweets Chanachur 300g', 'SNK-CHN-300', 'Snacks', 'pack', 78, 95, 130, 25, 'photo-1599490659213-e2b9527bd087'],
  ['Mr. Noodles 8 Pack', 'SNK-NOD-8P', 'Snacks', 'pack', 150, 180, 6, 20, 'photo-1585032226651-759b368d7246'],
  ['Digestive Biscuits 400g', 'SNK-BIS-400', 'Snacks', 'pack', 95, 115, 100, 20, 'photo-1499636136210-6f4ee915583e'],
  ['Surf Excel Detergent 1kg', 'HOU-DET-1K', 'Household', 'pack', 235, 275, 55, 12, 'photo-1610557892470-55d9e80c0bce'],
  ['Vim Dishwashing Liquid 500ml', 'HOU-VIM-500', 'Household', 'pcs', 98, 120, 80, 15, 'photo-1583947215259-38e31be8751f'],
  ['Lifebuoy Soap 100g', 'PER-SOAP-100', 'Personal Care', 'pcs', 42, 55, 220, 40, 'photo-1600857544200-b2f666a9a2ec'],
  ['Sunsilk Shampoo 340ml', 'PER-SHA-340', 'Personal Care', 'pcs', 265, 310, 48, 10, 'photo-1556228720-195a672e8a03'],
  ['Samsung Galaxy A15 Smartphone', 'ELC-PHN-A15', 'Electronics', 'pcs', 16500, 18499, 18, 4, 'photo-1511707171634-5f897ff02aa9'],
  ['HP Pavilion Laptop 15"', 'ELC-LAP-HP15', 'Electronics', 'pcs', 68500, 74900, 7, 2, 'photo-1496181133206-80ce9b88a853'],
  ['Sony WH-1000XM5 Headphones', 'ELC-HDP-XM5', 'Electronics', 'pcs', 32500, 36900, 12, 3, 'photo-1505740420928-5e560c06d30e'],
  ['JBL Flip 6 Bluetooth Speaker', 'ELC-SPK-FL6', 'Electronics', 'pcs', 11800, 13499, 15, 4, 'photo-1608043152269-423dbba4e7e1'],
  ['Logitech Wireless Mouse M331', 'ACC-MOU-M331', 'Accessories', 'pcs', 1450, 1750, 42, 8, 'photo-1527864550417-7fd91fc51a46'],
  ['Anker PowerBank 10000mAh', 'ACC-PBK-10K', 'Accessories', 'pcs', 1650, 1999, 3, 10, 'photo-1609091839311-d5365f9ff1c5'],
];

const CUSTOMER_ROWS = [
  ['Rahim Uddin', '01712345678', 'rahim.uddin@gmail.com', 'House 12, Road 5, Mirpur-10, Dhaka', 1250, 18450],
  ['Fatema Begum', '01823456789', 'fatema.begum@yahoo.com', 'Flat 7B, Uttara Sector 11, Dhaka', 0, 32100],
  ['Karim Ahmed', '01934567890', 'karim.ahmed@outlook.com', 'Shop 4, New Market, Dhaka', 3400, 56200],
  ['Nasrin Sultana', '01645678901', 'nasrin.sultana@gmail.com', 'House 3, Dhanmondi 27, Dhaka', 0, 9875],
  ['Hasan Mahmud', '01556789012', 'hasan.mahmud@gmail.com', 'Road 2, Banani, Dhaka', 780, 14230],
  ['Sharmin Akter', '01767890123', 'sharmin.akter@gmail.com', 'Block C, Bashundhara R/A, Dhaka', 0, 21460],
  ['Tanvir Islam', '01878901234', 'tanvir.islam@gmail.com', 'House 21, Mohammadpur, Dhaka', 2100, 27890],
  ['Ayesha Siddiqua', '01989012345', 'ayesha.siddiqua@gmail.com', 'Flat 3A, Gulshan-1, Dhaka', 0, 11240],
];

const SUPPLIER_ROWS = [
  ['Dhaka Wholesale Traders', 'Mizanur Rahman', '01711223344', 'sales@dhakawholesale.com.bd', 'Karwan Bazar, Dhaka', 45200],
  ['Square Consumer Products', 'Arif Chowdhury', '01822334455', 'arif@squareconsumer.com', 'Mohakhali, Dhaka', 0],
  ['Pran-RFL Distribution', 'Sumon Das', '01933445566', 'sumon.das@pranrfl.com', 'Badda, Dhaka', 18750],
  ['TechZone Electronics BD', 'Nabil Hasan', '01644556677', 'nabil@techzonebd.com', 'Multiplan Center, Elephant Road, Dhaka', 126000],
  ['Aarong Dairy Supply', 'Farhana Islam', '01555667788', 'farhana@aarongdairy.com', 'Tejgaon Industrial Area, Dhaka', 0],
];

/** Deterministic PRNG (LCG) so seed sales are stable between restarts. */
function makeRng(seed) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

function buildProducts() {
  return PRODUCT_ROWS.map((row, i) => ({
    id: `p${i + 1}`,
    name: row[0],
    sku: row[1],
    barcode: `880${String(1000000000 + i * 137913).slice(0, 10)}`,
    category: row[2],
    unit: row[3],
    cost: row[4],
    price: row[5],
    stock: row[6],
    reorderLevel: row[7],
    image: img(row[8]),
  }));
}

function buildSales(products, customers) {
  const rng = makeRng(20261217);
  const sales = [];
  let invoice = 1001;
  // 8 sales per day for the last 14 days (including today) = 112 sales.
  for (let dayOffset = 13; dayOffset >= 0; dayOffset -= 1) {
    for (let n = 0; n < 8; n += 1) {
      const date = new Date();
      date.setDate(date.getDate() - dayOffset);
      date.setHours(9 + Math.floor(rng() * 12), Math.floor(rng() * 60), 0, 0);

      const itemCount = 1 + Math.floor(rng() * 4);
      const picked = new Set();
      const items = [];
      while (items.length < itemCount) {
        // Weight towards everyday grocery items (first 24 products).
        const idx = Math.floor(rng() * (rng() < 0.85 ? 24 : products.length));
        if (picked.has(idx)) continue;
        picked.add(idx);
        const product = products[idx];
        const qty = 1 + Math.floor(rng() * 3);
        items.push({
          productId: product.id,
          name: product.name,
          qty,
          price: product.price,
          cost: product.cost,
          lineTotal: round2(product.price * qty),
        });
      }

      const subtotal = round2(items.reduce((acc, item) => acc + item.lineTotal, 0));
      const discount = rng() < 0.25 ? round2(subtotal * 0.05) : 0;
      const vatRate = 5;
      const vat = round2(((subtotal - discount) * vatRate) / 100);
      const total = round2(subtotal - discount + vat);
      const customer = rng() < 0.6 ? customers[Math.floor(rng() * customers.length)] : null;

      sales.push({
        id: `sale${sales.length + 1}`,
        invoiceNo: `INV-${invoice}`,
        date: date.toISOString(),
        customerId: customer ? customer.id : null,
        customerName: customer ? customer.name : 'Walk-in Customer',
        items,
        subtotal,
        discount,
        vatRate,
        vat,
        total,
        paymentMethod: PAYMENT_METHODS[Math.floor(rng() * PAYMENT_METHODS.length)],
        paidAmount: total,
        change: 0,
        due: 0,
        status: 'completed',
        cashier: rng() < 0.5 ? 'Admin' : 'Cashier',
      });
      invoice += 1;
    }
  }
  return sales;
}

function buildExpenses() {
  const rows = [
    ['Shop Rent — December', 'Rent', 45000, 1, 'Monthly rent for Mirpur outlet'],
    ['Electricity Bill (DESCO)', 'Utilities', 6850, 3, 'November billing cycle'],
    ['Internet — Link3 Broadband', 'Utilities', 1500, 2, 'Monthly fibre package'],
    ['Staff Salary — Cashier', 'Salary', 18000, 1, 'December salary'],
    ['Staff Salary — Sales Assistant', 'Salary', 14000, 1, 'December salary'],
    ['Delivery Van Fuel', 'Transport', 3200, 5, 'CNG + petrol for supplier pickups'],
    ['Facebook Boost Campaign', 'Marketing', 2500, 6, 'Winter offer promotion'],
    ['POS Printer Repair', 'Maintenance', 1200, 8, 'Thermal head replacement'],
    ['Packaging Bags & Boxes', 'Other', 1850, 4, 'Poly bags and cartons'],
    ['Water Bill (WASA)', 'Utilities', 940, 9, 'Monthly water charge'],
  ];
  return rows.map((row, i) => {
    const date = new Date();
    date.setDate(date.getDate() - row[3]);
    return { id: `exp${i + 1}`, title: row[0], category: row[1], amount: row[2], date: date.toISOString(), note: row[4] };
  });
}

function buildPurchases(products, suppliers) {
  const rows = [
    [0, [[0, 50], [1, 40], [2, 100]], 'received', 6],
    [3, [[24, 10], [27, 8], [28, 20]], 'received', 4],
    [2, [[12, 60], [13, 48], [17, 72]], 'received', 3],
    [4, [[14, 60], [15, 50], [16, 24]], 'pending', 1],
    [1, [[20, 36], [22, 120], [23, 24]], 'pending', 0],
    [0, [[5, 200], [6, 150], [7, 80]], 'received', 10],
  ];
  return rows.map((row, i) => {
    const supplier = suppliers[row[0]];
    const items = row[1].map(([productIdx, qty]) => {
      const product = products[productIdx];
      return { productId: product.id, name: product.name, qty, cost: product.cost };
    });
    const date = new Date();
    date.setDate(date.getDate() - row[3]);
    return {
      id: `pur${i + 1}`,
      supplierId: supplier.id,
      supplierName: supplier.name,
      items,
      total: round2(items.reduce((acc, item) => acc + item.qty * item.cost, 0)),
      status: row[2],
      date: date.toISOString(),
    };
  });
}

/** Build a fresh, fully seeded in-memory database. */
function createSeed() {
  const products = buildProducts();
  const customers = CUSTOMER_ROWS.map((row, i) => ({
    id: `c${i + 1}`, name: row[0], phone: row[1], email: row[2], address: row[3], due: row[4], totalPurchases: row[5],
  }));
  const suppliers = SUPPLIER_ROWS.map((row, i) => ({
    id: `sup${i + 1}`, name: row[0], contact: row[1], phone: row[2], email: row[3], address: row[4], balance: row[5],
  }));
  const sales = buildSales(products, customers);

  return {
    users: [
      { id: 'u1', name: 'Admin', email: 'admin@erppos.bd', passwordHash: hashPassword('admin123'), role: 'admin' },
      { id: 'u2', name: 'Cashier', email: 'cashier@erppos.bd', passwordHash: hashPassword('cashier123'), role: 'cashier' },
    ],
    products,
    customers,
    suppliers,
    sales,
    purchases: buildPurchases(products, suppliers),
    expenses: buildExpenses(),
    heldBills: [
      {
        id: 'hb1',
        label: 'Counter 2 — Rahim',
        customerId: 'c1',
        items: [{ productId: 'p1', name: products[0].name, qty: 1, price: products[0].price }],
        date: new Date().toISOString(),
      },
    ],
    settings: {
      shopName: 'Dhaka Super Store',
      vatRate: 5,
      currency: 'BDT',
      address: 'House 12, Road 5, Mirpur-10, Dhaka 1216',
      phone: '+880 1712-345678',
      email: 'hello@dhakasuperstore.com.bd',
    },
    counters: { invoice: 1000 + sales.length },
  };
}

module.exports = { createSeed };
