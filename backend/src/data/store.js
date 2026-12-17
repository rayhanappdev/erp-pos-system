'use strict';

const { createSeed } = require('./seed');

/**
 * In-memory data store. Seeded on boot; `reset()` re-seeds (used by tests).
 * Swap this module for a real database adapter without touching services.
 */
let db = createSeed();

function reset() {
  db = createSeed();
  return db;
}

function nextInvoiceNo() {
  db.counters.invoice += 1;
  return `INV-${db.counters.invoice}`;
}

/** Generic CRUD accessor over one collection — models are thin wrappers. */
function collection(name) {
  return {
    all: () => db[name],
    findById: (id) => db[name].find((row) => row.id === id) || null,
    find: (predicate) => db[name].filter(predicate),
    insert: (row) => {
      db[name].push(row);
      return row;
    },
    update: (id, patch) => {
      const row = db[name].find((entry) => entry.id === id);
      if (!row) return null;
      Object.assign(row, patch);
      return row;
    },
    remove: (id) => {
      const index = db[name].findIndex((row) => row.id === id);
      if (index === -1) return false;
      db[name].splice(index, 1);
      return true;
    },
  };
}

module.exports = {
  get db() {
    return db;
  },
  reset,
  nextInvoiceNo,
  collection,
};
